// <particle-effect>: draws the image it contains as moving particles on the canvas beside it; with
// reduced motion, as still particles. The styles hide the image: it shows again, with
// `data-fallback`, only without a canvas, if the image cannot be read or nothing is drawn in time.
import { quality } from "../../configs/particles";
import { type Config, KEYS, resolveConfig, SEED } from "./config";
import {
  clamp,
  frameTime,
  type Particles,
  type Pointer,
  project,
  rotate,
  sampleParticles,
  step,
} from "./physics";

const INK = "#2e8b7a";
const PAPER = "#ffffff";
// Share of the cells that may hold a particle: an opaque picture gets a coarser grid.
const MAX_FILL = 0.5;
// The image shows if nothing is drawn this long after it came into view.
const TIMEOUT = 5000;
// Room around the image for the particles that leave it, as a share of its longer side.
const MARGIN = 0.22;

export interface Stats {
  count: number;
  /** Quality level in use, 0 the best: see src/configs/particles.ts. */
  level: number;
  frames: number;
  running: boolean;
  /** Distance of the farthest particle from its rest position, in CSS pixels. */
  displacement: number;
}

export class ParticleEffectElement extends HTMLElement {
  /** Changes parameters while running; returns the values in use. */
  configure?: (_next: Partial<Record<keyof Config | "seed", unknown>>) => Config;
  #stats?: () => Stats;
  #stop?: () => void;

  get stats(): Stats | undefined {
    return this.#stats?.();
  }

