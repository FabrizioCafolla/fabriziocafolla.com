import { describe, expect, it } from "vitest";
import { DEFAULTS, effectConfig, KEYS, resolveConfig } from "../../src/components/particles/config";
import {
  createRandom,
  influence,
  type Particles,
  project,
  rotate,
  sampleParticles,
  step,
  frameTime,
} from "../../src/components/particles/physics";
import { parameters, presets } from "../../src/configs/particles";

const SIZE = 520;
const away = { x: 0, y: 0, active: false };
const still = { yaw: 0, pitch: 0 };

/** A 20 x 20 opaque teal and white image drawn 520px wide. */
function sample(seed = 1) {
  const pixels = new Uint8ClampedArray(20 * 20 * 4).fill(255);
  for (let i = 0; i < pixels.length; i += 8) pixels.set([46, 139, 122], i);
  return sampleParticles(pixels, 20, 20, 26, 26, seed);
}

const farthest = (p: Particles) =>
  Math.max(
    ...Array.from({ length: p.count }, (_, i) => Math.hypot(p.x[i] - p.ox[i], p.y[i] - p.oy[i]))
  );

function run(p: Particles, config = DEFAULTS, pointer = away, frames = 60, dt = 1) {
  for (let f = 0; f < frames; f++) {
    project(p, config, still, SIZE, SIZE);
    step(p, config, pointer, (f * dt) / 60, dt, 1);
  }
}

describe("configuration", () => {
  it("has a default inside the range of every parameter and of every preset", () => {
    for (const key of KEYS) {
      const { default: value, min, max } = parameters[key];
      expect(value, key).toBeGreaterThanOrEqual(min);
      expect(value, key).toBeLessThanOrEqual(max);
    }
    for (const [name, preset] of Object.entries(presets))
      expect(resolveConfig(preset), name).toMatchObject(preset);
  });

  it("clamps, and ignores what is not a number", () => {
    expect(resolveConfig({})).toEqual(DEFAULTS);
    expect(resolveConfig({ radius: 9999, strength: -1 })).toMatchObject({
      radius: parameters.radius.max,
      strength: 0,
    });
    expect(
      resolveConfig({ radius: "x", idle: NaN, tilt: "", depth: null, zBurst: Infinity })
    ).toEqual(DEFAULTS);
    expect(resolveConfig({ radius: "60" }).radius).toBe(60);
  });

  it("reads effects: defaults, preset, overrides; an unknown name throws", () => {
    expect(effectConfig("particles")).toEqual(DEFAULTS);
    expect(effectConfig("portrait")).toEqual(resolveConfig(presets.portrait));
    expect(effectConfig("portrait", { radius: 90 })).toMatchObject({ radius: 90, strength: 80 });
    expect(() => effectConfig("nope" as never)).toThrow("unknown effect");
  });
});

describe("quality", () => {
  it("measures the frames without the slowest tenth", () => {
    expect(frameTime([...Array(36).fill(20), 500, 500, 500, 500])).toBe(20);
    expect(frameTime([...Array(30).fill(16), ...Array(10).fill(33)])).toBeGreaterThan(18.5);
  });
});

describe("particles", () => {
  it("draws the same numbers and particles from the same seed", () => {
    const a = createRandom(7);
    const b = createRandom(7);
    const numbers = Array.from({ length: 5 }, a);
    expect(numbers).toEqual(Array.from({ length: 5 }, b));
    expect(numbers.every((n) => n >= 0 && n < 1)).toBe(true);
    expect(sample(3).ox).toEqual(sample(3).ox);
    expect(sample(3).ox).not.toEqual(sample(4).ox);
  });

  it("has no particle where the image is transparent", () => {
    expect(sampleParticles(new Uint8ClampedArray(400), 10, 10, 1, 1, 1).count).toBe(0);
    expect(sample().count).toBe(400);
  });

  it("has a pointer field that is a circle only without roughness", () => {
    const reach = (roughness: number) =>
      Array.from({ length: 12 }, (_, i) => {
        const angle = (i / 12) * Math.PI * 2;
        return influence(30 * Math.cos(angle), 30 * Math.sin(angle), angle, 75, roughness, 0, 0);
      });
    expect(new Set(reach(0).map((u) => u.toFixed(6))).size).toBe(1);
    expect(new Set(reach(0.7).map((u) => u.toFixed(6))).size).toBeGreaterThan(6);
    expect(influence(200, 0, 0, 75, 0.7, 0, 0)).toBe(0);
  });

  it("is pushed by the pointer, not all alike, and springs back", () => {
    const p = sample();
    const config = effectConfig("portrait", { idle: 0 });
    run(p, config, { x: 260, y: 260, active: true });
    const pushed = farthest(p);
    expect(pushed).toBeGreaterThan(5);
    expect(pushed).toBeLessThan(config.strength * 1.5);
    run(p, config, away, 240);
    expect(farthest(p)).toBeLessThan(0.1);
  });

  it("moves at rest", () => {
    const p = sample();
    run(p);
    expect(farthest(p)).toBeGreaterThan(0.1);
    expect(farthest(p)).toBeLessThan(2);
  });

  it("moves about the same at 60 and 120 frames a second", () => {
    const a = sample();
    const b = sample();
    const pointer = { x: 260, y: 260, active: true };
    const config = resolveConfig({ idle: 0, turbulence: 0, roughness: 0 });
    run(a, config, pointer, 30, 1);
    run(b, config, pointer, 60, 0.5);
    expect(Math.abs(farthest(a) - farthest(b))).toBeLessThan(farthest(a) * 0.15);
  });

  it("stays finite with the pointer on a particle and every parameter at its limits", () => {
    for (const limit of ["min", "max"] as const) {
      const p = sample();
      const config = resolveConfig(Object.fromEntries(KEYS.map((k) => [k, parameters[k][limit]])));
      project(p, config, still, SIZE, SIZE);
      run(p, config, { x: p.sx[0], y: p.sy[0], active: true }, 300, 2);
      const values = [...p.x, ...p.y, ...p.z, ...p.sx, ...p.sy, ...p.ss];
      expect(values.every((v) => Number.isFinite(v) && Math.abs(v) < SIZE * 4)).toBe(true);
    }
  });

  it("projects flat with the 3D at zero, and larger when nearer", () => {
    const p = sample();
    const flat = effectConfig("flat");
    const rotation = { yaw: 0, pitch: 0 };
    rotate(rotation, flat, { x: 520, y: 0, active: true }, SIZE, SIZE, 1, 1);
    expect(rotation).toEqual({ yaw: 0, pitch: 0 });
    project(p, flat, rotation, SIZE, SIZE);
    for (let i = 0; i < p.count; i++) {
      expect(p.sx[i]).toBeCloseTo(p.ox[i], 3);
      expect(p.ss[i]).toBeCloseTo(p.size[i], 3);
    }
    p.z[0] = 50;
    project(p, flat, rotation, SIZE, SIZE);
    expect(p.ss[0]).toBeGreaterThan(p.size[0]);
  });

  it("draws every particle once, far ones first", () => {
    const p = sample();
    project(p, DEFAULTS, still, SIZE, SIZE);
    expect(new Set(p.order).size).toBe(p.count);
    const groups = [...p.order].map((i) => p.group[i]);
    expect(groups).toEqual([...groups].sort((a, b) => a - b));
    expect(p.ends[p.ends.length - 1]).toBe(p.count);
  });
});
