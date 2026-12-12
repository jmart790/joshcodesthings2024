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
  // - inside: inside the sphere, looking at its wall (stage select). bend
  //   sets the lens: a point angle a (from the sphere's centre) away from
  //   straight ahead lands size * tan(bend * a) / bend from the screen's
  //   centre. The default 0.5 is the view from the back of the sphere
  //   (stereographic): longitudes bow out round the middle and gather toward
  //   the poles, latitudes curve round the poles, and cells grow toward the
  //   edges, where the wall comes closest. Bigger bends swell the edges more.
  //   Lines are hairlines in the middle and grow wider and brighter toward
  //   the edges in step with the cells, so the middle reads as far away.
  //   Longitudes fade near the poles, where they bunch up.
  //
  // fit sizes it to the canvas: size (the ball's radius, or the inside lens's
  // px per radian in the middle), cell (a grid square's width in the middle
  // of the screen, px) and the centre (x, y in px).
  // Animations off: one still frame.
  type Fit = { size: number; cell: number; x: number; y: number };
  const props = withDefaults(
    defineProps<{
      view?: 'outside' | 'inside';
      bend?: number;
      /** latitude lines per longitude step: 2 makes cells twice as wide as tall */
      rows?: number;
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
      bend: 0.5,
      rows: 1,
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
  const DEPTH_STEPS = 10;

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
    const { size, cell, x: cx, y: cy } = props.fit(w, h);
    const count = Math.max(8, Math.round((2 * Math.PI * size) / cell));
    const step = (2 * Math.PI) / count;
    const yaw = ((time / 1000) * props.speed) / size;
    const [cosY, sinY, cosT, sinT] = [Math.cos(yaw), Math.sin(yaw), Math.cos(props.tilt), Math.sin(props.tilt)];
    // inside: how far from straight ahead the view reaches (the farthest
    // corner, plus a little), so lines stop just past the screen
    const k = props.bend;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
    const lensAngle = (px: number) => (k ? Math.atan((k * px) / size) / k : px / size);
    const corner = lensAngle(far);
    const reach = Math.min(corner + 0.05, k > 1 ? Math.PI / 2 / k - 0.01 : Math.PI);
    // how much the lens swells the grid at an angle (1 in the middle); lines
    // thicken by the same amount, 0 (middle) to 1 (the screen's corners)
    const swell = (angle: number) => 1 / Math.cos(k * angle) ** 2;
    const swellCorner = swell(corner) - 1 || 1;

    // a point on the sphere (longitude, latitude as cos/sin pairs) to the
    // screen plus its nearness (1 nearest, 0 farthest), or null when it's out
    // of view (the ball's far side, or behind the inside camera)
    const project = (cosLon: number, sinLon: number, cosLat: number, sinLat: number) => {
      const x = cosLat * (sinLon * cosY + cosLon * sinY);
      const z0 = cosLat * (cosLon * cosY - sinLon * sinY);
      const y = sinLat * cosT - z0 * sinT;
      const z = sinLat * sinT + z0 * cosT;
      if (!inside) return z > 0 ? [cx + size * x, cy - size * y, 1] : null;
      const side = Math.hypot(x, y);
      const angle = Math.atan2(side, z); // from straight ahead
      if (angle > reach) return null;
      const scale = side ? (k ? (size * Math.tan(k * angle)) / k : size * angle) / side : 0;
      return [cx + x * scale, cy - y * scale, Math.min(1, (swell(angle) - 1) / swellCorner)];
    };

    // inside, sample each cell a few times: near walls curve a lot on screen
    const sub = inside ? 3 : 1;
    const fine = step / sub;
    const lonSamples = Array.from({ length: count * sub + 1 }, (_, i) => [Math.cos(i * fine), Math.sin(i * fine)]);
    const latSamples: number[][] = [];
    for (let lat = -Math.PI / 2; lat <= Math.PI / 2 + 1e-9; lat += fine / props.rows) latSamples.push([Math.cos(lat), Math.sin(lat)]);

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
      // inside: the middle a hairline (60% strength, 35% width), the
      // edges bold (full strength, 1.75x width)
      const near = inside ? (i + 0.5) / passes.length : 1;
      ctx.globalAlpha = inside ? 0.6 + 0.4 * near : 1;
      ctx.lineWidth = props.lineWidth * (inside ? 0.35 + 1.4 * near : 1.2);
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
