"""Check a reopened, packed Blender file and the five completed render outputs."""
import bpy
from pathlib import Path
from struct import unpack

root = Path(bpy.data.filepath).parent
textures = [i for i in bpy.data.images if i.source == 'FILE']
assert len(textures) == 21 and all(i.packed_file for i in textures)
assert len(bpy.data.scenes) == 5
for view in bpy.data.scenes:
    assert view.camera and view.name == view.camera.name
    layers = view.view_layers[0].layer_collection.children
    for layer in layers:
        index = int(layer.name[:2])
        studio = view.name.startswith('01')
        assert layer.exclude == (index in (6, 7, 8) if studio else index == 9)
    assert view.render.filepath.startswith('//')
    path = Path(bpy.path.abspath(view.render.filepath))
    assert path.parent == root / 'renders'
    with path.open('rb') as f:
        assert f.read(8) == b'\x89PNG\r\n\x1a\n'
        f.seek(16)
        size = unpack('>II', f.read(8))
        assert size == (view.render.resolution_x, view.render.resolution_y)
    print('OK', view.name, path.name, size)
print('Verified five cameras, collection visibility, PNG sizes and 21 packed images.')
