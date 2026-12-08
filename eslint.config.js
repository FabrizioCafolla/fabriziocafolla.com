import { eslintWalleConfigs } from "./src/@walle/eslint.preset.js";

// Agent skills and what `harnessai sync` writes from them are not site code.
export default [{ ignores: [".agents/", ".claude/", ".harness-ai/"] }, ...eslintWalleConfigs];
