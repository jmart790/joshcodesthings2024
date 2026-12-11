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
  // - inside: the viewer stands inside the sphere (stage select). bend shapes
  //   the view: 0 is a fisheye (lines bow outward), 1 a normal camera
  //   (straight lines), past 1 the lines bow in toward the middle, like stage
  //   select's original grid.
  //
  // fit sizes it to the canvas: size (the ball's radius, or the inside view's
  // focal length, in px), cell (a grid square's width in the middle, px) and
  // the centre (x, y in px).
  // Animations off: one still frame.
  type Fit = { size: number; cell: number; x: number; y: number };
  const props = withDefaults(
    defineProps<{
      view?: 'outside' | 'inside';
      bend?: number;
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
      bend: 0,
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

  // ponytail: every line is projected again each frame on the CPU, about N²
  // points (N lines round the sphere, ~120 for the backdrop on a desktop);
  // under a millisecond a frame. A WebGL shader if it ever shows up as jank.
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

    const { size, cell, x: cx, y: cy } = props.fit(w, h);
    const count = Math.max(8, Math.round((2 * Math.PI * size) / cell));
    const step = (2 * Math.PI) / count;
    const yaw = ((time / 1000) * props.speed) / size;
    const [cosY, sinY, cosT, sinT] = [Math.cos(yaw), Math.sin(yaw), Math.cos(props.tilt), Math.sin(props.tilt)];

    // inside: how far from straight ahead the view reaches (the farthest
    // corner), so lines stop just past the screen
    const k = props.bend;
    const far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy));
    const reach = k ? Math.atan((k * far) / size) / k : far / size;
    const cosReach = Math.cos(Math.min(reach + 0.05, Math.PI / 2 / Math.max(k, 1) - 0.01));
    const radial = (angle: number) => (k ? (size * Math.tan(k * angle)) / k : size * angle);

    // a point on the sphere (longitude, latitude as cos/sin pairs) to the
    // screen, or null when it's out of view (the ball's far side, or behind
    // the inside viewer)
    const project = (cosLon: number, sinLon: number, cosLat: number, sinLat: number) => {
      const x = cosLat * (sinLon * cosY + cosLon * sinY);
      const z0 = cosLat * (cosLon * cosY - sinLon * sinY);
      const y = sinLat * cosT - z0 * sinT;
      const z = sinLat * sinT + z0 * cosT;
      if (props.view === 'outside') return z > 0 ? [cx + size * x, cy - size * y] : null;
      if (z < cosReach) return null;
      const side = Math.hypot(x, y);
      const scale = side ? radial(Math.acos(Math.min(1, z))) / side : 0;
      return [cx + x * scale, cy - y * scale];
    };

    const lons = Array.from({ length: count + 1 }, (_, i) => [Math.cos(i * step), Math.sin(i * step)]);
    const lats: number[][] = [];
    for (let lat = -Math.PI / 2; lat <= Math.PI / 2 + 1e-9; lat += step) lats.push([Math.cos(lat), Math.sin(lat)]);

    ctx.beginPath();
    const line = (points: (number[] | null)[]) => {
      let drawing = false;
      for (const point of points) {
        if (!point) drawing = false;
        else if (drawing) ctx.lineTo(point[0], point[1]);
        else {
          ctx.moveTo(point[0], point[1]);
          drawing = true;
        }
      }
    };
    // longitudes run pole to pole, latitudes round the sphere
    for (const [cosLon, sinLon] of lons.slice(0, count)) {
      line(lats.map(([cosLat, sinLat]) => project(cosLon, sinLon, cosLat, sinLat)));
    }
    for (const [cosLat, sinLat] of lats.slice(1, -1)) {
      line(lons.map(([cosLon, sinLon]) => project(cosLon, sinLon, cosLat, sinLat)));
    }
    // the ball's rim
    if (props.view === 'outside') {
      ctx.moveTo(cx + size, cy);
      ctx.arc(cx, cy, size, 0, 2 * Math.PI);
    }
    ctx.strokeStyle = props.color;
    ctx.lineWidth = props.lineWidth;
    ctx.stroke();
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
