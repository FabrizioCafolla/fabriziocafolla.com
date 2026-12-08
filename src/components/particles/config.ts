// Reading of src/configs/particles.ts: validation and presets. No browser code here.
import { parameters, presets } from "../../configs/particles";

export type Key = keyof typeof parameters;
export type Config = Record<Key, number>;
/** "particles" is the defaults alone. */
export type Effect = "particles" | keyof typeof presets;

export const KEYS = Object.keys(parameters) as Key[];
export const DEFAULTS = Object.fromEntries(
  KEYS.map((key) => [key, parameters[key].default])
) as Config;
export const SEED = 2026;

/** Every parameter, clamped to its range; a missing or invalid value keeps the one of `base`. */
export function resolveConfig(
  input: Partial<Record<Key, unknown>>,
  base: Config = DEFAULTS
): Config {
  return Object.fromEntries(
    KEYS.map((key) => {
      const raw = input[key];
      const value = raw === undefined || raw === null || raw === "" ? NaN : Number(raw);
      const { min, max } = parameters[key];
      return [key, Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : base[key]];
    })
  ) as Config;
}

/** The values of an effect, with the overrides on top. An unknown name stops the build. */
export function effectConfig(effect: Effect, overrides: Partial<Config> = {}): Config {
  if (effect !== "particles" && !Object.hasOwn(presets, effect))
    throw new Error(`unknown effect "${effect}": see src/configs/particles.ts`);
  return resolveConfig(overrides, resolveConfig(effect === "particles" ? {} : presets[effect]));
}
