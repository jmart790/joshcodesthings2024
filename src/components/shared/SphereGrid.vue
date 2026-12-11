<template>
  <canvas ref="canvas" class="sphere-grid" aria-hidden="true"></canvas>
</template>

<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { settings } from '../../state/settings';

  // A latitude/longitude grid on a sphere, turning slowly, drawn on a canvas
  // that fills its parent (the parent positions it).
  //
  // - outside: a grid ball seen from in front (the site's backdrop,
  //   layouts/default.vue), a little bigger than the screen so its rim
  //   shows in the corners.
  // - inside: a real camera standing inside the sphere (stage select), a
  //   little back from its centre (camera: 0 = the centre, 1 = against the
  //   wall). The far wall reads as a deep bowl of small squares, the near
  //   walls sweep past the screen's edges in big ones, and lines fade and thin
  //   with distance. Longitudes fade toward the poles, where they bunch up.
  //
  // fit sizes it to the canvas: size (the ball's radius, or the inside view's
  // focal length, in px), cell (a grid square's width in the middle of the
  // screen, px) and the centre (x, y in px).
  // Animations off: one still frame.
  type Fit = { size: number; cell: number; x: number; y: number };
  const props = withDefaults(
    defineProps<{
      view?: 'outside' | 'inside';
      camera?: number;
      fit?: (width: number, height: number) => Fit;
      color?: string;
      lineWidth?: number;
      /** how fast the middle of the grid drifts, px per second */
      speed?: number;
      /** the sphere's axis leans toward the viewer (radians), so the lines sweep in a curve */
      tilt?: number;
    }>(),
    {
      view: 'outside',
      camera: 0.5,
      fit: (width: number, height: number) => ({
        size: 0.45 * Math.hypot(width, height),
        cell: 40,
        x: width / 2,
        y: height / 2
      }),
      color: 'rgba(19, 202, 58, 0.14)',
      lineWidth: 1,
      speed: 6,
      tilt: 0.3
    }
  );

  const canvas = ref<HTMLCanvasElement>();
  let frame = 0;

  // inside: lines are drawn in this many passes, nearest (brightest, widest)
  // to farthest, so depth costs a few strokes rather than one per segment
  const DEPTH_STEPS = 8;
  const NEAR_CLIP = 0.06; // in sphere radii: closer to the camera than this is cut

  // ponytail: every line is projected again each frame on the CPU, about N²
  // points (N lines round the sphere, ~120 for the backdrop on a desktop);
  // around a millisecond a frame. A WebGL shader if it ever shows up as jank.
  const draw = (time: number) => {
    const el = canvas.value;
    const ctx = el?.getContext('2d');
    if (!el || !ctx) return;

    const w = el.clientWidth;
    const h = el.clientHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (el.width !== Math.round(w * dpr) || el.height !== Math.round(h * dpr)) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!w || !h) return;

    const inside = props.view === 'inside';
    const cam = props.camera;
    const { size, cell, x: cx, y: cy } = props.fit(w, h);
    // inside, the middle of the screen is the far wall, 1 + cam away
    const reachPx = inside ? size / (1 + cam) : size;
    const count = Math.max(8, Math.round((2 * Math.PI * reachPx) / cell));
    const step = (2 * Math.PI) / count;
    const yaw = ((time / 1000) * props.speed) / reachPx;
    const [cosY, sinY, cosT, sinT] = [Math.cos(yaw), Math.sin(yaw), Math.cos(props.tilt), Math.sin(props.tilt)];

    // a point on the sphere (longitude, latitude as cos/sin pairs) to the
    // screen plus its nearness (1 nearest, 0 farthest), or null when it's out
    // of view (the ball's far side, or behind the inside camera)
    const project = (cosLon: number, sinLon: number, cosLat: number, sinLat: number) => {
      const x = cosLat * (sinLon * cosY + cosLon * sinY);
      const z0 = cosLat * (cosLon * cosY - sinLon * sinY);
      const y = sinLat * cosT - z0 * sinT;
      const z = sinLat * sinT + z0 * cosT;
      if (!inside) return z > 0 ? [cx + size * x, cy - size * y, 1] : null;
      const depth = z + cam; // the camera stands cam behind the centre, looking at the far wall
      if (depth < NEAR_CLIP) return null;
      const distance = Math.hypot(x, y, depth);
      return [cx + (size * x) / depth, cy - (size * y) / depth, cam ? (1 + cam - distance) / (2 * cam) : 1];
    };

    // inside, sample each cell a few times: near walls curve a lot on screen
    const sub = inside ? 3 : 1;
    const fine = step / sub;
    const lonSamples = Array.from({ length: count * sub + 1 }, (_, i) => [Math.cos(i * fine), Math.sin(i * fine)]);
    const latSamples: number[][] = [];
    for (let lat = -Math.PI / 2; lat <= Math.PI / 2 + 1e-9; lat += fine) latSamples.push([Math.cos(lat), Math.sin(lat)]);

    const passes = Array.from({ length: inside ? DEPTH_STEPS : 1 }, () => new Path2D());
    const line = (points: (number[] | null)[], fade?: number[]) => {
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        if (!a || !b) continue;
        const near = ((a[2] + b[2]) / 2) * (fade ? Math.min(fade[i - 1], fade[i]) : 1);
        const pass = passes[Math.min(passes.length - 1, Math.max(0, Math.floor(near * passes.length)))];
        pass.moveTo(a[0], a[1]);
        pass.lineTo(b[0], b[1]);
      }
    };
    // longitudes run pole to pole (fading where they bunch up at the poles),
    // latitudes round the sphere
    const poleFade = latSamples.map(([cosLat]) => Math.min(1, cosLat * 3));
    for (let i = 0; i < count; i++) {
      const [cosLon, sinLon] = lonSamples[i * sub];
      line(
        latSamples.map(([cosLat, sinLat]) => project(cosLon, sinLon, cosLat, sinLat)),
        inside ? poleFade : undefined
      );
    }
    for (let j = sub; j < latSamples.length - 1; j += sub) {
      const [cosLat, sinLat] = latSamples[j];
      line(lonSamples.map(([cosLon, sinLon]) => project(cosLon, sinLon, cosLat, sinLat)));
    }

    ctx.strokeStyle = props.color;
    ctx.lineCap = 'round';
    passes.forEach((path, i) => {
      // inside: the farthest pass at 45% strength and 60% width, the nearest full
      const near = inside ? (i + 0.5) / passes.length : 1;
      ctx.globalAlpha = 0.45 + 0.55 * near;
      ctx.lineWidth = props.lineWidth * (0.6 + 0.6 * near);
      ctx.stroke(path);
    });
    ctx.globalAlpha = 1;

    // the ball's rim
    if (!inside) {
      ctx.beginPath();
      ctx.arc(cx, cy, size, 0, 2 * Math.PI);
      ctx.lineWidth = props.lineWidth;
      ctx.stroke();
    }
  };

  const loop = (time: number) => {
    draw(time);
    frame = requestAnimationFrame(loop);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (settings.value.animations) frame = requestAnimationFrame(loop);
    else draw(0);
  };

  const redrawStill = () => {
    if (!settings.value.animations) draw(0);
  };

  onMounted(() => {
    start();
    window.addEventListener('resize', redrawStill);
  });
  watch(() => settings.value.animations, start);
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', redrawStill);
  });
</script>

<style scoped>
  .sphere-grid {
    display: block;
    pointer-events: none;
  }
</style>
