---
name: generate-image
description: Create or transform images into a consistent, high-contrast, two-color editorial print aesthetic using only teal #2E8B7A and pure white #FFFFFF. Use for portraits, isolated subjects, illustrations, blog covers, travel imagery, technical graphics, and multi-image collections. Preserve the subject and composition of every input while applying organic analog grain, stochastic stippling, and screen-print tonal separation. Never reproduce the content of a style reference or return a collage in place of separate requested images.
---

# Duotone Grain — Image Style Skill

## 1. Creative direction

Create a distinctive editorial visual language that feels like a photographic image or illustration reproduced with a single teal ink on white paper. The result should evoke analog photographic grain, stochastic halftone printing, photogravure, and screen printing: tactile, graphic, high-contrast, and slightly imperfect, but still precise and legible.

The defining characteristic is **tone built from irregular ink density**, not a generic noise overlay, a smooth monochromatic gradient, or a colored version of the original artwork. The grain must be integrated into the image's lighting, forms, and tonal transitions.

The style must work across photography, people, architecture, natural landscapes, geometric symbols, and decorative illustration without forcing them into the same composition or illustration genre.

## 2. Non-negotiable palette

| Role                                | HEX       | RGB             |
| ----------------------------------- | --------- | --------------- |
| Ink / shadows / dark forms          | `#2E8B7A` | `46, 139, 122`  |
| Paper / highlights / negative space | `#FFFFFF` | `255, 255, 255` |

- Use only these two colors in the delivered raster. No black ink, gray pixels, cream paper, additional greens, cyan, magenta, yellow, or other hues.
- Build intermediate perceived tones with the relative coverage of teal and white dots. The apparent lighter and darker greens must arise from optical mixing, not additional RGB colors.
- Teal is the darkest printable tone. White is the brightest. Do not introduce a darker teal to imitate black.
- For a transparent output, alpha is permitted as a separate channel; the visible ink and paper colors remain the same. White highlights within a subject must remain white and opaque, not become holes in the image.
- Image generation models may approximate a HEX code. If exact color values are required, enforce the palette in a final image-processing pass and verify it on the exported file. Do not claim exact compliance from a prompt alone.

## 3. Visual reference library

The supplied reference files have distinct roles. Load or attach them with their roles clearly identified. Never confuse a style reference with the image to be edited.

### R1 — Primary texture and contrast reference

![R1: original red-and-white eye triptych](references/01-primary-grain-reference.webp)

**Extract:** densely speckled midtones, organic photographic grain, rich areas of ink, almost unprinted highlights, sharp dark/light boundaries, and a tactile analog reproduction quality. Grain density changes with facial form and light. The circular catchlights remain crisp and white against dark pupils.

**Do not extract:** the red ink, off-white paper tint, eye subject, three-panel layout, cropping, or margins. The color and composition rules of this skill override those incidental features. Do not generate eyes unless eyes are the requested subject.

### R2 — Portrait application and teal direction

![R2: teal grain portrait with isolated background and simplified lens reflections](references/02-portrait-style-reference.webp)

**Extract:** single-ink teal treatment, recognizable facial features, sharply separated highlights and shadows, granular transitions in skin and hair, natural edges, and restrained white reflections on dark sunglasses. This reference also demonstrates a transparent cutout.

**Do not extract:** the person's identity, pose, face, clothing, or sunglasses unless relevant to the requested image. Do not reproduce small colored edge artifacts or rough mask defects. The supplied portrait is a visual example, not a guarantee of exact palette or alpha values.

### R3 — Illustration application: original versus transformed

| Original content reference                                           | Duotone grain target                                                |
| -------------------------------------------------------------------- | ------------------------------------------------------------------- |
| ![Original lighthouse cover](references/03-lighthouse-original.webp) | ![Transformed lighthouse cover](references/04-lighthouse-grain.png) |
| ![Original Terraform cover](references/05-terraform-original.webp)   | ![Transformed Terraform cover](references/06-terraform-grain.png)   |
| ![Original desert cover](references/07-desert-original.webp)         | ![Transformed desert cover](references/08-desert-grain.png)         |

These examples show how the same texture and palette apply to different visual structures: detailed nature and architecture, precise logos and geometry, and broad flat illustrated shapes. Preserve original frames, rays, ornamental geometry, scene layout, and graphic hierarchy where present; replace their neon colors and lighting effects with printable teal/white tonal relationships. Do not add Art Deco ornaments to an unrelated image merely because these example covers contain them.

**Reference priority:** the current user request and designated content input control subject, layout, and output format. R1 controls texture and tonal character. R2 controls the portrait interpretation and demonstrates teal direction. R3 demonstrates consistent treatment of illustrations. The exact palette in Section 2 overrides every reference's sampled colors. If reference files cannot be loaded, use the written descriptions and disclose the missing visual context rather than inventing reference details.

