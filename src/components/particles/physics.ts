// Sampling, motion and projection of the particles, on typed arrays. No browser code here.
// The depth is a 2.5D relief written as a formula for this front facing portrait: it is not a
// reconstruction of the face.
import type { Config } from "./config";

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Mean of the frame times without the slowest tenth: a lone long task does not count. */
export function frameTime(times: number[]) {
  const kept = [...times].sort((a, b) => a - b).slice(0, Math.ceil(times.length * 0.9));
  return kept.reduce((sum, time) => sum + time, 0) / kept.length;
}

/** Deterministic generator of numbers in [0, 1). */
export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const BUCKETS = 12;
const FIELDS = [
  ...["ox", "oy", "x", "y", "z", "vx", "vy", "vz", "relief", "zDirection"],
  ...["size", "phase", "speed", "mobility", "sx", "sy", "ss"],
] as const;

export type Particles = Record<(typeof FIELDS)[number], Float32Array> & {
  count: number;
  /** 0 ink, 1 paper. */
  paper: Uint8Array;
  /** Depth bucket and colour of each particle, then the drawing order and its group bounds. */
  group: Uint8Array;
  order: Uint32Array;
  ends: Uint32Array;
};

export interface Pointer {
  x: number;
  y: number;
  active: boolean;
}

export interface Rotation {
  yaw: number;
  pitch: number;
}

/**
 * One particle at most per cell of a cols x rows reduction of the image. The transparency decides
 * whether the cell has one, the position of its colour between teal and white decides the ink.
 */
export function sampleParticles(
  pixels: Uint8ClampedArray,
  cols: number,
  rows: number,
  cellWidth: number,
  cellHeight: number,
  seed: number
): Particles {
  const random = createRandom(seed);
  const depthRandom = createRandom(seed + 5293);
  const cells = cols * rows;
  const p = Object.fromEntries(
    FIELDS.map((f) => [f, new Float32Array(cells)])
  ) as unknown as Particles;
  p.paper = new Uint8Array(cells);
  let n = 0;
  // The teal to white axis in RGB.
  const dr = 255 - 46;
  const dg = 255 - 139;
  const db = 255 - 122;
  const norm = dr * dr + dg * dg + db * db;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      if (pixels[i + 3] / 255 <= random()) continue;
      const white = clamp(
        ((pixels[i] - 46) * dr + (pixels[i + 1] - 139) * dg + (pixels[i + 2] - 122) * db) / norm,
        0,
        1
      );
      p.paper[n] = random() < white ? 1 : 0;
      p.ox[n] = p.x[n] = p.sx[n] = (x + 0.5 + (random() - 0.5) * 0.24) * cellWidth;
      p.oy[n] = p.y[n] = p.sy[n] = (y + 0.5 + (random() - 0.5) * 0.24) * cellHeight;
      const nx = (x + 0.5) / cols;
      const ny = (y + 0.5) / rows;
      const head = Math.exp(-(((nx - 0.52) / 0.25) ** 2 + ((ny - 0.43) / 0.33) ** 2));
      const nose = 0.24 * Math.exp(-(((nx - 0.57) / 0.075) ** 2 + ((ny - 0.49) / 0.1) ** 2));
      p.relief[n] = head + nose - 0.4 + (depthRandom() - 0.5) * 0.11;
      p.zDirection[n] = depthRandom() * 1.7 - 0.55;
      p.size[n] = Math.min(cellWidth, cellHeight) * (1.01 + random() * 0.16);
      p.phase[n] = random() * Math.PI * 2;
      p.speed[n] = 0.65 + random() * 0.75;
      p.mobility[n] = 0.12 + 0.88 * random() ** 1.5;
      n++;
    }
  p.count = n;
  p.group = new Uint8Array(n);
  p.order = new Uint32Array(n);
  p.ends = new Uint32Array(BUCKETS * 2);
  return p;
}

/**
 * Strength, from 0 to 1, of the pointer at (dx, dy) from it. The reach changes with the angle and
 * the time when `roughness` is above 0, so the field is never a circle.
 */
export function influence(
  dx: number,
  dy: number,
  angle: number,
  radius: number,
  roughness: number,
  clock: number,
  pointerX: number
) {
  const warp =
    0.23 * Math.sin(3 * angle + 0.55 * clock) +
    0.15 * Math.sin(5 * angle - 0.32 * clock + 1.1) +
    0.1 * Math.cos(2 * angle + pointerX * 0.018);
  const reach = radius * (1 + roughness * warp);
  return clamp(1 - Math.sqrt(dx * dx + dy * dy) / reach, 0, 1);
}

/**
 * Advances every particle by `dt` frames of 1/60s: a damped spring towards its rest position,
 * moved by the idle motion and by the pointer. `unit` scales the pixel values to the size drawn.
 */
