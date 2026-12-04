"""
Herói chibi em 3D (Blender, sem tela) para o jogo: corpo base + peças trocáveis em camadas.
Cada camada é renderizada sozinha, com o corpo como "holdout" (recorta o que fica atrás),
na mesma câmera ortográfica e nas mesmas poses -> encaixe perfeito no jogo.

Uso: blender -b -P heroi3d.py -- <pasta_saida> [camadas,separadas] [quadros,separados]
"""
import bpy, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else '/tmp/heroi3d'
ONLY_LAYERS = argv[1].split(',') if len(argv) > 1 and argv[1] else None
ONLY_FRAMES = argv[2].split(',') if len(argv) > 2 and argv[2] else None

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 480, 384
sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sc.eevee.taa_render_samples = 8
sc.render.use_freestyle = True
sc.render.line_thickness_mode = 'ABSOLUTE'
sc.render.line_thickness = 1.6
_ls = sc.view_layers[0].freestyle_settings.linesets[0] if sc.view_layers[0].freestyle_settings.linesets else sc.view_layers[0].freestyle_settings.linesets.new('linhas')
_ls.select_by_visibility = True
_ls.select_silhouette = True; _ls.select_border = True; _ls.select_crease = True
if _ls.linestyle is None: _ls.linestyle = bpy.data.linestyles.new('contorno')
_ls.linestyle.color = (0.086, 0.063, 0.11)
_ls.linestyle.thickness = 1.6
R = math.radians

# ------------------------------------------------------------------ materiais (cel shading de 3 tons)
MATS = {}
def mat(name, rgb):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    dif = nt.nodes.new('ShaderNodeBsdfDiffuse')
    s2r = nt.nodes.new('ShaderNodeShaderToRGB')
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'CONSTANT'
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, (0.52, 0.52, 0.58, 1)
    e[1].position, e[1].color = 0.22, (0.80, 0.80, 0.82, 1)
    e3 = e.new(0.55); e3.color = (1, 1, 1, 1)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1.0
    mix.inputs[7].default_value = (*rgb, 1)
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(dif.outputs[0], s2r.inputs[0])
    nt.links.new(s2r.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mix.inputs[6])
    nt.links.new(mix.outputs[2], em.inputs[0])
    nt.links.new(em.outputs[0], out.inputs[0])
    MATS[name] = m
    return m

SKIN = (1.0, 0.78, 0.62); HAIR = (0.5, 0.28, 0.12); SHIRT = (0.82, 0.8, 0.72); PANTS = (0.42, 0.44, 0.55)
BOOT = (0.45, 0.3, 0.18); EYE = (0.08, 0.06, 0.1); WHITE = (1, 1, 1)
# peças em tons claros (o jogo aplica a cor de cada item por cima)
METAL = (0.88, 0.9, 0.94); WOOD = (0.75, 0.58, 0.4); LIGHT = (0.92, 0.92, 0.92); GEM = (0.6, 0.85, 1.0)

# ------------------------------------------------------------------ juntas (empties) e peças
LAYER = {}
def joint(name, parent=None, loc=(0, 0, 0)):
    j = bpy.data.objects.new(name, None)
    sc.collection.objects.link(j)
    j.empty_display_size = 0.05
    if parent:
        j.parent = parent
    j.location = loc
    j.rotation_mode = 'XYZ'
    return j

