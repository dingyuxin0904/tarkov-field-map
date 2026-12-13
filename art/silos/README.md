# Central silo study

This standalone Blender scene explores a realistic material direction for the
Factory map. It follows the six footprints in `src/industrialKit.js`. The shell,
catwalks, inspection equipment, lighting and signs are original illustrative
details. They do not establish in-game routes, dimensions or extraction points.
The study has no game or web runtime dependencies.

## Review

Open the locally generated `Silo_Hall.blend` in Blender. Use the Scene selector
to switch views. Press F12 to render. The initial solid viewport uses material
colors. Cycles shows the full materials and light. All 21 texture maps are
packed, and the lettering is geometry.

| Scene | Output in renders/ | View |
| --- | --- | --- |
| 01 Cutaway | atlas.png | Roof and walls removed, orthographic map view |
| 02 Overlook | hall.png | Industrial hall, high angle |
| 03 Process aisle | aisle.png | Central passage at 1.64 m |
| 04 Service access | detail.png | Vessel hatch and discharge line |
| 05 Inspection | instrument.png | Dial and handwheel with depth of field |

## Rebuild on Windows

From this directory, run the following with PowerShell 7 and Blender 5.3.1.
The generator uses the local Windows Impact font for Cyrillic stencils.
Use the local font only for geometry. No font file is redistributed.
The fetch script verifies every downloaded JPG against the SHA-256 manifest.
Running the full command regenerates the local project and render files.

```powershell
./fetch-textures.ps1
$blender = Join-Path $env:ProgramFiles 'Blender Foundation/Blender 5.3/blender.exe'
& $blender --background --factory-startup --python-exit-code 1 --python render.py -- draft atlas hall
& $blender --background --factory-startup --python-exit-code 1 --python render.py -- pack atlas hall aisle detail instrument
& $blender --background --factory-startup Silo_Hall.blend --python-exit-code 1 --python verify.py
```

The script selects OptiX, then CUDA when available. Otherwise Cycles uses the
CPU. The local project, renders and texture cache are outside version control.
The web map continues to use its existing geometry.

## Materials

These [Poly Haven CC0 materials](https://polyhaven.com/license) provide the
2K diffuse, OpenGL normal and roughness maps. Blender shaders layer additional
paint, corrosion, rain streaks, wear and surface variations over the maps.

- [Concrete Wall 003](https://polyhaven.com/a/concrete_wall_003)
- [Dirty Concrete](https://polyhaven.com/a/dirty_concrete)
- [Worn Concrete Floor](https://polyhaven.com/a/worn_concrete_floor)
- [Metal Plate 02](https://polyhaven.com/a/metal_plate_02)
- [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02)
- [Rusty Painted Metal](https://polyhaven.com/a/rusty_painted_metal)
- [Weathered Planks](https://polyhaven.com/a/weathered_planks)

See the [map artwork and calibration credits](../../public/CREDITS.md) for
the underlying community map. The adapted map artwork remains under
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).
