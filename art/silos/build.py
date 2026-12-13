"""Central silo hall, an original architectural material study for Factory.

Use render.py in Blender 5.3 to assemble the views and render this scene.
All units are meters. The x/y positions use the field map's ground-plan axes.
"""
import bpy
import math
import random
import os
import sys
from pathlib import Path
from mathutils import Vector, Matrix
from math import sin, cos, pi, radians, atan2

ROOT = Path(__file__).resolve().parent
RENDERS = ROOT / 'renders'
RENDERS.mkdir(exist_ok=True)
TAU = 2 * pi
V = Vector
random.seed(710)
rng = random.uniform
pick = random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 7
scene.cycles.diffuse_bounces = 3
scene.cycles.glossy_bounces = 3
scene.cycles.volume_bounces = 1
scene.cycles.transparent_max_bounces = 8
scene.cycles.sample_clamp_indirect = 5
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.render.image_settings.compression = 20
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = bpy.data.worlds.new('Clerestory daylight')
sky = scene.world.node_tree.nodes.get('Background')
sky.inputs[0].default_value = (0.65, 0.78, 1, 1)
preferences = bpy.context.preferences.addons['cycles'].preferences
for backend in ('OPTIX', 'CUDA'):
    try:
        preferences.compute_device_type = backend
        preferences.refresh_devices()
        if any(d.type == backend for d in preferences.devices):
            for d in preferences.devices:
                d.use = d.type == backend
            scene.cycles.device = 'GPU'
            print('Rendering with', backend, flush=True)
            break
    except TypeError:
        continue

