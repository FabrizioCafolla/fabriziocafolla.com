// The particle effect on images: every parameter and every preset. Edit the values here.
// Turn it on with `effect="particles"` (the defaults below) or `effect="<preset name>"`.
// Pixel values are for an image 520px wide and scale with the width drawn.

/** `default` used when nothing else is said; a value outside `min`..`max` is brought inside. */
export const parameters = {
  // Distance between particles, px: lower is finer. The particle budget sets a floor to it.
  density: { default: 2, min: 1.3, max: 5, step: 0.1 },
  // Reach of the pointer, px.
  radius: { default: 95, min: 15, max: 250, step: 5 },
  // How far the pointer pushes the particles, px.
  strength: { default: 28, min: 0, max: 100, step: 1 },
  // Motion at rest, px.
  idle: { default: 0.6, min: 0, max: 5, step: 0.1 },
  // Irregularity of the pointer field and of the mobility: 0 is a circle.
  roughness: { default: 0.7, min: 0, max: 1, step: 0.05 },
  // Sideways swirl of the pushed particles.
  turbulence: { default: 0.55, min: 0, max: 1, step: 0.05 },
  // Falloff of the pointer field: higher keeps the push near the pointer.
  softness: { default: 2.2, min: 1, max: 4, step: 0.1 },
  // Stiffness of the spring that brings a particle back.
  recovery: { default: 0.085, min: 0.025, max: 0.18, step: 0.005 },
  // 2.5D relief, px: a head shape in the middle of the image. 0 for a flat picture.
  depth: { default: 30, min: 0, max: 100, step: 1 },
  // Rotation that follows the pointer, degrees.
  tilt: { default: 8, min: 0, max: 25, step: 1 },
  // Distance of the camera, in image widths: lower exaggerates the perspective.
  perspective: { default: 2.5, min: 1.5, max: 5, step: 0.1 },
  // Movement towards or away from the camera under the pointer, px.
  zBurst: { default: 24, min: 0, max: 100, step: 1 },
  // Slow rotation at rest, degrees.
  idleTilt: { default: 1.2, min: 0, max: 6, step: 0.1 },
  // Fade in of the first drawing, seconds, from an empty area. 0 shows it at once.
  fadeIn: { default: 0, min: 0, max: 2, step: 0.1 },
} as const;

/** How much work a frame may take, and what is given up on a machine that cannot keep up. */
export const quality = {
  // Most cells the image is divided into, with a mouse and with touch.
  budget: 48_000,
  touchBudget: 20_000,
  // Longest mean frame, ms, before going down a level: 18.5 is about 54 frames a second, which
  // leaves room for the work added by the pointer. The slowest tenth of the frames is ignored.
  maxFrame: 18.5,
  // Frames left out after each drawing starts, then frames measured.
  warmup: 15,
  sample: 40,
  // From the best down: share of the budget, highest pixel ratio of the canvas.
  levels: [
    { share: 1, ratio: 2 },
    { share: 0.6, ratio: 1.5 },
    { share: 0.36, ratio: 1.25 },
    { share: 0.22, ratio: 1 },
  ],
};

/** Named sets of values; what a preset does not say keeps its default. */
export const presets = {
  // The portrait of the home page.
  portrait: {
    density: 1.3,
    radius: 50,
    strength: 80,
    idle: 0.4,
    roughness: 0.65,
    turbulence: 0.4,
    softness: 4,
    recovery: 0.115,
  },
  subtle: {
    radius: 55,
    strength: 14,
    idle: 0.3,
    roughness: 0.65,
    turbulence: 0.35,
    softness: 2.8,
  },
  wind: {
    radius: 110,
    strength: 55,
    idle: 1.1,
    roughness: 1,
    turbulence: 1,
    softness: 1.6,
    recovery: 0.05,
  },
  radial: {
    roughness: 0,
    turbulence: 0,
    softness: 2,
    depth: 0,
    tilt: 0,
    zBurst: 0,
    idleTilt: 0,
  },
  relief: { depth: 65, tilt: 16, zBurst: 55, idleTilt: 2.5 },
  // No 3D at all: for pictures that are not a portrait.
  flat: { depth: 0, tilt: 0, zBurst: 0, idleTilt: 0 },
} satisfies Record<string, Partial<Record<keyof typeof parameters, number>>>;