def part(kind, parent, loc, scale, color, layer='base', rot=(0, 0, 0), name=None, **kw):
    if kind == 'sphere':
        bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14)
    elif kind == 'cyl':
        bpy.ops.mesh.primitive_cylinder_add(vertices=kw.get('verts', 20))
    elif kind == 'cone':
        bpy.ops.mesh.primitive_cone_add(vertices=kw.get('verts', 20), radius1=1, radius2=kw.get('r2', 0))
    elif kind == 'cube':
        bpy.ops.mesh.primitive_cube_add()
    elif kind == 'torus':
        bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=kw.get('minor', 0.15), major_segments=32, minor_segments=10)
    o = bpy.context.active_object
    if name:
        o.name = name
    o.scale = scale
    o.rotation_euler = [R(a) for a in rot]
    o.location = loc
    o.parent = parent
    if kind == 'cube' and kw.get('bevel', True):
        b = o.modifiers.new('bev', 'BEVEL'); b.width = kw.get('bw', 0.04); b.segments = 3
    if kind in ('sphere', 'cyl', 'cone', 'torus') or kw.get('smooth'):
        bpy.ops.object.shade_smooth()
    o.data.materials.append(mat(f'{color}', color))
    LAYER.setdefault(layer, []).append(o)
    return o

# ------------------------------------------------------------------ esqueleto (de frente para +X, direita do herói = -Y)
root = joint('root', None, (0, 0, 0.62))
torso = joint('torso', root, (0, 0, 0.02))
head = joint('head', torso, (0, 0, 0.5))
shR = joint('shR', torso, (0.0, -0.27, 0.36)); elR = joint('elR', shR, (0, 0, -0.2)); haR = joint('haR', elR, (0, 0, -0.18))
shL = joint('shL', torso, (0.0, 0.27, 0.36)); elL = joint('elL', shL, (0, 0, -0.2)); haL = joint('haL', elL, (0, 0, -0.18))
hiR = joint('hiR', root, (0, -0.13, -0.04)); knR = joint('knR', hiR, (0, 0, -0.27))
hiL = joint('hiL', root, (0, 0.13, -0.04)); knL = joint('knL', hiL, (0, 0, -0.27))

# corpo base: cabeça grande (chibi ~2,3 cabeças), roupa simples cinza, botas
part('sphere', head, (0, 0, 0.42), (0.46, 0.44, 0.43), SKIN)                      # cabeça
part('sphere', head, (-0.1, 0, 0.53), (0.46, 0.47, 0.4), HAIR, 'cabelo')                     # cabelo (calota, mais para trás)
part('sphere', head, (-0.2, 0, 0.36), (0.36, 0.44, 0.38), HAIR, 'cabelo')                    # nuca
for (x, y, z, a) in [(0.18, -0.26, 0.7, 40), (0.26, -0.08, 0.74, 50), (0.24, 0.12, 0.74, 50), (0.16, 0.3, 0.7, 40), (0.05, -0.38, 0.62, 25)]:
    part('cone', head, (x, y, z), (0.12, 0.12, 0.2), HAIR, 'cabelo', rot=(0, 90 + a, 0))      # mechas da franja
for y in (-0.17, 0.14):
    part('sphere', head, (0.4, y, 0.4), (0.05, 0.075, 0.12), EYE)                  # olhos grandes
    part('sphere', head, (0.44, y - 0.02, 0.45), (0.018, 0.026, 0.035), WHITE)     # brilho
    part('sphere', head, (0.41, y * 1.25, 0.28), (0.04, 0.07, 0.035), (1.0, 0.6, 0.55))  # bochecha
part('cube', head, (0.44, -0.02, 0.25), (0.01, 0.03, 0.01), (0.55, 0.25, 0.25), bevel=False)  # boca
part('sphere', head, (0.0, -0.44, 0.36), (0.07, 0.05, 0.1), SKIN)                  # orelha
part('cyl', torso, (0, 0, 0.47), (0.1, 0.1, 0.06), SKIN)                            # pescoço
part('sphere', torso, (0, 0, 0.22), (0.25, 0.3, 0.3), SHIRT)                        # tronco (camiseta)
part('sphere', root, (0, 0, -0.02), (0.24, 0.28, 0.15), PANTS)                      # quadril (calção)
for sh, el, ha, side in ((shR, elR, haR, 'R'), (shL, elL, haL, 'L')):
    part('sphere', sh, (0, 0, -0.1), (0.085, 0.085, 0.14), SKIN)                    # braço
    part('sphere', el, (0, 0, -0.09), (0.075, 0.075, 0.12), SKIN)                   # antebraço
    part('sphere', ha, (0, 0, -0.02), (0.085, 0.085, 0.085), SKIN)                  # mão (punho)
