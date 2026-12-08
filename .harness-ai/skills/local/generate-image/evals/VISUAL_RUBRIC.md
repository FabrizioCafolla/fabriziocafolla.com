# Visual evaluation protocol

Technical success is not aesthetic approval. Inspect each actual output at fit-to-screen and 100% scale alongside its content source and relevant style references (R1–R3). Prefer an independent vision-capable reviewer; a human has final authority. Never fabricate scores or describe unrun evals as passed.

## Scoring (0–4 each)

| Criterion | Weight | 0 | 2 | 4 |
|---|---:|---|---|---|
| Content fidelity | 30% | Wrong subject, logo, or layout | Recognizable but details or geometry drift | Correct subject, landmarks, text, logo, and framing; only requested edits |
| Organic grain | 25% | Smooth tint, periodic grid, or uniform noise | Some grain, but inconsistent or detached from tone | Organic stippling; density follows lighting and shape, like R1 |
| Tonal separation | 20% | Muddy or unreadable | Adequate contrast, some detail loss | Clear highlights, dense shadows, granular transitions; readable details |
| Print character | 15% | Neon glow, digital shading, unrelated ornament | Mixed analog and digital appearance | Matte, tactile, restrained single-ink print appearance |
| Finish and series consistency | 10% | Artifacts, fake alpha, or obvious series mismatch | Minor roughness or grain mismatch | Clean contours, appropriate alpha, coherent grain scale and contrast |

Use 1 and 3 for intermediate quality. Weighted score = sum(weight × score/4), on a 0–100 scale. Provisional release threshold: ≥85, every criterion ≥3. Hard fail regardless of score: wrong subject, wrong logo/text, missing or duplicated target, collage replacing files, wrong aspect ratio, broken alpha, or failed technical checks. For creative tasks compare against the brief rather than a source image. Compare identity only for visual fidelity to a supplied portrait; do not identify people by name. Do not infer identity or other personal information.

## Reviewer output

Produce JSON per target: `id`, `scores` (five integer values 0–4), `weighted_score`, `hard_failures` (array), `evidence` (specific visible observations), `decision` (`pass`, `fail`, or `not_reviewed`), `correction` (targeted edit). If a reference or output is inaccessible, use `not_reviewed`. Do not score an unseen image. For a batch, also inspect a contact sheet for consistency and near-duplicates; the sheet is not a deliverable replacement.

## Regression cases

- Lighthouse: frame, lighthouse position, rays, palms, waves and sky geometry.
- Terraform: four-part mark, orientation, border, geometric silhouette; no invented logo.
- Desert: landscape and ornate frame, portrait ratio, sun and dune separation.
- Portrait: hair edges, face and glasses shape, restrained reflections; genuine alpha if requested.
- Synthetic ramp: deterministic seed, both exact RGB values, monotonic local paper coverage.
- Negative tests: wrong palette, inverted tone, flattened threshold, wrong size, damaged alpha, fake transparency, duplicate output.

The automated script measures local coverage and correlation as proxies, not semantic fidelity or grain beauty. It checks exact duplicate pixels, not every near-duplicate. The 85-point rubric and numerical thresholds are starting policies, not validated human-preference benchmarks. Build a human-rated golden set over time, separate tuning and holdout images, track false accepts/rejects, and adjust thresholds with evidence. Version references, settings, and reports. Never optimize exclusively for numeric scores.
