# AGENTS.md — Gemini Web 3D Yuukapa Project

- **Project**: `gemini-web-yukka3d` (`project/demo3d/gemini4neontask/yukka3d`)
- **Branch**: `gemini-yukka3d`
- **Model**: Gemini
- **Stack**: Vite + Three.js (`WebGPURenderer` preferred with user-prompted `WebGLRenderer` fallback)
- **Output**: `./dist`
- **Reference**: `ref/yuukapa.png` (Hayase Yuuka Pajama ver. — inspected visually only)
- **Rules**:
  - Build all 3D geometry & textures procedurally from scratch (no external assets).
  - Default resolution `900x1200`, CSS size matches render resolution (1/2 width/height when viewport < 900px).
  - Settings UI for backend (`WebGPU` / `WebGL`), resolution (`900x1200`, `480`, `1280`, `1080`, `2k`, `4k`), orientation (`Vertical` / `Landscape`).
  - Display model name `Gemini` above the 3D model, and `Iter X | XX/100` at bottom right.
  - Light blue default background.
  - Verify all 4 sides + 3/4 + face close-up via headless Chrome Canary (`intel-vulkan` / `nvidia-egl`).