for hi, kn in ((hiR, knR), (hiL, knL)):
    part('sphere', hi, (0, 0, -0.13), (0.1, 0.1, 0.16), PANTS)                      # coxa
    part('sphere', kn, (0, 0, -0.12), (0.085, 0.085, 0.13), SKIN)                   # canela
    part('cube', kn, (0.05, 0, -0.27), (0.13, 0.08, 0.07), BOOT)                     # bota

# ------------------------------------------------------------------ armas (mão da frente = direita)
def weapon_joint(name, hand, rot):
    j = joint(name, hand, (0, 0, -0.03)); j.rotation_euler = [R(a) for a in rot]; return j
# no repouso a arma aponta para a frente e para cima (eixo +Z local)
w = weapon_joint('w_espada', haR, (0, 80, 0))
part('cube', w, (0, 0, 0.42), (0.035, 0.012, 0.36), METAL, 'espada')
part('cube', w, (0, 0, 0.05), (0.03, 0.14, 0.025), METAL, 'espada')
part('cyl', w, (0, 0, -0.06), (0.025, 0.025, 0.09), WOOD, 'espada')
part('sphere', w, (0, 0, -0.16), (0.04, 0.04, 0.04), METAL, 'espada')
w = weapon_joint('w_espadao', haR, (0, 80, 0))
part('cube', w, (0, 0, 0.62), (0.06, 0.016, 0.55), METAL, 'espadao')
part('cube', w, (0, 0, 0.06), (0.04, 0.2, 0.035), METAL, 'espadao')
part('cyl', w, (0, 0, -0.12), (0.03, 0.03, 0.16), WOOD, 'espadao')
w = weapon_joint('w_lanca', haR, (0, 80, 0))
part('cyl', w, (0, 0, 0.45), (0.025, 0.025, 0.85), WOOD, 'lanca')
part('cone', w, (0, 0, 1.38), (0.07, 0.025, 0.16), METAL, 'lanca', verts=4)
part('cyl', w, (0, 0, 1.2), (0.035, 0.035, 0.03), METAL, 'lanca')
w = weapon_joint('w_maca', haR, (0, 80, 0))
part('cyl', w, (0, 0, 0.12), (0.025, 0.025, 0.25), WOOD, 'maca')
part('sphere', w, (0, 0, 0.42), (0.11, 0.11, 0.11), METAL, 'maca')
for a in range(6):
    t = R(a * 60)
    part('cone', w, (0.11 * math.cos(t), 0.11 * math.sin(t), 0.42), (0.035, 0.035, 0.06), METAL, 'maca', rot=(0, 90, a * 60))
part('cone', w, (0, 0, 0.55), (0.035, 0.035, 0.06), METAL, 'maca')
w = weapon_joint('w_cajado', haR, (0, 10, 0))
part('cyl', w, (0, 0, 0.3), (0.028, 0.028, 0.85), WOOD, 'cajado')
part('sphere', w, (0, 0, 1.18), (0.1, 0.1, 0.13), GEM, 'cajado')
part('torus', w, (0, 0, 1.08), (0.07, 0.07, 0.07), WOOD, 'cajado', minor=0.35)
# arco: na mão de trás (esquerda), em pé
w = joint('w_arco', haL, (0, 0, -0.03))
for i in range(9):
    a = R(-60 + i * 15)
    part('cube', w, (0.12 * math.cos(a) - 0.12, 0, 0.55 * math.sin(a)), (0.025, 0.025, 0.06), WOOD, 'arco', rot=(0, -math.degrees(a), 0), bevel=False)