## 4. Texture, contrast, and rendering

### Grain

- Use fine-to-medium, irregular, stochastic dots and small organic ink clusters. A small amount of variation in grain scale is welcome; avoid a perfectly periodic dot grid.
- Concentrate visible grain in midtones and light-to-shadow transitions. Allow dense shadow cores and open white highlights to remain comparatively clean, with subtle printed texture at their edges.
- Use teal speckling over white for light tones and white speckling within teal for dark tones. Let the density transition gradually while preserving the original form.
- Match grain scale to the output resolution and keep it consistent across a collection. Grain should be visible at normal viewing size and finer details should remain clear at 100% zoom.
- Keep the print finish matte and tactile. Do not add scratches, folds, dust marks, distressed borders, paper fibers, or grunge overlays unless requested.

### Tone and detail

- Establish strong tonal separation, with a clear hierarchy of white highlights, stippled middle tones, and saturated teal shadows. Do not flatten the image into a single silhouette.
- Protect facial landmarks, hair, foliage, small typography, icon shapes, important contours, and negative spaces. Maintain natural proportions and recognizable detail.
- Translate gradients and glows into dot-density transitions. Translate neon lines into crisp ink or white knockout lines as appropriate. No actual luminous glow, glossy digital shading, bloom, chromatic aberration, or multicolor effects.
- Keep edges clean but not sterile; avoid jagged contours, aggressive sharpening halos, banding, or noise that obscures the subject.
- No automatic requirement for photographic realism or vector flatness. A photograph should remain recognizable as a photograph; an illustration should retain its original visual structure.

## 5. Operating modes

### A. Transform an existing image

Default when the user supplies an image and requests this style.

1. Treat the supplied image as the **content source**, not a source of target colors.
2. Preserve the subject, identity where applicable, pose, expression, spatial relationships, perspective, crop, aspect ratio, framing, and existing text/logos unless the user asks for changes.
3. Apply tonal separation, the specified grain, and the two-color palette. Make no unrelated edits. Do not redesign a poster, swap subjects, or redraw a logo unnecessarily.
4. Prefer a source-preserving image-editing workflow when geometry, typography, or fidelity matters. Use a generative edit for explicitly requested creative changes; use deterministic raster processing for exact recoloring, grain, and palette enforcement when available.
5. Export the transformed input as its own file.

### B. Generate a new image

Default when the user describes a new subject rather than supplying a content image.

1. Create the requested scene or subject from the description, using R1–R3 only for style.
2. Establish a strong focal point and readable forms. Use deliberate negative space and a balanced composition appropriate to the brief.
3. Apply the same palette and organic print texture from the beginning. Avoid inventing decorative frames, text, icons, or other objects not requested by the brief.
4. Default to square (1:1) for a new standalone blog cover or portrait when no ratio is specified; respect any explicit ratio.
5. Check the actual result and correct any deviations before delivering it.

### C. Isolate a subject or remove a background

Use when explicitly requested, or when continuing a series of isolated portraits. Do not apply this automatically to complete landscape, decorative, or editorial cover artwork.

- Remove only the external background. Keep the original framing and the full visible subject, including hair, clothing and fine edge details.
- Export a genuine transparent PNG with an alpha channel. Do not render a fake checkerboard, black backdrop, or white rectangle as a substitute for transparency.
- Retain opaque white highlights inside the subject. Do not use global white-to-transparent replacement.
- Remove color fringes and stray background pixels. Preserve natural hair edges and avoid cutout halos.
- If asked to simplify sunglass reflections, retain the original frame and lens shape, use mostly teal lenses with a few restrained white curved highlights, and remove distracting reflected buildings or objects. Do not change the face or other parts of the portrait.

### D. Process a collection

- Count and identify the actual target images. Exclude style-reference images from the target count. Retain the requested input order and use source filenames where available.
- Process one distinct content image per output. If a batch generation tool tends to repeat the first source, invoke it separately for each content image instead of asking for multiple variations of the same input.
- For `N` targets, return `N` distinct individual image files, not a contact sheet, triptych, poster grid, or multiple versions of one target. A contact sheet is optional and supplemental only.
- Preserve each source aspect ratio, including portrait and non-square covers. Do not force them all into squares.
- Match grain scale, contrast, palette, and overall print finish across all outputs. Adjust tonal mapping locally where necessary to preserve readability; do not make all subjects or compositions identical.
- When file tools are available, provide individual PNGs and optionally a ZIP for convenience. If a batch is incomplete, report exactly which files are missing rather than presenting it as complete.

## 6. Reusable image-model prompts

