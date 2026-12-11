# FIFO Marketing — Fast Input, Flawless Output

Single-page website for FIFO Marketing, Chennai, India: AI-generated ads, posters and marketing content for brands.

## Structure

- `index.html` — the built page (open it from a local web server, see below)
- `media/` — brand film, ad reel, poster frames and project images
- `src/` — source parts; `python3 src/build.py` rebuilds `index.html`

## Run locally

Videos need to be served over HTTP (not opened as a file):

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Libraries

GSAP 3.12.5 + ScrollTrigger (cdnjs), Lenis 1.1.13 (jsDelivr), Archivo and JetBrains Mono (Google Fonts).