part('cyl', w, (-0.06, 0, 0), (0.006, 0.006, 0.47), LIGHT, 'arco', verts=6)
# escudo: no antebraço de trás (esquerdo)
w = joint('w_escudo', elL, (0.02, 0.09, -0.1)); w.rotation_euler = (R(90), 0, 0)
part('cyl', w, (0, 0, 0), (0.24, 0.24, 0.03), WOOD, 'escudo', verts=28)
part('torus', w, (0, 0, 0), (0.24, 0.24, 0.24), METAL, 'escudo', minor=0.07)
part('sphere', w, (0, 0, -0.03), (0.06, 0.06, 0.04), METAL, 'escudo')

# ------------------------------------------------------------------ roupas/armaduras (corpo)
def torso_shell(layer, color, sx=1.08, extra=None):
    part('sphere', torso, (0, 0, 0.22), (0.27 * sx, 0.32 * sx, 0.31), color, layer)
    part('sphere', root, (0, 0, -0.02), (0.26 * sx, 0.3 * sx, 0.17), color, layer)
torso_shell('tunica', LIGHT)
part('cube', root, (0, 0, -0.1), (0.25, 0.3, 0.04), WOOD, 'tunica')                      # cinto
torso_shell('couro', LIGHT, 1.1)
part('cube', torso, (0.2, -0.05, 0.2), (0.05, 0.03, 0.18), WOOD, 'couro')                 # tira
torso_shell('malha', METAL, 1.1)
for sh in (shR, shL):
    part('sphere', sh, (0, 0, -0.08), (0.1, 0.1, 0.12), METAL, 'malha')
torso_shell('placas', METAL, 1.14)
for sh in (shR, shL):
    part('sphere', sh, (0, 0, 0.0), (0.15, 0.15, 0.12), METAL, 'placas')                  # ombreiras
    part('sphere', sh, (0, 0, -0.1), (0.1, 0.1, 0.14), METAL, 'placas')
for hi in (hiR, hiL):
    part('sphere', hi, (0, 0, -0.12), (0.115, 0.115, 0.17), METAL, 'placas')
part('sphere', torso, (0, 0, 0.22), (0.27, 0.34, 0.32), LIGHT, 'manto')
part('cone', root, (0, 0, -0.2), (0.33, 0.36, 0.32), LIGHT, 'manto', r2=0.8)              # saia longa
part('sphere', torso, (-0.15, 0, 0.42), (0.18, 0.3, 0.12), LIGHT, 'manto')                # capuz abaixado

# ------------------------------------------------------------------ cabeça
part('cone', head, (-0.02, 0, 0.78), (0.4, 0.4, 0.2), LIGHT, 'gorro', r2=0.55)
part('torus', head, (-0.02, 0, 0.64), (0.44, 0.44, 0.3), LIGHT, 'gorro', minor=0.12)
part('sphere', head, (-0.04, 0, 0.56), (0.5, 0.49, 0.42), METAL, 'elmo')              # domo
part('torus', head, (-0.03, 0, 0.56), (0.49, 0.48, 0.49), METAL, 'elmo', minor=0.07)    # aro
part('cube', head, (0.46, 0, 0.47), (0.025, 0.035, 0.12), METAL, 'elmo')                # protetor do nariz
part('sphere', head, (-0.12, 0, 0.35), (0.38, 0.47, 0.3), METAL, 'elmo')               # proteção da nuca
part('cube', head, (-0.05, 0, 0.98), (0.2, 0.03, 0.05), METAL, 'elmo')                  # crista
part('cyl', head, (-0.02, 0, 0.72), (0.68, 0.68, 0.025), LIGHT, 'chapeu', verts=32)        # aba
part('cone', head, (-0.1, 0, 1.12), (0.4, 0.4, 0.45), LIGHT, 'chapeu', rot=(0, -12, 0))
part('cyl', head, (-0.02, 0, 0.88), (0.43, 0.43, 0.06), (1.0, 0.85, 0.3), 'coroa', verts=24)
for a in range(8):
    t = R(a * 45)
    part('cone', head, (-0.02 + 0.42 * math.cos(t), 0.42 * math.sin(t), 0.99), (0.06, 0.06, 0.1), (1.0, 0.85, 0.3), 'coroa', verts=4)

