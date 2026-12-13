"""Build, pack and render named views of the silo study from Blender's CLI."""
from pathlib import Path
exec(Path(__file__).with_name('build.py').read_text(encoding='utf-8'))

section(9)
slate = surface('Blueprint | slate', '151e25', .03, .83)
grid = surface('Blueprint | rule', '222e39', .05, .83)
box((0,0,-1.08),(180,180,.25),slate)
for k in range(-60,61,2):
    box((0,k,-.952),(125,.018,.003),grid)
    box((k,0,-.952),(.018,125,.003),grid)
area('Large softbox', (-10,-13,29),(0,0,0),'fff0d5',7900,16)
area('Cold edge', (3,17,17),(0,1,4),'b9defe',5150,12)
area('Bounce', (17,-14,13),(1,0,3),'d1edff',2300,14)
def sun(name,origin,target,color,energy,degrees):
    d = bpy.data.lights.new(name,'SUN')
    d.energy = energy
    d.angle = radians(degrees)
    d.color = rgb(color)[:3]
    o = link(bpy.data.objects.new(name,d))
    o.location = origin
    o.rotation_euler = (V(target)-V(origin)).to_track_quat('-Z','Y').to_euler()
sun('Afternoon sun',(-20,-13,31),(0,0,0),'ffe0bc',3.25,6)
section(7)
sun('Clerestory sunshine',(14,-26,15),(0,0,1),'fff0dc',8.6,1.48)
section(10)
def camera(name,pos,target,lens,ortho=0):
    data = bpy.data.cameras.new(name)
    o = link(bpy.data.objects.new(name,data))
    o.location = pos
    o.rotation_euler = (V(target)-V(pos)).to_track_quat('-Z','Y').to_euler()
    data.lens = lens
    data.clip_end = 400
    if ortho:
        data.type = 'ORTHO'
        data.ortho_scale = ortho
    return o
cameras = {
    'atlas':camera('01 | Cutaway',(48,-41,55),(0,0,3.5),50,49),
    'hall':camera('02 | Overlook',(17,-23,11.65),(-2.3,.4,4.75),25),
    'aisle':camera('03 | Process aisle',(.53,-19.4,1.64),(.12,2.2,4.43),23),
    'detail':camera('04 | Service access',(.82,-16.83,1.78),(-3.29,-12.13,1.93),37),
    'instrument':camera('05 | Inspection',(.49,-14.71,2.51),(-1.23,-11.914,2.073),58)
}
focus = cameras['instrument'].data.dof
focus.use_dof = True
focus.focus_distance = (cameras['instrument'].location-center).length
focus.aperture_fstop = 3.1
flush()
for obj in collections[areas[5]].objects:
    if obj.type=='MESH' and obj.data.materials[0] in glazing:
        obj.visible_shadow = False
        obj.visible_diffuse = False
print('Architecture ready',sum(len(x.data.polygons) for x in scene.objects if x.type=='MESH'),flush=True)


args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
draft = 'draft' in args

def configure(view, name):
    studio = name == 'atlas'
    view.name = cameras[name].name
    view.camera = cameras[name]
    for layer in view.view_layers[0].layer_collection.children:
        index = int(layer.name[:2])
        if index in (6,7,8,9):
            layer.exclude = (index==9) != studio
    view.world.node_tree.nodes.get('Background').inputs[1].default_value = .43 if studio else .44
    view.view_settings.exposure = .13 if studio else -.24
    view.render.resolution_x,view.render.resolution_y = (2304,1728) if studio else (2560,1440)
    view.render.resolution_percentage = 100
    view.render.filepath = '//renders/' + name + '.png'
    view.cycles.samples = 72 if studio else 112
    view.cycles.adaptive_threshold = .016
    view.use_fake_user = True

views = {}
for name in cameras:
    view = scene if name=='atlas' else scene.copy()
    if view != scene:
        view.world = scene.world.copy()
    configure(view,name)
    views[name] = view

if 'pack' in args:
    bpy.context.preferences.filepaths.save_version = 0
    if font.filepath != '<builtin>':
        bpy.data.fonts.remove(font)
    bpy.ops.file.pack_all()
    for scr in bpy.data.screens:
        for a in scr.areas:
            if a.type == 'VIEW_3D':
                a.spaces.active.region_3d.view_perspective = 'CAMERA'
                a.spaces.active.overlay.show_overlays = False
                a.spaces.active.shading.color_type = 'MATERIAL'
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'Silo_Hall.blend'), compress=True)

for name in args:
    if name not in views:
        continue
    view = views[name]
    if draft:
        view.cycles.samples = 8
        view.cycles.adaptive_threshold = .09
        view.render.resolution_percentage = 38
    view.render.filepath = str(RENDERS/(('draft-' if draft else '')+name+'.png'))
    print('Rendering',view.render.filepath,flush=True)
    bpy.ops.render.render(write_still=True,scene=view.name)