Supply the actual target image as the editable input and the style references as separate conditioning images whenever the model supports this distinction. Replace placeholders before invoking the model. Use a single target per editing call unless the tool explicitly supports independent per-image editing.

### Master transformation prompt

```text
EDIT THE DESIGNATED CONTENT IMAGE: [TARGET IMAGE / DESCRIPTION].

Transform this exact image into a premium high-contrast two-color editorial
screen print. Use a single teal ink (#2E8B7A, RGB 46/139/122) on pure white
(#FFFFFF). Reproduce the organic stochastic photographic grain and dense
stippled tonal transitions of the eye-triptych STYLE REFERENCE, and the teal
print treatment of the portrait STYLE REFERENCE. Those references are for
texture, contrast and rendering only; do not reproduce their subjects or layout.

Preserve the target image's recognizable subject, composition, proportions,
framing, aspect ratio, perspective, important contours, text, logos, and existing
ornamentation. Convert its original colors and lighting into teal ink and white
negative space. Construct intermediate tones through irregular dot density.
Use dense teal shadows, clean white highlights, tactile granular midtones, and
crisp important details. The print should feel analog, matte, and editorial.

[BACKGROUND RULE: preserve the entire original composition / isolate the subject
on genuine transparency, as requested.]

Return ONE standalone image of this target. Do not output the style reference,
new subjects, a grid, alternate versions, added text, or a collage. No additional
colors, black, cream, neon glow, smooth digital gradients, or artificial distress.
```

### Master new-image prompt

```text
Create one editorial image of [SUBJECT / SCENE], with [COMPOSITION / CAMERA
ANGLE], in [ASPECT RATIO], for [USE CASE].

Render it as a tactile two-color analog print using only #2E8B7A teal ink
and #FFFFFF white. Use organic stochastic halftone stippling and photographic
film-grain-like tonal separation, following the provided STYLE REFERENCES for
texture only. Deep teal shadow masses, white paper highlights, granular
midtones, crisp defining contours, controlled contrast, and clear visual hierarchy.
Build apparent intermediate tones from the density of teal and white marks.

[BACKGROUND / REQUIRED DETAILS / TEXT OR LOGO CONSTRAINTS.]

No unrelated elements, no extra colors, no glow, no black ink, no off-white
paper, no smooth airbrushed gradient, no repetitive mechanical halftone grid,
no collage. Return one finished standalone image.
```

### Negative prompt / exclusions

Use a separate negative-prompt field only if the model supports one; otherwise treat these as regular instructions.

```text
full color, neon, synthwave glow, RGB lighting, bloom, cyan, magenta, purple,
yellow, red ink, black ink, gray ink, beige or cream paper, flat monochrome
filter, smooth digital gradients, uniform noise overlay, rigid regular dot
screen, heavy grunge, scratches, excessive distress, muddy midtones, crushed
shadows that erase detail, invented objects, altered identity, distorted logo,
misspelled text, changed framing, cropped subject, duplicate subject, reference
image reproduction, triptych, contact sheet, collage, fake transparency,
checkerboard baked into image, edge halo, unwanted watermark
```

## 7. Exact-palette finishing workflow (optional, tool-dependent)

Use a deterministic finishing pass if the image generator produces approximate colors or if the user requests source-exact transformations.

1. Load the original or generated image. Preserve its dimensions/aspect ratio and its independent alpha mask, if any.
2. Derive a luminance or tonal map. For colored illustrations, consider a hue-aware tonal conversion when equal-luminance colors would otherwise merge. Preserve significant adjacent shapes, text, and logo contrast.
3. Adjust levels and contrast with a monotonic curve. Avoid crushing fine shadow detail or clipping highlight structure. Apply only mild local contrast correction where necessary.
4. Convert tone into an ink-coverage probability, with high coverage for shadows and low coverage for highlights.
5. Use stochastic or blue-noise-like thresholding, or a comparable irregular dither, to convert that coverage into a binary ink mask. Use correlated grain at a controlled scale if desired, rather than a purely uniform noise overlay. Preserve fine edges. A fixed seed per image is useful for reproducibility.
6. Assign every ink pixel `(46, 139, 122)` and every paper pixel `(255, 255, 255)`. Keep the alpha mask independent for cutouts.
7. Finish any resizing or filtering **before** the binary palette mapping, since later antialiasing can reintroduce intermediate RGB values. Export as lossless PNG in sRGB. Avoid JPEG for final files when exact pixel colors matter.
8. Check the set of RGB values in all nontransparent pixels. Only the two allowed tuples may appear. For transparency, also verify actual alpha values and absence of visible fringe artifacts.

This workflow is a practical fallback, not a requirement to use any specific software, library, or image model. Tune grain and tonal mapping against the supplied visual references rather than treating a fixed numerical grain strength as universal.

## 8. Acceptance checklist

