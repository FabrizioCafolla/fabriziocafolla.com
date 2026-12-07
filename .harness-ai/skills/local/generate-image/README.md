# Duotone Grain Image Style v2

Start with `SKILL.md`. Give the complete folder to a capable AI agent as a skill. The eight visual references define the style; the Python script provides reproducible finishing and technical checks; the visual rubric evaluates aesthetic quality and content fidelity separately.

## Run locally

Tested in the supplied environment with Python 3.11+ compatible pinned dependencies (see `requirements.txt`). Install dependencies in a virtual environment:

```sh
python -m venv .venv
# Activate the environment for your platform.
python -m pip install -r requirements.txt
python scripts/duotone.py batch examples/manifest.json --report evals/run.json
python -m unittest discover -s evals -p 'test_*.py'
```

The sample manifest processes three included originals at their native dimensions. Sample outputs and the technical report are included. The renderer is not an image generator or background-removal model. The pipeline requires independent visual review for release. See `evals/VISUAL_RUBRIC.md` for scoring and limitations.