# ------------------------------------------------------------------ capa (atrás)
cape = joint('cape', torso, (-0.2, 0, 0.36))
part('cube', cape, (-0.05, 0, -0.36), (0.03, 0.32, 0.4), LIGHT, 'capa', rot=(0, -12, 0))
part('cube', cape, (-0.13, 0, -0.75), (0.03, 0.36, 0.06), LIGHT, 'capa', rot=(0, -20, 0))

# ------------------------------------------------------------------ câmera ortográfica (3/4, vista de cima, herói virado para a direita)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 3.4
target = Vector((0.05, 0, 0.95))
d = Vector((0.95, -0.8, 0.5)).normalized()
cam.location = target + d * 12
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.camera = cam
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
sc.collection.objects.link(sun)
sun.data.energy = 3
lt = Vector((0.5, -0.9, 1.0)).normalized()
sun.rotation_euler = (-lt).to_track_quat('-Z', 'Y').to_euler()

# ------------------------------------------------------------------ poses
J = {o.name: o for o in bpy.data.objects if o.type == 'EMPTY'}
def reset():
    for j in J.values():
        j.rotation_euler = (0, 0, 0)
    root.location = (0, 0, 0.62)
    J['w_espada'].rotation_euler = (0, R(80), 0); J['w_espadao'].rotation_euler = (0, R(80), 0)
    J['w_lanca'].rotation_euler = (0, R(80), 0); J['w_maca'].rotation_euler = (0, R(80), 0)
    J['w_cajado'].rotation_euler = (0, R(10), 0)
    J['w_escudo'].rotation_euler = (R(90), 0, 0)
    J['cape'].rotation_euler = (0, 0, 0)

def rot(name, x=0, y=0, z=0):
    J[name].rotation_euler = (R(x), R(y), R(z))

# rotação em Y: negativo = para a frente (+X), positivo = para trás
POSES = {}
def pose(name):
    def deco(f):
        POSES[name] = f
        return f
    return deco

@pose('idle0')
def _():
    rot('shR', 0, -12, 0); rot('elR', 0, -35, 0); rot('shL', 0, 10, 0); rot('elL', 0, -20, 0)
@pose('idle1')
def _():
    root.location.z = 0.605; rot('shR', 0, -10, 0); rot('elR', 0, -38, 0); rot('shL', 0, 12, 0); rot('elL', 0, -22, 0); rot('head', 0, 3, 0)
for i, s in enumerate([1, 0, -1, 0]):
    def mk(s=s, i=i):
        def f():
            root.location.z = 0.62 - (0.025 if i % 2 else 0)
            rot('hiR', 0, -28 * s, 0); rot('knR', 0, 25 if s > 0 else 8, 0)
            rot('hiL', 0, 28 * s, 0); rot('knL', 0, 25 if s < 0 else 8, 0)
            rot('shR', 0, 22 * s - 10, 0); rot('elR', 0, -35, 0); rot('shL', 0, -22 * s, 0); rot('elL', 0, -20, 0)
            rot('cape', 0, 12 + 4 * abs(s), 0); rot('torso', 0, -4, 0)
        return f
    POSES[f'walk{i}'] = mk()
@pose('hurt')
def _():
    rot('torso', 0, 14, 0); rot('head', 0, 12, 0); rot('shR', 0, -60, 0); rot('elR', 0, -70, 0); rot('shL', 0, -50, 0); rot('elL', 0, -70, 0)
    rot('hiR', 0, -10, 0); rot('hiL', 0, 12, 0)
@pose('die0')
def _():
    root.location.z = 0.36; rot('torso', 0, -18, 0); rot('head', 0, -15, 0)
    rot('hiR', 0, -80, 0); rot('knR', 0, 110, 0); rot('hiL', 0, -60, 0); rot('knL', 0, 120, 0)
    rot('shR', 0, -10, 0); rot('shL', 0, 5, 0)