  connectedCallback() {
    if (this.#stop) return;
    const img = this.querySelector("img");
    const canvas = this.querySelector("canvas");
    const ctx = canvas?.getContext("2d");
    if (!img) return;
    if (!canvas || !ctx) return this.setAttribute("data-fallback", "");

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const coarse = matchMedia("(pointer: coarse)");
    const pointer: Pointer = { x: 0, y: 0, active: false };
    const rotation = { yaw: 0, pitch: 0 };
    let config = resolveConfig(this.dataset);
    let seed = Number(this.dataset.seed ?? SEED) || SEED;
    let particles: Particles | undefined;
    let built = "";
    let width = 0;
    let height = 0;
    let padX = 0;
    let padY = 0;
    let frame = 0;
    let frames = 0;
    let previous = 0;
    let clock = 0;
    let visible = false;
    let level = 0;
    let skipped = 0;
    const times: number[] = [];
    let timeout = 0;

    const draw = (p: Particles) => {
      project(p, config, rotation, width, height);
      ctx.clearRect(-padX, -padY, width + 2 * padX, height + 2 * padY);
      for (let group = 0, i = 0; group < p.ends.length; group++) {
        if (i === p.ends[group]) continue;
        ctx.fillStyle = group % 2 ? PAPER : INK;
        for (; i < p.ends[group]; i++) {
          const n = p.order[i];
          const size = p.ss[n];
          ctx.fillRect(p.sx[n] - size / 2, p.sy[n] - size / 2, size, size);
        }
      }
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const tick = (now: number) => {
      if (!particles) return;
      // Fewer particles and pixels until the frames are short enough. Never measured while the
      // pointer is on it: sampling again puts every particle at rest.
      if (previous && !pointer.active && level < quality.levels.length - 1) {
        if (skipped < quality.warmup) skipped++;
        else if (times.push(now - previous) === quality.sample) {
          const slow = frameTime(times) > quality.maxFrame;
          times.length = 0;
          if (slow) {
            level++;
            frame = 0;
            return build();
          }
        }
      }
      const dt = previous ? clamp((now - previous) / (1000 / 60), 0.25, 2) : 1;
      previous = now;
      clock += dt / 60;
      rotate(rotation, config, pointer, width, height, clock, dt);
      step(particles, config, pointer, clock, dt, width / 520);
      draw(particles);
      frames++;
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      if (frame || !particles || !visible || document.hidden || motion.matches) return;
      previous = skipped = times.length = 0;
      frame = requestAnimationFrame(tick);
    };
    const showImage = () => {
      stop();
      particles = undefined;
      built = "";
      this.removeAttribute("data-ready");
      this.setAttribute("data-fallback", "");
    };
    const build = (): void => {
      // Nothing is sampled before the image is on screen.
      if (!visible) return;
      if (!img.complete || !img.naturalWidth || !img.offsetWidth || !img.offsetHeight) return;
      const box = img.getBoundingClientRect();
      const margin = Math.max(img.offsetWidth, img.offsetHeight) * MARGIN;
      // The canvas never passes the sides of the window: no sideways scroll.
      const side = Math.floor(
        clamp(Math.min(box.left, document.documentElement.clientWidth - box.right), 0, margin)
      );
      const { share, ratio: most } = quality.levels[level];
      const ratio = Math.min(window.devicePixelRatio || 1, most);
      const touch = coarse.matches;
      const place = [img.offsetLeft, img.offsetTop, img.offsetWidth, img.offsetHeight, side];
      const key = [...place, ratio, touch, level, seed, config.density].join();
      if (key === built) return;
      width = img.offsetWidth;
      height = img.offsetHeight;
      padX = side;
      padY = Math.round(margin);

      const budget = (touch ? quality.touchBudget : quality.budget) * share;
      const spacing = Math.max(
        config.density * (touch ? 1.25 : 1),
        Math.sqrt((width * height) / budget)
      );
      // The image fills its box: `object-fit` and rounded corners are not read.
      const sample = (cell: number) => {
        const cols = Math.max(1, Math.floor(width / cell));
        const rows = Math.max(1, Math.floor(height / cell));
        const reduced = document.createElement("canvas");
        reduced.width = cols;
        reduced.height = rows;
        const reader = reduced.getContext("2d", { willReadFrequently: true })!;
        reader.imageSmoothingQuality = "high";
        reader.drawImage(img, 0, 0, cols, rows);
        const { data } = reader.getImageData(0, 0, cols, rows);
        return sampleParticles(data, cols, rows, width / cols, height / rows, seed);
      };
      try {
        particles = sample(spacing);
        const excess = particles.count / (budget * MAX_FILL);
        if (excess > 1) particles = sample(spacing * Math.sqrt(excess));
      } catch {
        return showImage(); // an image of another origin, or one that cannot be decoded
      }
      if (!particles.count) return showImage();

      canvas.width = Math.round((width + 2 * padX) * ratio);
      canvas.height = Math.round((height + 2 * padY) * ratio);
      Object.assign(canvas.style, {
        width: `${width + 2 * padX}px`,
        height: `${height + 2 * padY}px`,
        left: `${img.offsetLeft - padX}px`,
        top: `${img.offsetTop - padY}px`,
      });
      ctx.setTransform(ratio, 0, 0, ratio, padX * ratio, padY * ratio);
      built = key;
      draw(particles);
      clearTimeout(timeout);
      canvas.style.transition = config.fadeIn ? `opacity ${config.fadeIn}s` : "";
      this.removeAttribute("data-fallback");
      this.setAttribute("data-ready", "");
      start();
    };

    this.configure = (next) => {
      config = resolveConfig(next, config);
      for (const key of KEYS) this.dataset[key] = String(config[key]);
      if (Number.isFinite(Number(next.seed))) seed = Number(next.seed);
      build();
      return { ...config };
    };
    this.#stats = () => {
      let displacement = 0;
      for (let i = 0; i < (particles?.count ?? 0); i++)
        displacement = Math.max(
          displacement,
          Math.hypot(particles!.x[i] - particles!.ox[i], particles!.y[i] - particles!.oy[i])
        );
      return { count: particles?.count ?? 0, level, frames, running: frame !== 0, displacement };
    };

    const events = new AbortController();
    const on = (target: EventTarget, type: string, listener: (_event: Event) => void) =>
      target.addEventListener(type, listener, { signal: events.signal, passive: true });
    const move = (event: Event) => {
      const { clientX, clientY } = event as PointerEvent;
      const box = img.getBoundingClientRect();
      pointer.x = clientX - box.left;
      pointer.y = clientY - box.top;
      pointer.active = true;
    };
    const release = () => {
      pointer.active = false;
    };
    on(this, "pointermove", move);
    on(this, "pointerdown", move);
    on(this, "pointerleave", release);
    on(this, "pointercancel", release);
    on(this, "pointerup", (event) => {
      if ((event as PointerEvent).pointerType !== "mouse") release();
    });
    on(img, "load", () => {
      built = "";
      build();
    });
    on(img, "error", showImage);
    on(motion, "change", () => {
      // Back to rest, then still particles or the loop again.
      stop();
      built = "";
      rotation.yaw = rotation.pitch = 0;
      build();
    });
    on(coarse, "change", () => build());
    on(document, "visibilitychange", () => (document.hidden ? stop() : start()));
    const resize = new ResizeObserver(() => build());
    resize.observe(img);
    resize.observe(document.documentElement);
    const view = new IntersectionObserver((entries) => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) {
        if (!particles && !timeout)
          timeout = window.setTimeout(() => particles || showImage(), TIMEOUT);
        build();
        return start();
      }
      release();
      stop();
    });
    view.observe(img);

    // From here on this element decides when the image shows.
    this.setAttribute("data-live", "");
    if (img.complete && !img.naturalWidth) showImage();

    this.#stop = () => {
      stop();
      clearTimeout(timeout);
      particles = undefined;
      built = "";
      this.removeAttribute("data-ready");
      this.removeAttribute("data-fallback");
      events.abort();
      resize.disconnect();
      view.disconnect();
      this.configure = undefined;
      this.#stats = undefined;
    };
  }

  disconnectedCallback() {
    this.#stop?.();
    this.#stop = undefined;
  }
}

if (!customElements.get("particle-effect"))
  customElements.define("particle-effect", ParticleEffectElement);
