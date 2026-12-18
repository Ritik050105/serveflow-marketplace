# Mender Blender 3D Virtual Environment Pipeline

Builds the architectural cutaway 3D home model (`admin/public/models/mender-home-ecosystem.glb`) inside a low-memory headless Blender + Python virtual environment.

## Environment & Low-Memory Guardrails
- **Blender Version**: Blender 5.2.3 LTS headless (`blender --python-use-system-env -b --threads 2 --factory-startup`)
- **Python Virtual Environment**: `/opt/mender-blender-venv` (created with `--system-site-packages`, isolated from host OS Python)
- **Memory Caps**:
  - `bpy.context.preferences.system.memory_cache_limit = 256` (256 MB cap)
  - Low-poly parametric architectural meshes with 2-segment bevels & procedural Principled BSDF materials (no heavy 4K raster textures)
  - Direct `.glb` binary glTF export (~304 KB) for Three.js WebGL rendering with full geometry/renderer `.dispose()` cleanup

## Re-generate 3D Scene Asset
```bash
wsl -d kali-linux -u root -- bash -c "export PYTHONPATH=/opt/mender-blender-venv/lib/python3.14/site-packages:/usr/lib/python3/dist-packages && source /opt/mender-blender-venv/bin/activate && blender --python-use-system-env -b --threads 2 --factory-startup --python '/mnt/e/New folder (2)/blender-studio/generate_home_scene.py' -- '/mnt/e/New folder (2)/admin/public/models/mender-home-ecosystem.glb'"
```