@pose('die1')
def _():
    root.location.z = 0.2; rot('root', 0, 88, 0); rot('head', 0, -10, 0); rot('shR', 0, -170, 0); rot('shL', 0, -150, 0)
    rot('hiR', 0, 5, 0); rot('hiL', 0, -10, 0); rot('cape', 0, 40, 0)
# ataques: corte (espada, espadão, maça), estocada (lança), arco, magia (cajado)
CORTE = [(-150, 0, 20), (-80, -20, -5), (-10, -30, -15)]
for i, (sh, el, tor) in enumerate(CORTE):
    def mk(sh=sh, el=el, tor=tor):
        def f():
            rot('shR', 0, sh, 0); rot('elR', 0, el, 0); rot('torso', 0, tor * -0.4, tor)
            rot('shL', 0, 15, 0); rot('elL', 0, -30, 0); rot('hiR', 0, -15, 0); rot('hiL', 0, 15, 0)
        return f
    POSES[f'corte{i}'] = mk()
ESTOCADA = [(30, -100, 10), (-50, -60, 0), (-85, -5, -10)]
for i, (sh, el, tor) in enumerate(ESTOCADA):
    def mk(sh=sh, el=el, tor=tor, i=i):
        def f():
            rot('shR', 0, sh, 0); rot('elR', 0, el, 0); rot('torso', 0, tor, 0)
            rot('shL', 0, sh * 0.8 - 10, 0); rot('elL', 0, el, 0)
            J['w_lanca'].rotation_euler = (0, R(80 - (sh + el) * 0 + (0 if i else 10)), 0)
            rot('hiR', 0, -20, 0); rot('hiL', 0, 20, 0); root.location.x = [-.05, 0.02, 0.08][i]
        return f
    POSES[f'estocada{i}'] = mk()
for i in range(3):
    def mk(i=i):
        def f():
            rot('shL', 0, -88, 0); rot('elL', 0, 0, 0)
            pull = [-60, -95, -40][i]
            rot('shR', 0, -85, 0); rot('elR', 0, [-70, -150, -20][i], 0)
            rot('torso', 0, 0, -8)
        return f
    POSES[f'arco{i}'] = mk()
MAGIA = [(-160, -10), (-120, -20), (-80, -10)]
for i, (sh, el) in enumerate(MAGIA):
    def mk(sh=sh, el=el, i=i):
        def f():
            rot('shR', 0, sh, 0); rot('elR', 0, el, 0); rot('shL', 0, 20, 0); rot('elL', 0, -40, 0)
            rot('torso', 0, [8, 0, -8][i], 0)
        return f
    POSES[f'magia{i}'] = mk()

FRAMES = ['idle0', 'idle1', 'walk0', 'walk1', 'walk2', 'walk3', 'hurt', 'die0', 'die1',
          'corte0', 'corte1', 'corte2', 'estocada0', 'estocada1', 'estocada2', 'arco0', 'arco1', 'arco2', 'magia0', 'magia1', 'magia2']
if ONLY_FRAMES:
    FRAMES = [f for f in FRAMES if f in ONLY_FRAMES]

# ------------------------------------------------------------------ render das camadas
layers = [l for l in LAYER if not ONLY_LAYERS or l in ONLY_LAYERS]
allobjs = [o for objs in LAYER.values() for o in objs]
for lay in layers:
    for o in allobjs:
        mine = o in LAYER[lay]
        base = o in LAYER['base']
        o.hide_render = not (mine or base)
        o.is_holdout = base and lay != 'base'
    os.makedirs(os.path.join(OUT, lay), exist_ok=True)
    for fr in FRAMES:
        reset()
        POSES[fr]()
        bpy.context.view_layer.update()
        sc.render.filepath = os.path.join(OUT, lay, fr + '.png')
        bpy.ops.render.render(write_still=True)
    print('CAMADA', lay, len(FRAMES))