Before delivering, inspect every output individually, not just a combined preview.

- [ ] Correct subject and source; no accidental reproduction of the reference images.
- [ ] Original composition, aspect ratio, and essential details preserved for editing tasks.
- [ ] Correct number of distinct standalone files, in source order; no repeated first image.
- [ ] Exact teal/white palette in final pixels when verification tools are available.
- [ ] Grain is organic, visibly tonal, and coherent with R1; not simply a flat overlay.
- [ ] White highlights are clear; teal shadow areas retain necessary detail.
- [ ] No neon colors, digital glow, unintended gradients, or additional decorative motifs.
- [ ] Text and logos remain readable and faithful to the source.
- [ ] True transparent background only where required; internal highlights and subject edges remain intact.
- [ ] Visual consistency across the entire collection at thumbnail and full-size views.
- [ ] Final exports exist, open correctly, and correspond to their filenames.

If a check fails, correct that specific issue without changing unrelated image content. If technical limitations prevent correction or verification, describe them explicitly. Never claim that a palette, transparency, output count, or file has been verified unless it actually has.

## 9. Delivery convention

For an ordinary cover or portrait request, deliver the finished image, not a long explanation. For a collection, deliver the individual files and optionally an archive. Prefer lossless PNG; retain original proportions and native resolution by default, or use the requested output dimensions. A square 2048 × 2048 export is a useful high-resolution option for square covers if upscaling or generation at that size is available and appropriate, not a reason to crop non-square artwork or misrepresent source detail.

Suggested filename: `<source-name>-grain-2e8b7a.png`.

**Core principle: preserve the content; replace the rendering language.**

## 10. Executable workflow and evaluation gates (v2)

When a Python runtime is available, prefer the bundled `scripts/duotone.py` for source-preserving transforms. It applies deterministic, seeded stochastic ink-density rendering, exact RGB assignment, and independent alpha preservation. Do not call an image generator solely to recolor a source. For new scenes, creative changes or background isolation, first generate or edit the designated content image, then stage that result as a source for the finishing script. The script does not perform semantic generation, object removal, segmentation, logo repair or OCR. Use a genuine alpha mask before finishing a cutout. Keep the unmodified original available for visual comparison.

Install pinned dependencies with `python -m pip install -r requirements.txt` in a compatible Python environment. Run from the skill folder:

```sh
python scripts/duotone.py render input.png output.png
python scripts/duotone.py batch examples/manifest.json --report evals/run.json
python scripts/duotone.py eval examples/manifest.json --report evals/recheck.json
python -m unittest discover -s evals -p 'test_*.py'
```

Create a manifest for the actual targets, one ID and one unique output path per image, in requested order. Paths are relative to the manifest. Do not insert style references as targets. `parameters` may be set globally or per item: `seed` (42), `black` (0.045), `white` (0.94), `gamma` (1.0), `grain_scale` (0.65), `contrast` (0.12). Raise gamma to darken midtones; lower it to lighten them. Adjust levels only to protect detail. Grain scale controls spatial clustering rather than an overlay opacity. Keep parameters fixed across a series unless justified; record exceptions. Reproducibility is for decoded inputs and a pinned runtime, not for generative models or arbitrary library versions.

The default `mode: transform` compares the output to the staged source at native dimensions and requires an unchanged alpha mask. For evaluating creative work without a matching source, use `mode: creative` in an eval-only manifest and use the visual rubric against the original brief. A `background: transparent` item requires real transparency; the script cannot judge whether the correct background was removed. For a staged creative edit, separately compare its content to the original source or brief, not merely to itself.

**Release procedure:**

1. Run the batch processor and read the JSON report. Require all technical checks to pass: valid PNG, exact visible palette, nonempty image, dimensions and alpha for transforms, tonal preservation proxies, count and distinct outputs. The command exits nonzero on failures. Resolve missing/invalid files and collisions before delivery.
2. Read `evals/VISUAL_RUBRIC.md`. Inspect every actual output and evaluate semantic fidelity, organic grain, tonal separation, analog print character, edge quality, and series consistency. Record independent visual scores and evidence. No automated numerical metric guarantees the intended aesthetic.
3. Correct failed criteria specifically. Repeat checks after every change, including export. No post-export resize, color conversion, JPEG compression, or filtering of the binary image without re-enforcing the palette.
4. Release only after technical and visual gates pass, or explicitly disclose any unverified gate. If no execution environment exists, use the visual instructions and state that exact technical checks are unverified.

The included before/after images are aesthetic examples; some were resized in prior workflows and are not byte-exact regression targets. The executable regression suite instead uses synthetic fixtures and the three original reference images. The default thresholds are provisional. Treat `evals/reference-run.json` as evidence of a technical run, not human aesthetic certification.
