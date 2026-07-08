# STL2STEP

Convert STL mesh files to accurate analytic STEP B-rep files — entirely in your browser. No server upload, no install.

## Features

- **Analytic B-rep output** — planes, cylinders, cones, and spheres become true CAD surfaces, not faceted meshes
- **Private** — all processing happens locally; files never leave your device
- **3D preview** — orbit, pan, and zoom your STL before converting
- **GitHub Pages ready** — static HTML + JavaScript, no build step

## How it works

1. Upload an STL file (drag-and-drop or click)
2. Click **Convert to STEP**
3. The tool segments the mesh, fits analytic surfaces (PCA / least-squares), assembles a B-rep with OpenCASCADE, and downloads a `.stp` file

On first conversion, the OpenCASCADE WASM bundle (~25 MB) is downloaded from a CDN and cached in your browser. Subsequent conversions are much faster.

## Deploy to GitHub Pages

1. Push this repository to GitHub
2. Go to **Settings → Pages**
3. Set source to **Deploy from branch** → `main` → `/ (root)`
4. Your site will be live at `https://<username>.github.io/STL2STEP/`

The `.nojekyll` file is included so GitHub Pages serves all files correctly.

## Local development

ES modules require an HTTP server — opening `index.html` directly as `file://` will not work reliably.

```bash
# Python
python -m http.server 8080

# Node (npx)
npx serve .
```

Then open http://localhost:8080

## Options

| Setting | Description |
|---------|-------------|
| Crease angle | Max dihedral angle (°) for merging triangles into face groups. Lower = more groups. Default: 30° |
| STEP schema | AP214 (recommended) or AP203 (older CAD tools) |
| Wireframe | Toggle mesh wireframe overlay |

## Limitations

- STL is a triangle mesh; conversion quality depends on mesh resolution and how well surfaces match analytic primitives
- Organic or highly irregular shapes may fall back to approximate NURBS patches
- Complex models with many face groups take longer to process
- Requires a modern browser (Chrome, Edge, Firefox, Safari) and an internet connection for the first OpenCASCADE download

## License

MIT — see [LICENSE](LICENSE) if present.

Uses [Three.js](https://threejs.org/) (MIT) and [OpenCASCADE.js](https://github.com/donalffons/opencascade.js) (LGPL).