def rgb(hexcode):
    return tuple((int(hexcode[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)

def surface(name, color, metal=0, rough=.6, texture=None, size=4, blend=0, wear=0,
            stain=False, chipped=False, emit=0, wet=False):
    """Metric UV maps plus world-space paint chips, corrosion and vertical runoff."""
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgb(color)
    tree = mat.node_tree
    tree.nodes.clear()
    def node(kind, x, y):
        n = tree.nodes.new('ShaderNode' + kind)
        n.location = (x, y)
        return n
    def plug(dest, value):
        if isinstance(value, bpy.types.NodeSocket):
            tree.links.new(value, dest)
        else:
            dest.default_value = value
    def ramp(source, lo, hi, start, end, x, y):
        r = node('ValToRGB', x, y)
        a, b = r.color_ramp.elements
        a.position, b.position = lo, hi
        a.color, b.color = start, end
        plug(r.inputs[0], source)
        return r.outputs[0]
    def mix(a, b, factor, x, y, mode='MIX'):
        n = node('MixRGB', x, y)
        n.blend_type = mode
        plug(n.inputs[0], factor)
        plug(n.inputs[1], a)
        plug(n.inputs[2], b)
        return n.outputs[0]
    def noise(coord, scale, detail, x, y):
        n = node('TexNoise', x, y)
        plug(n.inputs[0], coord)
        plug(n.inputs['Scale'], scale)
        plug(n.inputs['Detail'], detail)
        plug(n.inputs['Roughness'], .68)
        return n.outputs[0]
    def times(coord, dims, x, y):
        v = node('VectorMath', x, y)
        v.operation = 'MULTIPLY'
        plug(v.inputs[0], coord)
        plug(v.inputs[1], dims)
        return v.outputs[0]
    shader = node('BsdfPrincipled', 1020, 360)
    output = node('OutputMaterial', 1640, 400)
    albedo = rgb(color)
    plug(shader.inputs['Metallic'], metal)
    plug(shader.inputs['Roughness'], rough)
    if emit:
        plug(shader.inputs['Emission Color'], albedo)
        plug(shader.inputs['Emission Strength'], emit)
    coords = node('TexCoord', -1850, 500)
    world = coords.outputs['Object']
    if texture:
        uv = times(coords.outputs['UV'], (1 / size,) * 3, -1580, 800)
        def image(tag, y):
            tex = node('TexImage', -1280, y)
            path = ROOT / 'textures' / f'{texture}_{tag}_2k.jpg'
            tex.image = bpy.data.images.load(str(path), check_existing=True)
            if tag != 'diff':
                tex.image.colorspace_settings.name = 'Non-Color'
            plug(tex.inputs[0], uv)
            return tex.outputs[0]
        diffuse = image('diff', 1080)
        if blend:
            albedo = mix(albedo, diffuse, blend, -880, 1030)
        else:
            albedo = mix(albedo, diffuse, 1, -880, 1030, 'MULTIPLY')
        normal = node('NormalMap', -870, 380)
        plug(normal.inputs['Color'], image('nor_gl', 390))
        plug(normal.inputs['Strength'], .51 if metal else .74)
        plug(shader.inputs['Normal'], normal.outputs[0])
        roughness = mix((rough, rough, rough, 1), image('rough', 740), .47, -890, 740)
        if wet:
            pool = noise(times(world, (1.1, 2.4, 1), -1170, -550), .35, 6, -920, -550)
            mask = ramp(pool, .566, .591, rgb('000000'), rgb('ffffff'), -620, -600)
            roughness = mix(roughness, (.12, .12, .12, 1), mask, 400, 680)
            albedo = mix(albedo, rgb('62666b'), mask, -260, 1020, 'MULTIPLY')
        plug(shader.inputs['Roughness'], roughness)
    if wear or chipped:
        fine = noise(world, 8.5, 7, -1200, 0)
        broad = noise(world, .72, 6, -1200, -280)
        mottle = mix(broad, fine, .49, -900, -150)
        variation = ramp(mottle, .35, .65, rgb('62605b'), rgb('ffffff'), -590, -180)
        albedo = mix(albedo, variation, .84, 0, 1040, 'MULTIPLY')
        if wear:
            rust = ramp(mottle, .619 - wear, .639 - wear, rgb('000000'), rgb('ffffff'), -600, 95)
            flecks = ramp(fine, .37, .65, rgb('271e1b'), rgb('723b23'), -550, 410)
            albedo = mix(albedo, flecks, rust, 240, 1060)
            bump = node('Bump', 530, -300)
            bump.invert = True
            plug(bump.inputs['Height'], rust)
            plug(bump.inputs['Distance'], .009)
            plug(bump.inputs['Strength'], .5)
            if texture:
                plug(bump.inputs['Normal'], normal.outputs[0])
            plug(shader.inputs['Normal'], bump.outputs[0])
        if stain:
            drip = noise(times(world, (4.8, 4.8, .24), -1170, -670), 1.3, 6, -900, -660)
            dirt = ramp(drip, .48, .65, rgb('ffffff'), rgb('3f2f24'), -520, -680)
            albedo = mix(albedo, dirt, .73, 500, 1060, 'MULTIPLY')
        if chipped:
            transparency = ramp(mottle, .402, .435, rgb('000000'), rgb('ffffff'), 40, -270)
            bsdf = node('MixShader', 1380, 400)
            plug(bsdf.inputs[0], transparency)
            plug(bsdf.inputs[1], node('BsdfTransparent', 1010, -350).outputs[0])
            plug(bsdf.inputs[2], shader.outputs[0])
            plug(output.inputs[0], bsdf.outputs[0])
    if wear:
        scale = noise(world, 128, 2, -500, -1010)
        micro = ramp(scale, .28, .64, rgb('626056'), rgb('ffffff'), -160, -1060)
        albedo = mix(albedo, micro, .50, 740, 1090, 'MULTIPLY')
        micro_bump = node('Bump', 820, -410)
        plug(micro_bump.inputs['Normal'], bump.outputs[0])
        plug(micro_bump.inputs['Height'], scale)
        plug(micro_bump.inputs['Strength'], .39)
        plug(micro_bump.inputs['Distance'], .0033)
        plug(shader.inputs['Normal'], micro_bump.outputs[0])
    plug(shader.inputs['Base Color'], albedo)
    if not chipped:
        plug(output.inputs[0], shader.outputs[0])
    return mat

def paint(title, col, rust=.016, streak=False, size=3.8):
    return surface(title, col, .42, .48, 'rusty_metal_02', size, .15, rust, streak)

chalk = paint('Chalk | tank enamel', 'c5c4ab', .041, True, 5.7)
sea = paint('Oxide | tank enamel', '497978', .029, True, 5.4)
mist = paint('Mist | tank enamel', '98a39e', .047, True, 4.7)
green = paint('Patina | tank base', '355658', .033, True)
rust = surface('Flaked vermilion | pipework', 'fbefe0', .53, .46, 'rusty_painted_metal', 3.1, 0, .055)
orange = paint('Primer | sunburst', 'c45225', .04)
amber = paint('Safety | ochre', 'e49b23', .049)
steel = paint('Parkerized | steel', '3d494c', .023)
blue = paint('Prussian | enamel', '365261', .032)
iron = surface('Raw | hot rolled steel', 'c1beb6', .67, .52, 'metal_plate_02', 3.2)
rubber = surface('Rubber | vulcanized', '171919', .08, .68)
zinc = surface('Fasteners | gunmetal', '969995', .79, .39, 'rusty_metal_02', 1, .22)
dark = surface('Shadow | void', '11171a', .27, .69)
floor = surface('Troweled concrete | damp', '979b96', .02, .6, 'dirty_concrete', 13.8, wet=True)
concrete = surface('Cement | foundations', 'a4a59b', 0, .8, 'concrete_wall_003', 4.6)
plaster = surface('Plaster | stained', 'cbc8c2', 0, .9, 'concrete_wall_003', 6.7)
cinder = surface('Plaster | cold', '687977', 0, .69, 'dirty_concrete', 4.2)
wood = surface('Pallet | pine', 'e7c198', .01, .8, 'weathered_planks', 3)
lane = surface('Safety paint | traffic', 'dfa530', .1, .54, 'worn_concrete_floor', 2.65, .32, chipped=True)
white = surface('Print | ivory', 'f0e5c9', .05, .69, chipped=True)
black = surface('Print | ink', '151e20', .02, .81, chipped=True)
yellow = surface('Print | yellow', 'ffba29', .02, .73, chipped=True)
glass = surface('Sight glass', '165155', .46, .19)
bulb = surface('Sodium vapor | lamp', 'ffa03e', emit=18)

# Each material within an assembly is batched, retaining metric UVs.
collections = {}
batches = {}
unit = '01 | Silos'
areas = ('01 | Silos', '02 | Gantries', '03 | Pipe runs', '04 | Floor', '05 | Service',
         '06 | Hall', '07 | Lights', '08 | Atmosphere', '09 | Presentation', '10 | Cameras')
for label in areas:
    collections[label] = bpy.data.collections.new(label)
    scene.collection.children.link(collections[label])

def section(index):
    global unit
    unit = areas[index - 1]

def link(obj):
    collections[unit].objects.link(obj)
    return obj

class Batch:
    def __init__(self):
        self.verts, self.faces, self.uvs, self.smooth = [], [], [], []

    def add(self, verts):
        i = len(self.verts)
        self.verts.extend(verts)
        return i

    def face(self, indices, tex=None, smooth=False):
        if smooth:
            self.smooth.append(len(self.faces))
        self.faces.append(indices)
        if tex is None:
            a, b, c = (self.verts[j] for j in indices[:3])
            n = (b - a).cross(c - a)
            axis = max(range(3), key=lambda i: abs(n[i]))
            ax, ay = ((1,2), (0,2), (0,1))[axis]
            tex = [(self.verts[j][ax], self.verts[j][ay]) for j in indices]
        self.uvs.extend(tex)

def batch(mat, bevel=0):
    key = (unit, mat, bevel)
    if key not in batches:
        batches[key] = Batch()
    return batches[key]

def flush():
    for (collection, mat, bevel), b in batches.items():
        mesh = bpy.data.meshes.new(mat.name)
        mesh.from_pydata(b.verts, [], b.faces)
        mesh.materials.append(mat)
        uv = mesh.uv_layers.new(name='Metric')
        uv.uv.foreach_set('vector', [f for pair in b.uvs for f in pair])
        for i in b.smooth:
            mesh.polygons[i].use_smooth = True
        mesh.update()
        obj = bpy.data.objects.new(mat.name, mesh)
        collections[collection].objects.link(obj)
        if bevel:
            mod = obj.modifiers.new('Worn edges', 'BEVEL')
            mod.width = bevel
            mod.segments = 2
            mod.limit_method = 'ANGLE'
            mod.angle_limit = .62
            mod.harden_normals = True
            mod.use_clamp_overlap = False
    batches.clear()

CORNERS = ((-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1))
FACES = ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
def box(p, dims, mat, bevel=0, angle=0, matrix=None):
    p = V(p)
    x,y,z = (a/2 for a in dims)
    rotation = matrix if matrix is not None else Matrix.Rotation(angle, 3, 'Z')
    b = batch(mat, bevel)
    i = b.add([p + rotation @ V((a*x, c*y, d*z)) for a,c,d in CORNERS])
    for face in FACES:
        b.face(tuple(i+j for j in face))

def beam(a, b, w, h, mat, bevel=0):
    a,b = V(a),V(b)
    v = b-a
    box((a+b)/2, (w,h,v.length), mat, bevel, matrix=v.to_track_quat('Z','Y').to_matrix())

UP = V((0,0,1))
def rod(a, b, radius, mat, n=12, top=None, smooth=True):
    a,b = V(a),V(b)
    vec = b-a
    height = vec.length
    if height < 1e-5:
        return
    d = vec.normalized()
    u = (V((1,0,0)) if abs(d.z) > .99999 else UP.cross(d).normalized())
    v = d.cross(u)
    top = radius if top is None else top
    circle = [u * cos(TAU*j/n) + v * sin(TAU*j/n) for j in range(n)]
    mesh = batch(mat)
    i = mesh.add([a + q * radius for q in circle] + [b + q * top for q in circle])
    mesh.face(tuple(reversed(range(i,i+n))))
    mesh.face(tuple(range(i+n, i+2*n)))
    tex_x = a.x*.44 + a.y*.21
    tex_y = a.z + a.y*.38
    for j in range(n):
        s = i+j
        t = i+(j+1)%n
        l = tex_x + j*TAU*radius/n
        r = l + TAU*radius/n
        mesh.face((s,t,t+n,s+n), ((l,tex_y),(r,tex_y),(r,tex_y+height),(l,tex_y+height)), smooth and n>8)

def cyl(x,y,z,r,h,mat,n=48,top=None):
    rod((x,y,z),(x,y,z+h),r,mat,n,top)

def tube(path, radius, mat, sides=10, loop=False):
    path = [V(p) for p in path]
    rings = []
    normal = None
    for i,p in enumerate(path):
        prev = path[i-1] if i or loop else p
        following = path[(i+1)%len(path)] if i+1<len(path) or loop else p
        tangent = (following - prev).normalized()
        if normal is None:
            normal = UP if abs(tangent.z) < .92 else V((1,0,0))
        cross = tangent.cross(normal).normalized()
        normal = cross.cross(tangent).normalized()
        rings.extend([p+radius*(normal*cos(TAU*j/sides) + cross*sin(TAU*j/sides)) for j in range(sides)])
    mesh = batch(mat)
    base = mesh.add(rings)
    for i in range(len(path) if loop else len(path)-1):
        a, b = base+i*sides, base+((i+1)%len(path))*sides
        for j in range(sides):
            k = (j+1)%sides
            mesh.face((a+j,a+k,b+k,b+j),smooth=True)

def pipe(path,r,mat,bend=None):
    path = [V(p) for p in path]
    pts = [path[0]]
    for a,b,c in zip(path, path[1:], path[2:]):
        distance = min(bend or r*1.65,(a-b).length*.46,(b-c).length*.46)
        u = b+(a-b).normalized()*distance
        v = b+(c-b).normalized()*distance
        for j in range(10):
            t = j/9
            pts.append(u*(1-t)**2+b*2*t*(1-t)+v*t*t)
    pts.append(path[-1])
    tube(pts,r,mat,20 if r>.11 else 10)

def ring(center, radius, thickness, mat, normal=(0,0,1), n=48):
    m = V(normal).to_track_quat('Z','Y').to_matrix()
    tube([V(center)+m@V((radius*cos(j*TAU/n),radius*sin(j*TAU/n),0)) for j in range(n)], thickness, mat, 8, True)

def cable(a,b,sag,r=.023,mat=rubber):
    a,b = V(a),V(b)
    tube([a.lerp(b,j/20)-UP*sag*sin(j*pi/20) for j in range(21)],r,mat,7)

def flange(p, normal, r, bolts=8):
    p, d = V(p), V(normal).normalized()
    u = d.cross(UP).normalized() if abs(d.z)<.9 else V((1,0,0))
    v = d.cross(u)
    rod(p-d*.081,p+d*.081,r*1.17,steel,28)
    for sign in (-1,1):
        rod(p+d*sign*.009,p+d*sign*.065,r*1.4,iron,32)
    for j in range(bolts):
        q = p + (u*cos(j*TAU/bolts)+v*sin(j*TAU/bolts))*r*1.23
        rod(q-d*.085,q+d*.085,r*.103,zinc,6)

def valve(p,normal,r):
    p, d = V(p), V(normal).normalized()
    u = d.cross(UP).normalized() if abs(d.z)<.9 else V((1,0,0))
    v = d.cross(u)
    rod(p-d*r*1.8,p,r*.145,zinc)
    rod(p-d*r*.25,p+d*r*.24,r*.21,orange)
    ring(p,r,r*.079,orange,d)
    for i in range(5):
        rod(p,p+(u*cos(i*TAU/5)+v*sin(i*TAU/5))*r,r*.061,orange)
    rod(p+d*r*.24,p+d*r*.29,r*.13,zinc,6)

# Use the installed typeface to form raised paint masks, then retain meshes only.
typeface_path = Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'/'impact.ttf'
font = bpy.data.fonts.load(str(typeface_path)) if typeface_path.is_file() else bpy.data.fonts[0]
glyphs = {}
def outline(text):
    if text in glyphs:
        return glyphs[text]
    curve = bpy.data.curves.new('Temporary stencil','FONT')
    curve.body = text
    curve.font = font
    curve.align_x = 'CENTER'
    curve.align_y = 'CENTER'
    curve.space_character = 1.1
    curve.resolution_u = 5
    obj = link(bpy.data.objects.new('Layout',curve))
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    verts = [v.co.copy() for v in mesh.vertices]
    faces = [tuple(t.vertices) for t in mesh.loop_triangles]
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj,do_unlink=True)
    bpy.data.curves.remove(curve)
    glyphs[text] = verts, faces
    return verts,faces

def lettering(text,p,height,mat,theta=-pi/2,rad=0,flat=False):
    verts,faces = outline(text)
    p = V(p)
    tangent = V((-sin(theta),cos(theta),0))
    norm = V((cos(theta),sin(theta),0))
    scale = height/(max(v.y for v in verts)-min(v.y for v in verts))
    mid = (max(v.y for v in verts)+min(v.y for v in verts))/2
    mesh = batch(mat)
    def point(v):
        x, y = v.x*scale, (v.y-mid)*scale
        if flat:
            return p + tangent*x - norm*y
        if not rad:
            return p + tangent*x + UP*y
        angle = theta + x/rad
        return p + V((cos(angle)*rad,sin(angle)*rad,y))
    if not rad:
        first = mesh.add([point(v) for v in verts])
        for f in faces:
            mesh.face(tuple(first+i for i in f))
        return
    def triangle(a,b,c):
        if (max(a.x,b.x,c.x)-min(a.x,b.x,c.x))*scale < .19:
            idx = mesh.add([point(a),point(b),point(c)])
            mesh.face((idx,idx+1,idx+2))
        else:
            ab,bc,ca = (a+b)/2,(b+c)/2,(a+c)/2
            triangle(a,ab,ca)
            triangle(ab,b,bc)
            triangle(ca,bc,c)
            triangle(ab,bc,ca)
    for f in faces:
        triangle(*(verts[i] for i in f))

def area(name,p,target,color,power,size,sy=None):
    data = bpy.data.lights.new(name,'AREA')
    data.color = rgb(color)[:3]
    data.energy = power
    data.shape = 'RECTANGLE'
    data.size = size
    data.size_y = sy or size
    o = link(bpy.data.objects.new(name,data))
    o.location = p
    o.rotation_euler = (V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
    return o

def lamp(p,power=210):
    x,y,z = p
    cyl(x,y,z+.03,.32,.17,steel,28,.13)
    cyl(x,y,z,.253,.035,bulb,28)
    cyl(x,y,z+.2,.11,.15,iron,20)
    area('Task lamp', (x,y,z-.06),(x,y,z-3),'ffbb81',power*.85,.46)

def silo(x,y,r,h,index):
    section(1)
    tall = x < 0
    shell = chalk if tall else sea
    color = green if tall else mist
    mark = black if tall else white
    a = -.96 if tall else -1.28
    n = 128
    def rad(theta,dist,z):
        return V((x+dist*cos(theta),y+dist*sin(theta),z))
    cyl(x,y,0,r+.37,.38,concrete,n)
    cyl(x,y,.38,r+.19,.14,iron,n)
    cyl(x,y,.52,r+.07,.22,green,n)
    cyl(x,y,.74,r,1.93,color,n)
    cyl(x,y,2.67,r,h-2.67,shell,n)
    cyl(x,y,2.61,r+.017,.115,amber,n)
    cyl(x,y,h-.76,r+.015,.34,orange if tall else amber,n)
    for z in (.79,2.55,h-3.8,h-.91,h-.16):
        ring((x,y,z),r+.015,.043,steel if z<2.6 or z>h-.3 else shell,n=112)
    for j in range(16):
        t = j*TAU/16
        q = rad(t,r+.13,.65)
        box(q,(.27,.16,.27),iron,.016,t)
        q = rad(t,r+.18,.73)
        rod(q,q+UP*.11,.056,zinc,6)
        q = rad(t,r+.005,1.63)
        box(q,(.038,.068,1.64),color,0,t)
        if abs((t-a+pi)%TAU-pi)>.47:
            q = rad(t,r+.003,(h+2.7)/2)
            box(q,(.022,.046,h-2.7),shell,0,t)
        for z in (.93,2.41,h-.28):
            q = rad(t,r+.022,z)
            rod(q,q+V((cos(t),sin(t),0))*.042,.037,zinc,6)
    # A shallow cone roof, radial seams and removable inspection covers.
    cyl(x,y,h,r+.075,.13,steel,n)
    cyl(x,y,h+.13,r+.035,.32,iron,n,r*.41)
    for j in range(16):
        t = j*TAU/16
        rod(rad(t,r,h+.15), rad(t,r*.4,h+.47),.02,zinc,7)
    cyl(x,y,h+.45,r*.42,.16,green,n)
    cyl(x,y,h+.61,r*.407,.055,steel,n)
    cyl(x,y,h+.66,.51,.34,iron,48)
    flange((x,y,h+.96),UP,.51,12)
    cyl(x,y,h+1.05,.23,.46,rust,36)
    u,v,_ = rad(a+.92,r*.65,0)
    cyl(u,v,h+.22,.45,.34,steel)
    cyl(u,v,h+.56,.48,.05,amber)
    ring((u,v,h+.64),.37,.027,iron)
    box((u,v,h+.69),(.39,.057,.07),iron,.009)
    for i in range(36):
        t = TAU*i/36
        p = rad(t,r*.39,h+.658)
        rod(p,p+UP*.049,.026,zinc,6)
    # Enamel typography on curved steel. A second number faces the service aisle.
    lettering(f'{index:02d}',(x,y,h-2.61),1.64,mark,a,r+.019)
    lettering('СИЛОС   /   ЦЕХ  04',(x,y,h-1.39),.21,mark,a,r+.02)
    lettering(f'{index:02d}',(x,y,h-2.56),1.28,mark,0 if tall else pi,r+.02)
    lettering('ОПАСНО',(x,y,2.11),.18,white if tall else black,a-.26,r+.03)
    # Bolted side hatch and safety board.
    t = a+.11
    normal = V((cos(t),sin(t),0))
    side = V((-sin(t),cos(t),0))
    p = rad(t,r,1.52)
    rod(p-normal*.09,p+normal*.27,.51,steel,48)
    flange(p+normal*.25,normal,.48,16)
    rod(p+normal*.27,p+normal*.36,.53,green,48)
    rod(p+normal*.36,p+normal*.375,.36,iron,48)
    ring(p+normal*.378,.353,.012,zinc,normal)
    ring(p+normal*.361,.518,.013,steel,normal)
    for j in range(16):
        q = p+normal*.368 + (side*cos(j*TAU/16)+UP*sin(j*TAU/16))*.423
        rod(q-normal*.013,q+normal*.019,.026,iron,12)
        rod(q+normal*.019,q+normal*.036,.018,zinc,6)
    lettering('ЛЮК  '+str(index),p+normal*.384+UP*.061,.071,white,t)
    lettering('М  /  320',p+normal*.385-UP*.06,.037,white,t)
    for s in [-1,1]:
        q = p+normal*.375+side*s*.28
        pipe([q-UP*.14,q-UP*.14+normal*.09,q+UP*.14+normal*.09,q+UP*.14],.019,zinc)
    t = a-.54
    box(rad(t,r+.044,1.49),(.046,.75,.54),steel,.012,t)
    box(rad(t,r+.078,1.49),(.027,.676,.47),amber,.009,t)
    lettering('ВНИМАНИЕ',rad(t,r+.096,1.6),.091,black,t)
    lettering('220 В',rad(t,r+.097,1.39),.162,black,t)
    # Discharge pipework at chest height, with handwheel and flange.
    t = a+.61
    outward = V((cos(t),sin(t),0))
    p = rad(t,r-.13,1.32)
    pipe([p,rad(t,r+1.02,1.32),rad(t,r+1.02,.03)],.188,rust)
    flange(rad(t,r+.33,1.32),outward,.189)
    flange(rad(t,r+1.02,.42),UP,.19)
    q = rad(t,r+.72,1.32)
    rod(q,q+UP*.32,.113,steel)
    valve(q+UP*.51,UP,.26)
    # External riser and collar brackets.
    t = a-.84
    R = r+.28
    pipe([rad(t,R,.05),rad(t,R,h+.65),rad(t,r*.61,h+.65),rad(t,r*.61,h+.23)],.113,rust,.25)
    for z in (1.04,2.72,h*.67,h-.78):
        q = rad(t,R,z)
        rod(q-UP*.057,q+UP*.057,.146,steel,18)
        box(rad(t,r+.135,z),(.31,.195,.09),steel,0,t)
    # Offset climbing ladder with fall protection starting above the access zone.
    t = -.13 if tall else .23
    d = V((cos(t),sin(t),0))
    lateral = V((-sin(t),cos(t),0))
    foot = rad(t,r+.34,.0)
    for sign in (-1,1):
        p = foot + lateral*sign*.32
        box(p+UP*(h*.5+.85),(.078,.057,h+.96),amber,.008,t)
        for j in range(6):
            q = p+UP*(.81+(h-1)*j/5)
            rod(q,q-d*.49,.034,steel,8)
    for j in range(int((h+.4)/.34)):
        p = foot+UP*(.51+j*.34)
        rod(p-lateral*.32,p+lateral*.32,.023,amber,8)
    for j in range(int((h-2)/1.12)+1):
        p = foot+d*.22+UP*(2.87+j*1.12)
        tube([p+d*.51*cos(k*pi/16)+lateral*.44*sin(k*pi/16) for k in range(-11,12)],.024,amber,6)
    for k in [-8,-4,0,4,8]:
        p = foot+d*(.22+.51*cos(k*pi/16))+lateral*.44*sin(k*pi/16)
        rod(p+UP*2.87,p+UP*(2.87+int((h-2)/1.12)*1.12),.018,amber,6)
    # A protective rim marks the footprint.
    for segment in range(8):
        b = batch(lane)
        for j in range(11):
            u = TAU*(segment/8+j/96)
            v = u+TAU/96
            k = b.add([rad(u,r+.52,.012),rad(u,r+.61,.012),rad(v,r+.61,.012),rad(v,r+.52,.012)])
            b.face((k,k+1,k+2,k+3))

for i, y in enumerate([-10.8,0,10.8]):
    silo(-5.12,y,3.48,9.5,1+i*2)
    silo(5.12,y,2.84,7.5,2+i*2)
    section(3)
    pipe([(-5.12,y,10.85),(-5.12,y,11.57),(5.12,y,11.57),(5.12,y,8.88)],.23,rust,.56)
    for x in (-3.84,-.4,3.72):
        flange((x,y,11.57),(1,0,0),.23)
    pipe([(-6.8,y-1.35,9.76),(-6.8,y-1.35,10.27),(4.22,y-1.35,10.27),(4.22,y-1.35,7.95)],.099,steel,.23)
    for x in (-2,2):
        box((x,y-.66,11.19),(.12,1.68,.125),iron,.009)
        box((x,y-1.35,10.74),(.12,.11,.83),steel)
        box((x,y,11.257),(.32,.34,.23),steel)
    # Small maintenance beacons.
    for x,h in ((-5.12,9.5),(5.12,7.5)):
        cyl(x-1.8,y+.61,h+.28,.125,.27,steel,18)
        cyl(x-1.8,y+.61,h+.55,.106,.18,bulb,18)
        cyl(x-1.8,y+.61,h+.73,.112,.04,steel,18)

section(4)
box((0,0,-.48),(25.8,34.6,.9),iron,.078)
box((0,0,-.16),(25.95,34.75,.26),concrete,.04)
box((0,0,-.05),(26,34.8,.10),floor,.021)
for x in (-10.63,-1.26,1.52,10.08):
    box((x,0,.007),(.105,34.4,.011),lane)
for y in (-15.4,-5.4,5.4,15.4):
    for s in [-1,1]:
        box((s*6.5,y,.007),(9.3,.107,.01),lane)
for y in range(-16,17,4):
    box((0,y,.007),(.095,1.84,.012),white)
for x in (-10,10):
    for y in range(-15,16,3):
        box((x,y,.007),(.54,2.95,.018),dark)
        for j in range(21):
            box((x,y-1.41+j*.14,.021),(.525,.088,.022),iron)
        for k in (-.284,.284):
            box((x+k,y,.019),(.036,2.98,.032),zinc)
for x in range(-12,13,4):
    box((x,0,.002),(.022,34.8,.003),dark)
for y in range(-15,17,5):
    box((0,y,.002),(26,.026,.003),dark)
for x in (-5,5):
    for j in range(18):
        box((x-3.4+j*.4,-16.78,.009),(.21,1,.013),lane,angle=-.51)
    lettering('ЗОНА  04',(x,-15.99,.019),.51,white,flat=True)

print('Six vessels ready', flush=True)

# Two transverse steel bridges connect the process lines. Keep the central route open.
section(2)
def post(x,y,height,base=0):
    box((x,y,base+.135),(.68,.66,.27),concrete,.023)
    box((x,y,base+.32),(.59,.6,.10),iron,.011)
    for s in (-1,1):
        box((x+s*.164,y,base+height/2),(.042,.34,height),steel,.007)
        for t in (-1,1):
            cyl(x+s*.237,y+t*.228,base+.37,.038,.088,zinc,6)
    box((x,y,base+height/2),(.3,.046,height),steel)
    box((x,y,base+height-.07),(.56,.45,.14),iron,.011)
    for dx in [-.19,.19]:
        for z in [.64,.85,1.06,1.27,1.48]:
            box((x+dx,y,base+z),(.015,.345,.109),amber)

def rail(a,b,z):
    a,b = V((*a,z)), V((*b,z))
    count = max(1,math.ceil((a-b).length/1.65))
    for i in range(count+1):
        p = a.lerp(b,i/count)
        rod(p,p+UP*1.08,.038,amber)
        rod(p,p+UP*.145,.069,iron)
    for dz in (.52,1.08):
        rod(a+UP*dz,b+UP*dz,.034 if dz<1 else .045,amber)
    beam(a+UP*.082,b+UP*.082,.148,.055,orange)

def stairs(x,y,z,dy,w,steps):
    depth = abs(dy)/steps
    rise = z/steps
    for i in range(steps):
        yc = y+dy*(i+.5)/steps
        zc = rise*(i+1)
        box((x,yc,zc-.044),(w,depth+.022,.088),iron,.01)
        box((x,yc-math.copysign(depth/2,dy),zc-.022),(w,.052,.06),amber,.004)
    for sign in (-1,1):
        px = x+sign*(w*.5+.025)
        a,b = V((px,y,0)),V((px,y+dy,z))
        beam(a,b,.24,.11,steel)
        for j in range(6):
            p = a.lerp(b,j/5)
            rod(p,p+UP*1.14,.035,amber)
        for dz in [.61,1.14]:
            rod(a+UP*dz,b+UP*dz,.04,amber)

for y,z in [(-5.38,5.17),(5.4,5.17)]:
    for x in (-11.49,-1.72,1.89,11.52):
        post(x,y,z-.29)
        for dx in (-1,1):
            beam((x,y,z-1.47),(x+dx*1.12,y,z-.28),.13,.12,steel)
    for s in [-1,1]:
        v = y+s*.86
        box((0,v,z-.265),(23.9,.155,.43),steel,.012)
        for h in [-.08,-.472]:
            box((0,v,z+h),(23.96,.218,.064),iron,.008)
        rail((-10.43 if s>0 and y>0 else -11.92,v),(10.47 if s<0 else 11.92,v),z)
        for i in range(-11,12,2):
            box((i,v+s*.086,z-.26),(.19,.025,.38),steel)
            for dz in [-.37,-.16]:
                rod((i,v,dz+z),(i,v+s*.12,dz+z),.039,zinc,6)
        cable((-8.8,v,z-.43),(-1.9,v,z-.43),.67)
        cable((-8.8,v+.03,z-.44),(-1.9,v+.03,z-.44),.85,.018)
        cable((1.9,v,z-.41),(9,v,z-.43),.54)
    for x in range(-11,12,2):
        box((x,y,z-.245),(.19,1.84,.31),iron,.009)
    for i in range(24):
        box((i-11.5,y,z-.043),(.992,1.74,.086),iron,.012)
    for x in [-8,0,8]:
        lamp((x,y,z-.82),230)
    lettering('ПЕРЕХОД    04',(0,y-.955,z-.27),.236,white)
stairs(11.22,-13.82,5.17,7.56,1.33,25)
stairs(11.22,-3.65,5.17,8.14,1.33,25)
for x in [-11.87,-10.49]:
    rail((x,-5.38),(x,5.4),5.17)
    box((x,.01,4.94),(.18,10.8,.42),steel,.009)
box((-11.18,.01,5.11),(1.44,10.79,.12),iron,.01)
stairs(-11.18,13.96,5.17,-7.66,1.34,25)

section(3)
for s in (-1,1):
    x = s*9.39
    z = 6.75 if s<0 else 4.08
    for y in (-14.38,-8.56,-2.72,2.72,8.56,14.38):
        post(x,y,z-.6)
        box((x,y,z-.54),(1.9,.29,.19),steel,.013)
        for sign in (-1,1):
            beam((x,y,z-1.25),(x+sign*.71,y,z-.62),.095,.12,iron)
    for i,(dx,r,material) in enumerate([(-.42,.285,rust),(.24,.245,green),(.69,.111,zinc)]):
        px = x+dx
        h = z-.44+r
        end = 15.24+i*.43
        pipe([(px,-end,.08),(px,-end,h),(px,end,h),(px,end,.1)],r,material,.49)
        flange((px,-end,.55),UP,r)
        for k in (-11.8,-6.82,.51,6.75,12.25):
            flange((px,k,h),(0,1,0),r,6)
    for y in (-14.38,-8.56,-2.72,2.72,8.56):
        cable((x,y,z-.64),(x,y+5.7,z-.64),rng(.33,.7),.031)
    for y in [-10.8,0,10.8]:
        pipe([(s*7,y,5.67),(x-.42,y,5.67),(x-.42,y,z-.22)],.142,steel,.4)
    for y in (-10.8,0,10.8):
        t = 1 if s>0 else -1
        px = s*8.82
        pipe([(s*7.2,y-1.04,1.55),(px,y-1.04,1.55),(px,y+1.04,1.55),(s*7.2,y+1.04,1.55)],.157,rust)
        valve((px+t*.38,y,1.55),(t,0,0),.305)
        for dy in (-.55,.55):
            flange((px,y+dy,1.55),(0,1,0),.16)

section(5)
def barrel(x,y,z,material):
    cyl(x,y,z,.298,.892,material,36)
    for dz in (.02,.28,.63,.89):
        ring((x,y,z+dz),.296,.018,steel, n=32)
    cyl(x+.15,y+.12,z+.89,.042,.025,zinc,16)
    cyl(x,y,z+.45,.299,.108,white if material!=chalk else amber,36)
    lettering('ГСМ',(x,y,z+.494),.067,black,-1,.303)

def pallet(x,y,z,angle=0):
    def wooden(u,v,h,dims):
        box((x+cos(angle)*u-sin(angle)*v,y+sin(angle)*u+cos(angle)*v,z+h),dims,wood,.005,angle)
    for u in (-.534,0,.534):
        wooden(u,0,.018,(.114,1.04,.034))
        for v in (-.443,0,.443):
            wooden(u,v,.08,(.114,.13,.106))
        wooden(u,0,.143,(.123,1.04,.039))
    for j in range(7):
        wooden(0,-.46+j*.154,.179,(1.2,.133,.033))

def crate(x,y,z,angle=0):
    box((x,y,z+.489),(1.16,.95,.97),wood,.012,angle)
    for off in (-.39,.39):
        box((x+off*cos(angle),y+off*sin(angle),z+.49),(.06,.977,1),iron,.009,angle)

for x,y in [(-10.8,-11.7),(3.9,-5.69),(-4,5.43),(8.67,14),(8.51,-7.46),(-2.6,-15.42),(-9.45,6.93)]:
    pallet(x,y,.022,.08)
    if x<0:
        crate(x,y,.227,.08)
        if y > -14:
            pallet(x+.13,y+1.12,.025,-.1)
            pallet(x+.11,y+1.14,.22,-.07)
    else:
        barrel(x-.28,y,.23,rust)
        barrel(x+.31,y+.15,.23,blue)
for x,y in [(-2.66,-14.38),(-2.07,-14.58),(-10.48,-12.45),(-11.21,-12.56),(9.73,14.51),(-1.78,8.15),(7.48,-6.84)]:
    barrel(x,y,.024,pick([blue,green,orange,steel]))
for x,y in [(-1.9,-6.59),(1.62,4.45),(8.13,-13.5),(-8.91,1.9),(-5.32,-16.65)]:
    for j in range(4):
        ring((x+j*.012,y,.044+j*.054),.44+j*.01,.038,rubber,n=40)
    cable((x+.44,y,.041),(x+.99,y+.87,.031),0,.034)
for x,y in [(-1.68,-5.28),(1.86,-5.31),(-1.75,5.41),(1.86,5.41),(-9.54,-14.35)]:
    box((x,y-.27,1.54),(.78,.36,1.1),blue,.035)
    box((x,y-.462,1.54),(.719,.036,1.025),green,.012)
    box((x,y-.49,1.84),(.51,.035,.146),iron,.007)
    for j in range(4):
        p = x-.173+j*.116
        rod((p,y-.51,1.84),(p,y-.54,1.84),.032,bulb if j==1 else rubber,12)
        pipe([(p,y-.27,1.08),(p,y-.27,.58),(p+.39,y,.04)],.024,rubber)
    lettering('ЩР 04',(x,y-.5,1.43),.125,white)
    for j in range(4):
        box((x,y-.486,1.13+j*.04),(.4,.018,.015),iron)
for j in range(580):
    x,y = rng(-12.55,12.55),rng(-16.7,16.7)
    if abs(x)<1.3 and j%13:
        continue
    s = rng(.013,.12)
    box((x,y,.02),(s,s*rng(.45,1.65),s*rng(.1,.58)),pick([concrete,steel,wood,iron]),angle=rng(-pi,pi))
for j in range(45):
    x,y = rng(-11,11),rng(-15,15)
    box((x,y,.018),(rng(.08,.32),rng(.11,.39),.003),pick([wood,plaster,concrete]),angle=rng(-pi,pi))

# Removable hall shell for the eye-level shots. The daylight openings are real.
section(6)
glazing = []
for i,strength in enumerate([.79,1.08,1.32,1.7]):
    material = surface('Skylight glass %d'%i, 'd7eaff', .16, .34, 'concrete_wall_003', 4, .17, emit=strength)
    glazing.append(material)
box((0,0,-.145),(41,53,.265),floor)
for side in (-1,1):
    x,y = side*19.45, side*25.6
    for z,h,mat in [(1.65,3.3,cinder),(5.16,3.72,plaster),(15.03,3.87,plaster)]:
        box((x,0,z),(.46,51.5,h),mat)
        box((0,y,z),(39,.41,h),mat)
    box((x,0,3.4),(.5,51.5,.16),green)
    box((0,y,3.4),(39,.5,.16),green)
    for z in (6.91,13.14):
        box((x,0,z),(.73,51.5,.29),concrete,.02)
        box((0,y,z),(39,.72,.29),concrete,.02)
    # Steel-framed clerestories, patched and partly broken.
    for j in range(9):
        py = j*6.4-25.6
        box((x-side*.36,py,8.45),(.68,.79,16.9),concrete,.038)
        box((x-side*.77,py,8.4),(.32,.29,16.8),steel)
        box((x-side*.36,py,1.28),(.728,.838,2.56),green)
        if j==8: continue
        for i in range(1,8):
            box((x,py+i*.8,10.1),(.17,.068,6.1),steel)
        for i in range(1,6):
            box((x,py+3.2,7+i*1.02),(.17,6.4,.067),steel)
        for i in range(8):
            for k in range(6):
                if random.random()<.085: continue
                g = pick(glazing) if random.random()>.078 else pick([iron,green,concrete])
                box((x+side*.086,py+.4+i*.8,7.51+1.02*k),(.022,.796,1.015),g)
    for j in range(7):
        px = j*6.4-19.2
        box((px,y-side*.27,8.5),(.65,.72,17),concrete,.032)
        if j==6: continue
        for i in range(1,8):
            box((px+i*.8,y,10.1),(.064,.19,6.2),steel)
        for i in range(1,6):
            box((px+3.2,y,7+i*1.02),(6.4,.22,.065),steel)
        for i in range(8):
            for k in range(6):
                if random.random()<.06: continue
                g = pick(glazing) if random.random()>.095 else pick([iron,cinder,concrete])
                box((px+.4+i*.8,y+side*.11,7.51+1.02*k),(.796,.02,1.013),g)
    for k in range(4):
        rod((x-side*.94,-25,5.69+.26*k),(x-side*.94,25,5.69+.26*k),.11,rust if k%3 else green)
    for py in [-20,-10,0,10,20]:
        box((x-side*1.35,py,2.59),(.07,5.55,4.99),blue)
        for j in range(26):
            box((x-side*1.4,py-2.72+j*.21,2.61),(.093,.065,4.87),steel)
        lettering('0'+str(int(py/10+4)),(x-side*1.46,py,3.23),1.26,white,pi if side>0 else 0)
        for dy in (-3.01,3.01):
            box((x-side*1.38,py+dy,2.79),(.46,.38,5.58),steel)
            for z in [.26,.66,1.06,1.46]:
                box((x-side*1.38,py+dy,z),(.48,.41,.22),amber)
        box((x-side*1.38,py,5.19),(.62,6.4,.47),iron,.022)
        lamp((x-side*1.89,py,4.84),350)
    # Rolling shutter, lintel and bay number.
    for px in (-12.8,0,12.8):
        box((px,y-side*.69,2.87),(6.21,.37,5.74),steel,.03)
        for i in range(28):
            box((px,y-side*.96,.121+i*.196),(5.69,.23,.176),blue,.012)
        for dx in [-3.02,3.02]:
            box((px+dx,y-side*.89,2.87),(.35,.51,5.74),iron)
            for j in range(5):
                box((px+dx,y-side*1.16,.34+j*.43),(.33,.044,.215),amber)
        box((px,y-side*.91,5.92),(6.5,.67,.46),iron,.02)
        lamp((px,y-side*1.39,5.62),440)
        lettering('04',(px,y-side*1.122,3.36),2.22,white,-pi/2 if side>0 else pi/2)
    for px in [-6.5,6.5]:
        for k in range(3):
            box((px+k*1.29-1.2,y-side*.5,3.86),(1.26,.58,1.36),glass)
    for z in [5.67,6.06,6.47]:
        rod((-18,y-side*1.72,z),(18,y-side*1.72,z),.134,steel if z<6 else rust,18)
    for j in range(33):
        if j%11 in (2,3,4,6,10):
            continue
        xx = side*(14.1+j%2*1.88+rng(-.11,.11))
        yy = -21.2+(j//2)*2.63+rng(-.27,.27)
        if j%4:
            pallet(xx,yy,.013,rng(-.17,.17))
            crate(xx,yy,.22,rng(-.11,.11))
            if j%2: crate(xx,yy,1.214)
        else:
            barrel(xx,yy,.015,pick([rust,green,orange]))
    for xx in [-9,9]:
        for j in range(4):
            pallet(xx+j*1.27,side*21,.01)
            crate(xx+j*1.27,side*21,.226)
            if j%2: crate(xx+j*1.27,side*21,1.22)
    for y0 in (-19.2,-6.4,6.4,19.2):
        for n in range(3):
            cable((side*18.67,y0-6.4,6.85),(side*18.35,y0+6.4,6.85),rng(.5,1.95),.035)
    for z in (13.21,13.69):
        box((side*16.82,0,z),(.53,51.3,.088),iron)
    box((side*16.82,0,13.45),(.15,51.2,.44),steel)

# Trusses and strips of roof glazing.
for i in range(9):
    y = -25.6+i*6.4
    for z in [13.93,16.16]:
        box((0,y,z),(38.53,.32,.24),steel)
    for j in range(24):
        x = -19.2+j*1.6
        z = 14 if j%2==0 else 16.18
        beam((x,y,z),(x+1.6,y,30.18-z),.17,.17,steel)
        if j%2:
            box((x,y,15.07),(.098,.146,2.15),steel)
    for x in (-13.6,-5.82,0,5.82,13.6):
        cable((x-4.6,y,13.77),(x+4.62,y,13.85),rng(.47,1.32),.038)
        if abs(x)==5.82 and i%2:
            rod((x,y,13.98),(x,y,12.95),.03,rubber)
            lamp((x,y,12.6),610)
for x in range(-18,19,2):
    box((x,0,16.4),(.22,51.2,.49),iron)
    if x not in (-8,0,8):
        box((x,0,16.71),(2.06,51.3,.13),steel)
    else:
        for i in range(26):
            box((x,i*2-25,16.74),(1.91,1.938,.038),pick(glazing))
            box((x,i*2-24,16.62),(2.02,.085,.13),steel)
# Suspended repair crane above the last service bay.
for y in (15.4,17.32):
    for z in (12.82,13.83):
        box((0,y,z),(34,.64,.12),iron)
    box((0,y,13.32),(34,.29,1),amber,.03)
    for x in range(-16,17,2):
        box((x,y,13.32),(.12,.44,.91),orange)
    rail((-16,y-.27),(16,y-.27),13.91)
lettering('10 Т',(3,15.238,13.32),.58,black)
box((-10.34,15.8,12.09),(3.4,2.2,1.44),orange,.07)
for x in (-11.66,-10.8,-9.94,-9.08):
    box((x,14.68,12.24),(.72,.11,.81),glass)
for x in [-7.1,-6.68]:
    rod((x,16.3,12.85),(x,16.3,8.49),.037,rubber)
box((-6.89,16.3,8.35),(.77,.45,.61),amber,.033)
ring((-6.89,16.3,7.88),.24,.063,steel,(0,1,0))

section(7)
# Skylight and broad daylight bouncing into the shadowed parts of the hall.
for s in (-1,1):
    for y in [-16,0,16]:
        area('Window bank',(s*18.65,y,10.32),(0,y,2.2),'cfdefe',670 if s<0 else 180,9,5.4)
    area('End window',(0,s*24.7,10),(0,s*7,2.6),'bfdaff',880,15,5.6)
for y in (-11,0,11):
    area('Roof lights',(0,y,16.04),(0,y,0),'cde4ff',370,2.5,7.4)
section(8)
mist_volume = bpy.data.materials.new('Air | suspended dust')
nodes = mist_volume.node_tree.nodes
scatter = nodes.new('ShaderNodeVolumeScatter')
scatter.inputs['Color'].default_value = (.77,.83,.93,1)
scatter.inputs['Density'].default_value = .0028
scatter.inputs['Anisotropy'].default_value = .28
nodes.remove(nodes.get('Principled BSDF'))
mist_volume.node_tree.links.new(scatter.outputs[0],nodes.get('Material Output').inputs['Volume'])
box((0,0,8),(38.8,50.98,17.4),mist_volume)

# Instrument cluster on the end vessel, removable as a single assembly.
section(5)
dial = surface('Gauge | porcelain','d6c69e',.07,.46,'concrete_wall_003',.43,.34)
ink = surface('Gauge | indices','181b18',.09,.58)
dial_red = surface('Gauge | red','a8341c',.32,.42)
brass = surface('Gauge | brass','c49a4f',.73,.32,'rusty_metal_02',.36,.17)
x0,y0 = -5.12,-10.8
angle = -.96+.61
normal = V((cos(angle),sin(angle),0))
side = V((-sin(angle),cos(angle),0))
mount = V((x0,y0,1.32))+normal*4.5
for t in [0,.16]:
    cyl(mount.x,mount.y,.65+t,.215,.046,iron,32)
pipe([mount-normal*.42,mount-normal*.42+side*.38,mount-normal*.42+side*.38+UP*.79],.039,brass,.089)
center = mount-normal*.42+side*.38+UP*.98
p = center
d = V((.54,-.842,0)).normalized()
u = V((-d.y,d.x,0))
rod(p-d*.08,p+d*.04,.222,steel,64)
rod(p+d*.04,p+d*.065,.211,zinc,64)
rod(p+d*.066,p+d*.072,.192,dial,64)
ring(p+d*.077,.198,.01,brass,d,n=64)
for i in range(51):
    t = radians(225-5.4*i)
    tick = u*cos(t)+UP*sin(t)
    q = p+d*.073
    rod(q+tick*(.127 if not i%5 else .15),q+tick*.176,.0041 if not i%5 else .002,ink if i<42 else dial_red,6)
    if i%10==0:
        lettering(str(i//10),q+d*.001+tick*.107,.022,ink,atan2(d.y,d.x))
lettering('MPa',p+d*.075-UP*.067,.021,ink,atan2(d.y,d.x))
rod(p+d*.08-UP*.032-u*.013,p+d*.08+UP*.155+u*.056,.005,dial_red,8)
rod(p+d*.083,p+d*.09,.018,brass,18)
rod(p-UP*.27,p-UP*.21,.058,brass,6)
for sign in (-1,1):
    z = 1.31+sign*.055
    pipe([(-3.76,-14.05,z),(-3.83,-14.33,z),(-3.83,-14.33,z-.94),(-4.2,-14.34,z-.94)],.028,iron)

section(7)
area('Blue window bounce',(8,-19,7),(-2,-7,2.4),'9dc1fb',1140,6.8,4.6)
area('Northern skylight',(-7.6,-18,10),(-2,-6,1.1),'c9e2ff',980,7.1,4.5)
area('Service light',(-1,-15.99,3.32),(-2.5,-12.1,1.38),'cde5ff',92,2.2,.42)
area('Spill light',(6,3,12.25),(-2,3,5),'97cdff',1120,6.8,5.1)

# Dial hardware, spindle and handwheel grips on the first inspection line.
lettering('КЛ. 1.5',center+d*.075+UP*.072,.015,ink,atan2(d.y,d.x))
ring(center+d*.074,.182,.002,ink,d,n=64)
for j in range(8):
    radial = UP*sin(j*TAU/8)+u*cos(j*TAU/8)
    q = center+d*.079+radial*.21
    rod(q-d*.012,q+d*.005,.007,zinc,6)
for z in (-.327,-.283,-.244):
    rod(center+UP*z,center+UP*(z+.017),.055,brass,8)
p = V((x0,y0,1.32))+normal*4.2
cyl(p.x,p.y,p.z+.215,.136,.069,iron,28)
cyl(p.x,p.y,p.z+.29,.086,.079,brass,8)
for j in range(6):
    a = j*TAU/6
    cyl(p.x+.104*cos(a),p.y+.104*sin(a),p.z+.283,.017,.023,zinc,6)
cyl(p.x,p.y,p.z+.551,.049,.028,zinc,6)
for j in range(10):
    a = j*TAU/10
    px,py = p.x+.26*cos(a),p.y+.26*sin(a)
    cyl(px,py,p.z+.472,.023,.037,orange,12)
for h in (.515,.961):
    ring((mount.x,mount.y,h),.209,.013,zinc)
# Service hose on the floor at the first inspection line.
tube([(-1.82,-13.14,.046),(-1.4,-13.6,.051),(-1.6,-14.3,.051),(-2.26,-14.92,.058),
      (-2.32,-15.79,.046),(-1.84,-16.36,.043),(-.62,-16.76,.051),(.66,-17.27,.038)],.035,rubber)
