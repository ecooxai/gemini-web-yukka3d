# AGENTS.md — Gemini Web 3D Yuukapa Project

- **Project**: `gemini-web-yukka3d` (`project/demo3d/gemini4neontask/yukka3d`)
- **Active Branch**: `gemini-yukka3d`
- **Model / Tool**: `Gemini` (`Webterm`, Three.js `WebGPURenderer` + `WebGLRenderer`, Vite)
- **Output Directory**: `./dist` (web app + showcase images + 60s showcase videos `1000x1200` and `1600x1000`)
- **Architecture**:
  - `src/main.js` — WebGPU-first renderer with explicit WebGL 2 fallback prompt (never auto-falls back), live canvas-swap backend switching, resolution/orientation controls (`900x1200` default, exact CSS sizing, 1/2 CSS below `900px`), studio lighting & gradient backdrop.
  - `src/geometryUtils.js` — Normalized-Y lofting, radial/parallel-transport hair ribbons, open-front double-walled garment meshes.
  - `src/textures.js` — Procedural Canvas2D PBR textures (face, Blue Archive eyes, pinstripe pajama, knit cardigan, hair fibers, Seminar OS tablet).
  - `src/parts/headAndHair.js`, `src/parts/bodyAndOutfit.js`, `src/buildYuuka.js` — Modular 100% procedural Hayase Yuuka (Pajama ver.) character.
  - `scripts/capture.mjs` — Automated Vite build, WebGPU 6-view capture, WebGL/resolution/modal verification, and 1s CPU/RAM monitor.
  - `scripts/make_showcase.mjs` — Generates bannered showcase images and 60s `1000x1200` + `1600x1000` MP4 videos into `./dist`.
- **Preview & Tunnel**: `vite.config.js` enables `allowedHosts: true` for `cloudflared` HTTPS tunnel proxying.