export function step(
  p: Particles,
  config: Config,
  pointer: Pointer,
  clock: number,
  dt: number,
  unit: number
) {
  const { roughness, turbulence, softness, recovery } = config;
  const radius = config.radius * unit;
  const strength = config.strength * unit;
  const idle = config.idle * unit;
  const zIdle = (idle * config.depth) / 40;
  const zBurst = config.zBurst * unit;
  const bound = radius * (1 + roughness * 0.48);
  const damping = Math.pow(0.76, dt);
  for (let i = 0; i < p.count; i++) {
    const wave = clock * p.speed[i];
    let tx = p.ox[i] + Math.sin(wave + p.phase[i]) * idle;
    let ty = p.oy[i] + Math.cos(wave * 0.81 + p.phase[i]) * idle;
    let tz = Math.sin(wave * 0.6 + p.phase[i]) * zIdle;
    if (pointer.active) {
      const dx = p.sx[i] - pointer.x;
      const dy = p.sy[i] - pointer.y;
      if (Math.abs(dx) < bound && Math.abs(dy) < bound) {
        const angle = dx * dx + dy * dy > 1e-6 ? Math.atan2(dy, dx) : p.phase[i];
        const u = influence(dx, dy, angle, radius, roughness, clock, pointer.x);
        if (u > 0) {
          // Unequal mobility: some particles stay, so no area is cleared.
          const fall = Math.pow(u, softness) * (1 - roughness * (1 - p.mobility[i]));
          const force = strength * fall;
          const eddy = Math.sin((p.ox[i] * 0.045 + p.oy[i] * 0.028) / unit + clock * 0.8);
          const bend = turbulence * (0.65 * eddy + 0.35 * Math.sin(2 * angle - clock * 0.5));
          const side = force * turbulence * eddy * 0.45;
          tx += Math.cos(angle + bend) * force - Math.sin(angle) * side;
          ty += Math.sin(angle + bend) * force + Math.cos(angle) * side;
          tz += zBurst * fall * p.zDirection[i];
        }
      }
    }
    p.vx[i] = (p.vx[i] + (tx - p.x[i]) * recovery * dt) * damping;
    p.vy[i] = (p.vy[i] + (ty - p.y[i]) * recovery * dt) * damping;
    p.vz[i] = (p.vz[i] + (tz - p.z[i]) * recovery * dt) * damping;
    p.x[i] += p.vx[i] * dt;
    p.y[i] += p.vy[i] * dt;
    p.z[i] += p.vz[i] * dt;
  }
}

/** Eases the yaw and pitch towards the pointer, plus the slow idle rotation. */
export function rotate(
  rotation: Rotation,
  config: Config,
  pointer: Pointer,
  width: number,
  height: number,
  clock: number,
  dt: number
) {
  const radians = Math.PI / 180;
  const ease = 1 - Math.pow(0.88, dt);
  const x = pointer.active ? clamp((pointer.x / width - 0.5) * 2, -1, 1) : 0;
  const y = pointer.active ? clamp((pointer.y / height - 0.5) * 2, -1, 1) : 0;
  const yaw = (x * config.tilt + Math.sin(clock * 0.58) * config.idleTilt) * radians;
  const pitch =
    (-y * config.tilt * 0.65 + Math.cos(clock * 0.43) * config.idleTilt * 0.55) * radians;
  rotation.yaw += (yaw - rotation.yaw) * ease;
  rotation.pitch += (pitch - rotation.pitch) * ease;
}

/**
 * Perspective projection of every particle into `sx`, `sy`, `ss`, and the drawing order: far to
 * near in depth buckets, one run per colour in each (a counting sort, nothing is allocated).
 */
export function project(
  p: Particles,
  config: Config,
  rotation: Rotation,
  width: number,
  height: number
) {
  const cx = width / 2;
  const cy = height / 2;
  const longest = Math.max(width, height);
  const focal = longest * config.perspective;
  const depth = (config.depth * width) / 520;
  const ca = Math.cos(rotation.yaw);
  const sa = Math.sin(rotation.yaw);
  const cb = Math.cos(rotation.pitch);
  const sb = Math.sin(rotation.pitch);
  const { ends, group, order } = p;
  ends.fill(0);
  for (let i = 0; i < p.count; i++) {
    const x = p.x[i] - cx;
    const y = p.y[i] - cy;
    const z = p.relief[i] * depth + p.z[i];
    const rx = x * ca + z * sa;
    const rz = -x * sa + z * ca;
    const ry = y * cb - rz * sb;
    const zz = y * sb + rz * cb;
    const scale = focal / Math.max(focal * 0.5, focal - zz);
    p.sx[i] = cx + rx * scale;
    p.sy[i] = cy + ry * scale;
    p.ss[i] = p.size[i] * scale;
    const bucket = clamp(Math.floor((zz / longest + 0.5) * BUCKETS), 0, BUCKETS - 1);
    group[i] = bucket * 2 + p.paper[i];
    ends[group[i]]++;
  }
  // Counts to starts; placing each particle moves its start up to the end of the group.
  for (let g = 0, start = 0; g < ends.length; g++) {
    const size = ends[g];
    ends[g] = start;
    start += size;
  }
  for (let i = 0; i < p.count; i++) order[ends[group[i]]++] = i;
}
