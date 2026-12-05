import math
import os
import sys
import bpy
from mathutils import Euler, Matrix, Vector

# ==============================================================================
# CONFIGURAÇÕES GERAIS E LISTAS PADRÃO
# ==============================================================================

ALL_LAYERS = [
    "base", "cabelo",
    "espada", "espadao", "lanca", "maca", "arco", "cajado", "escudo",
    "tunica", "couro", "malha", "placas", "manto",
    "gorro", "elmo", "chapeu", "coroa",
    "capa",
]

ALL_FRAMES = [
    "idle0", "idle1",
    "walk0", "walk1", "walk2", "walk3",
    "hurt",
    "die0", "die1",
    "corte0", "corte1", "corte2",
    "estocada0", "estocada1", "estocada2",
    "arco0", "arco1", "arco2",
    "magia0", "magia1", "magia2",
]

LIGHT_DIR = Vector((0.5, -0.9, 1.0)).normalized()
CAM_TARGET = Vector((0.05, 0.0, 0.95))
CAM_DIR = Vector((0.95, -0.8, 0.5)).normalized()
ORTHO_SCALE = 3.4
RENDER_W = 480
RENDER_H = 384


# ==============================================================================
# HELPERS DE CENA, MATERIAL E GEOMETRIA
# ==============================================================================

def clear_scene():
    """Remove todos os objetos e dados órfãos da cena."""
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_collection(name, parent=None):
    """Cria ou retorna uma coleção."""
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_to_collection(obj, col):
    """Move o objeto exclusivamente para a coleção informada."""
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def set_smooth_shading(obj, levels=1):
    """Aplica sombreamento suave e subdivisão opcional."""
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True
    if levels > 0:
        mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
        mod.levels = levels
        mod.render_levels = levels


def create_cel_material(name, base_rgb, shadow_factor=0.55, mid_factor=0.82, spec_boost=0.14):
    """Cria material cel shading de 3 tons (sombra, tom médio, luz) orientado pela luz."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out = nodes.new("ShaderNodeOutputMaterial")
    out.location = (650, 0)

    # Usa Principled com toon/ramp via emissão controlada para cel shading nítido de 3 tons
    geom = nodes.new("ShaderNodeNewGeometry")
    geom.location = (-750, 150)

    vec_math = nodes.new("ShaderNodeVectorMath")
    vec_math.operation = "DOT_PRODUCT"
    vec_math.inputs[1].default_value = tuple(LIGHT_DIR)
    vec_math.location = (-520, 150)

    # Mapeia dot [-1..1] para [0..1]
    map_r = nodes.new("ShaderNodeMapRange")
    map_r.inputs["From Min"].default_value = -0.6
    map_r.inputs["From Max"].default_value = 0.85
    map_r.inputs["To Min"].default_value = 0.0
    map_r.inputs["To Max"].default_value = 1.0
    map_r.clamp = True
    map_r.location = (-300, 150)

    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.location = (-60, 150)
    elts = ramp.color_ramp.elements
    elts[0].position = 0.32
    elts[0].color = (shadow_factor, shadow_factor, shadow_factor, 1.0)
    elts[1].position = 0.72
    elts[1].color = (mid_factor, mid_factor, mid_factor, 1.0)
    hi = ramp.color_ramp.elements.new(0.88)
    hi.color = (1.0 + spec_boost, 1.0 + spec_boost, 1.0 + spec_boost, 1.0)

    # Combina cor base com os 3 degraus de iluminação
    rgb = nodes.new("ShaderNodeRGB")
    rgb.outputs[0].default_value = (base_rgb[0], base_rgb[1], base_rgb[2], 1.0)
    rgb.location = (-300, -140)

    mix_col = nodes.new("ShaderNodeMix")
    mix_col.data_type = "RGBA"
    mix_col.blend_type = "MULTIPLY"
    mix_col.inputs["Factor"].default_value = 1.0
    mix_col.location = (220, 40)

    # Emissão leve para manter as cores fiéis e vibrantes no Eevee sem estourar
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0
    emit.location = (440, 40)

    links.new(geom.outputs["Normal"], vec_math.inputs[0])
    links.new(vec_math.outputs["Value"], map_r.inputs["Value"])
    links.new(map_r.outputs["Result"], ramp.inputs["Fac"])
    links.new(rgb.outputs["Color"], mix_col.inputs["A"])
    links.new(ramp.outputs["Color"], mix_col.inputs["B"])
    links.new(mix_col.outputs["Result"], emit.inputs["Color"])
    links.new(emit.outputs["Emission"], out.inputs["Surface"])

    return mat


def make_piece(
    name,
    layer_name,
    parent_joint,
    mesh_type="CUBE",
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    scale=(1.0, 1.0, 1.0),
    material=None,
    subsurf=1,
    bevel_width=0.0,
):
    """Cria uma peça de malha, vincula à junta e à coleção da camada."""
    col = ensure_collection(f"Layer_{layer_name}")
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    link_to_collection(obj, col)

    # Gera geometria primitiva base
    tmp_col = ensure_collection("_TmpGen")
    tmp_obj = bpy.data.objects.new("_Tmp", bpy.data.meshes.new("_TmpM"))
    tmp_col.objects.link(tmp_obj)
    bpy.context.view_layer.objects.active = tmp_obj

    if mesh_type == "CUBE":
        bpy.ops.mesh.primitive_cube_add(size=1.0)
    elif mesh_type == "SPHERE":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.5)
    elif mesh_type == "ICO":
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.5)
    elif mesh_type == "CYL":
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.5, depth=1.0)
    elif mesh_type == "CONE":
        bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.5, radius2=0.0, depth=1.0)
    else:
        bpy.ops.mesh.primitive_cube_add(size=1.0)

    gen_obj = bpy.context.active_object
    obj.data = gen_obj.data.copy()
    obj.data.name = f"{name}_Mesh"

    # Limpa temporários
    bpy.data.objects.remove(gen_obj, do_unlink=True)
    bpy.data.objects.remove(tmp_obj, do_unlink=True)
    if len(tmp_col.objects) == 0:
        bpy.data.collections.remove(tmp_col)

    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    obj.scale = Vector(scale)

    if bevel_width > 0.0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = bevel_width
        bev.segments = 2

    set_smooth_shading(obj, levels=subsurf)

    if material is not None:
        obj.data.materials.clear()
        obj.data.materials.append(material)

    if parent_joint is not None:
        obj.parent = parent_joint
        obj.matrix_parent_inverse = parent_joint.matrix_world.inverted()

    return obj


# ==============================================================================
# ESQUELETO (HIERARQUIA DE JUNTAS)
# ==============================================================================

def create_joint(name, parent=None, location=(0.0, 0.0, 0.0)):
    """Cria uma junta (Empty) para controlar rotações e posições de pose."""
    col = ensure_collection("Rig_Joints")
    j = bpy.data.objects.new(name, None)
    j.empty_display_type = "PLAIN_AXES"
    j.empty_display_size = 0.08
    col.objects.link(j)
    j.location = Vector(location)
    if parent is not None:
        j.parent = parent
    return j


def build_skeleton():
    """Cria todas as juntas solicitadas com herói virado para +X."""
    joints = {}
    # root no quadril (z = 0.62)
    root = create_joint("root", None, (0.0, 0.0, 0.62))
    joints["root"] = root

    # torso sobe a partir do quadril
    torso = create_joint("torso", root, (0.0, 0.0, 0.06))
    joints["torso"] = torso

    # cabeça no topo do torso
    head = create_joint("head", torso, (0.02, 0.0, 0.34))
    joints["head"] = head

    # braço direito (+Y na convenção local esquerda/direita; aqui +Y = frente/direita na câmera 3/4)
    shR = create_joint("shR", torso, (0.0, 0.17, 0.27))
    elR = create_joint("elR", shR, (0.0, 0.03, -0.14))
    haR = create_joint("haR", elR, (0.02, 0.01, -0.13))
    joints.update({"shR": shR, "elR": elR, "haR": haR})

    # braço esquerdo (-Y)
    shL = create_joint("shL", torso, (0.0, -0.17, 0.27))
    elL = create_joint("elL", shL, (0.0, -0.03, -0.14))
    haL = create_joint("haL", elL, (0.02, -0.01, -0.13))
    joints.update({"shL": shL, "elL": elL, "haL": haL})

    # perna direita
    hiR = create_joint("hiR", root, (0.0, 0.09, -0.02))
    knR = create_joint("knR", hiR, (0.0, 0.0, -0.27))
    joints.update({"hiR": hiR, "knR": knR})

    # perna esquerda
    hiL = create_joint("hiL", root, (0.0, -0.09, -0.02))
    knL = create_joint("knL", hiL, (0.0, 0.0, -0.27))
    joints.update({"hiL": hiL, "knL": knL})

    # capa presa nos ombros/costas (-X)
    cape = create_joint("cape", torso, (-0.11, 0.0, 0.28))
    joints["cape"] = cape

    bpy.context.view_layer.update()
    return joints


# ==============================================================================
# CONSTRUÇÃO DO CORPO BASE, CABELO E PEÇAS
# ==============================================================================

def build_character_and_pieces(joints):
    """Constrói o corpo base, o cabelo separado e todas as peças em suas camadas."""
    # Materiais cel shading de 3 tons
    mat_skin = create_cel_material("Mat_Skin", (1.0, 0.78, 0.62))
    mat_tank = create_cel_material("Mat_Tank", (0.82, 0.80, 0.72))
    mat_shorts = create_cel_material("Mat_Shorts", (0.42, 0.44, 0.55))
    mat_belt = create_cel_material("Mat_Belt", (0.36, 0.22, 0.12))
    mat_boot = create_cel_material("Mat_Boot", (0.45, 0.30, 0.18))
    mat_sole = create_cel_material("Mat_Sole", (0.20, 0.14, 0.10))
    mat_eye = create_cel_material("Mat_Eye", (0.08, 0.06, 0.10), shadow_factor=0.8, mid_factor=1.0)
    mat_white = create_cel_material("Mat_White", (1.0, 1.0, 1.0), shadow_factor=1.0, mid_factor=1.0)
    mat_cheek = create_cel_material("Mat_Cheek", (0.98, 0.56, 0.56), shadow_factor=0.85, mid_factor=1.0)
    mat_brow = create_cel_material("Mat_Brow", (0.42, 0.22, 0.10))
    mat_hair = create_cel_material("Mat_Hair", (0.50, 0.28, 0.12))

    # Material claro neutro para peças customizáveis pelo jogo
    mat_light = create_cel_material("Mat_Piece_Light", (0.90, 0.90, 0.92), spec_boost=0.10)
    mat_light_alt = create_cel_material("Mat_Piece_LightAlt", (0.78, 0.80, 0.84), spec_boost=0.08)

    root = joints["root"]
    torso = joints["torso"]
    head = joints["head"]
    shR, elR, haR = joints["shR"], joints["elR"], joints["haR"]
    shL, elL, haL = joints["shL"], joints["elL"], joints["haL"]
    hiR, knR = joints["hiR"], joints["knR"]
    hiL, knL = joints["hiL"], joints["knL"]
    cape_j = joints["cape"]

    # ---------------- CORPO BASE ----------------
    # Quadril / bermuda base
    make_piece("Base_Pelvis", "base", root, "SPHERE", (0.0, 0.0, 0.0), (0, 0, 0), (0.30, 0.38, 0.22), mat_shorts, 2)

    # Tronco / camiseta sem mangas cinza-areia
    make_piece("Base_Torso", "base", torso, "SPHERE", (0.01, 0.0, 0.15), (0, 0, 0), (0.31, 0.39, 0.34), mat_tank, 2)

    # Cinto fino de couro
    make_piece("Base_Belt", "base", torso, "CYL", (0.01, 0.0, 0.03), (0, 0, 0), (0.32, 0.40, 0.055), mat_belt, 1, 0.01)

    # Pescoço curto
    make_piece("Base_Neck", "base", torso, "CYL", (0.02, 0.0, 0.31), (0, 0, 0), (0.14, 0.15, 0.09), mat_skin, 1)

    # Cabeça grande (~0.9 de altura, um pouco mais larga que alta)
    make_piece("Base_Head", "base", head, "SPHERE", (0.02, 0.0, 0.44), (0, 0, 0), (0.82, 0.94, 0.88), mat_skin, 2)

    # Orelhas pequenas nas laterais (+/- Y)
    make_piece("Base_Ear_R", "base", head, "SPHERE", (0.01, 0.46, 0.42), (0, 0, 0), (0.12, 0.08, 0.16), mat_skin, 1)
    make_piece("Base_Ear_L", "base", head, "SPHERE", (0.01, -0.46, 0.42), (0, 0, 0), (0.12, 0.08, 0.16), mat_skin, 1)

    # Rosto voltado para +X: olhos grandes ovais escuros + 2 brilhos brancos cada
    for side, y_pos in [("R", 0.15), ("L", -0.15)]:
        make_piece(f"Base_Eye_{side}", "base", head, "SPHERE", (0.40, y_pos, 0.44), (0, 0, 0), (0.10, 0.15, 0.22), mat_eye, 2)
        make_piece(f"Base_EyeHi1_{side}", "base", head, "SPHERE", (0.445, y_pos + 0.03, 0.48), (0, 0, 0), (0.04, 0.05, 0.06), mat_white, 1)
        make_piece(f"Base_EyeHi2_{side}", "base", head, "SPHERE", (0.44, y_pos - 0.035, 0.40), (0, 0, 0), (0.025, 0.03, 0.035), mat_white, 1)
        # Sobrancelhas curtas e expressivas
        brow_rot = 0.16 if side == "R" else -0.16
        make_piece(f"Base_Brow_{side}", "base", head, "CUBE", (0.41, y_pos, 0.57), (brow_rot, 0.1, 0), (0.05, 0.14, 0.035), mat_brow, 0, 0.008)
        # Bochechas rosadas
        make_piece(f"Base_Cheek_{side}", "base", head, "SPHERE", (0.37, y_pos * 1.35, 0.36), (0, 0, 0), (0.07, 0.11, 0.065), mat_cheek, 1)

    # Nariz mínimo e boca pequena com leve sorriso
    make_piece("Base_Nose", "base", head, "SPHERE", (0.43, 0.0, 0.40), (0, 0, 0), (0.05, 0.05, 0.045), mat_skin, 1)
    make_piece("Base_Mouth", "base", head, "CUBE", (0.41, 0.0, 0.31), (0, 0.15, 0), (0.04, 0.11, 0.025), mat_brow, 0, 0.006)

    # Braços curtos e roliços + mãos em punho fechado
    for side, sh, el, ha, s_y in [("R", shR, elR, haR, 1.0), ("L", shL, elL, haL, -1.0)]:
        make_piece(f"Base_UpperArm_{side}", "base", sh, "SPHERE", (0.0, s_y * 0.02, -0.07), (0, 0, 0), (0.14, 0.14, 0.18), mat_skin, 2)
        make_piece(f"Base_ForeArm_{side}", "base", el, "SPHERE", (0.01, s_y * 0.01, -0.065), (0, 0, 0), (0.13, 0.13, 0.17), mat_skin, 2)
        make_piece(f"Base_Fist_{side}", "base", ha, "CUBE", (0.02, s_y * 0.01, -0.04), (0, 0, 0), (0.12, 0.12, 0.12), mat_skin, 1, 0.025)

    # Pernas curtas + bermuda + botas de couro marrom com cano dobrado e sola escura
    for side, hi, kn, s_y in [("R", hiR, knR, 1.0), ("L", hiL, knL, -1.0)]:
        make_piece(f"Base_Thigh_{side}", "base", hi, "SPHERE", (0.0, s_y * 0.01, -0.11), (0, 0, 0), (0.15, 0.15, 0.20), mat_shorts, 2)
        make_piece(f"Base_Shin_{side}", "base", kn, "CYL", (0.0, s_y * 0.01, -0.12), (0, 0, 0), (0.13, 0.13, 0.20), mat_boot, 1, 0.015)
        make_piece(f"Base_BootCuff_{side}", "base", kn, "CYL", (0.0, s_y * 0.01, -0.04), (0, 0, 0), (0.155, 0.155, 0.065), mat_boot, 1, 0.012)
        make_piece(f"Base_BootFoot_{side}", "base", kn, "CUBE", (0.045, s_y * 0.01, -0.22), (0, 0, 0), (0.21, 0.135, 0.07), mat_boot, 1, 0.018)
        make_piece(f"Base_BootSole_{side}", "base", kn, "CUBE", (0.045, s_y * 0.01, -0.26), (0, 0, 0), (0.22, 0.145, 0.03), mat_sole, 0, 0.008)

    # ---------------- CABELO (CAMADA SEPARADA "cabelo") ----------------
    # Calota volumosa
    make_piece("Hair_Crown", "cabelo", head, "SPHERE", (-0.02, 0.0, 0.49), (0, -0.1, 0), (0.88, 1.00, 0.90), mat_hair, 2)
    # Mechas maiores atrás e dos lados
    make_piece("Hair_Back_1", "cabelo", head, "CONE", (-0.36, 0.0, 0.34), (0, 0.65, 0), (0.26, 0.58, 0.52), mat_hair, 1)
    make_piece("Hair_Back_2", "cabelo", head, "CONE", (-0.32, 0.24, 0.32), (0.2, 0.55, 0.3), (0.20, 0.26, 0.46), mat_hair, 1)
    make_piece("Hair_Back_3", "cabelo", head, "CONE", (-0.32, -0.24, 0.32), (-0.2, 0.55, -0.3), (0.20, 0.26, 0.46), mat_hair, 1)
    make_piece("Hair_Side_R", "cabelo", head, "CONE", (0.05, 0.47, 0.34), (0.35, 0.15, 0), (0.18, 0.16, 0.36), mat_hair, 1)
    make_piece("Hair_Side_L", "cabelo", head, "CONE", (0.05, -0.47, 0.34), (-0.35, 0.15, 0), (0.18, 0.16, 0.36), mat_hair, 1)

    # Franja com 6 mechas pontudas caindo na testa
    bang_y = [-0.28, -0.17, -0.06, 0.06, 0.17, 0.28]
    for idx, by in enumerate(bang_y):
        make_piece(
            f"Hair_Bang_{idx}",
            "cabelo",
            head,
            "CONE",
            (0.38, by, 0.53),
            (by * 0.3, 2.65, 0.0),
            (0.11, 0.12, 0.24),
            mat_hair,
            1,
        )

    # Mecha rebelde no topo (cowlick)
    make_piece("Hair_Cowlick", "cabelo", head, "CONE", (-0.02, 0.03, 0.96), (0.25, -0.75, 0.2), (0.10, 0.11, 0.24), mat_hair, 1)

    # ---------------- ARMAS (MÃO DIREITA haR; ARCO MÃO ESQUERDA haL) ----------------
    # "espada": lâmina reta com sulco central, guarda em cruz curvada, cabo com faixas, pomo redondo
    make_piece("Espada_Hilt", "espada", haR, "CYL", (0.02, 0.01, -0.04), (0, 0, 0), (0.045, 0.045, 0.20), mat_light_alt, 0)
    make_piece("Espada_Guard", "espada", haR, "CUBE", (0.02, 0.01, 0.07), (0, 0.1, 0), (0.07, 0.28, 0.04), mat_light, 1, 0.01)
    make_piece("Espada_Blade", "espada", haR, "CUBE", (0.02, 0.01, 0.34), (0, 0, 0), (0.03, 0.085, 0.52), mat_light, 0, 0.006)
    make_piece("Espada_Pommel", "espada", haR, "SPHERE", (0.02, 0.01, -0.15), (0, 0, 0), (0.075, 0.075, 0.075), mat_light, 1)

    # "espadao": lâmina larga e longa de duas mãos, guarda grande, cabo longo, pomo pesado
    make_piece("Espadao_Hilt", "espadao", haR, "CYL", (0.02, 0.01, -0.06), (0, 0, 0), (0.055, 0.055, 0.28), mat_light_alt, 0)
    make_piece("Espadao_Guard", "espadao", haR, "CUBE", (0.02, 0.01, 0.09), (0, 0, 0), (0.09, 0.42, 0.055), mat_light, 1, 0.012)
    make_piece("Espadao_Blade", "espadao", haR, "CUBE", (0.02, 0.01, 0.47), (0, 0, 0), (0.04, 0.14, 0.74), mat_light, 0, 0.008)
    make_piece("Espadao_Pommel", "espadao", haR, "SPHERE", (0.02, 0.01, -0.21), (0, 0, 0), (0.10, 0.10, 0.10), mat_light_alt, 1)

    # "lanca": haste longa de madeira com anéis de metal, ponta em folha com aletas, fita perto da ponta
    make_piece("Lanca_Shaft", "lanca", haR, "CYL", (0.02, 0.01, 0.18), (0, 0, 0), (0.045, 0.045, 1.15), mat_light, 0)
    make_piece("Lanca_Ring1", "lanca", haR, "CYL", (0.02, 0.01, 0.58), (0, 0, 0), (0.065, 0.065, 0.03), mat_light_alt, 0)
    make_piece("Lanca_Ribbon", "lanca", haR, "CUBE", (0.02, 0.05, 0.63), (0.3, 0, 0), (0.02, 0.14, 0.05), mat_light, 0)
    make_piece("Lanca_Tip", "lanca", haR, "CONE", (0.02, 0.01, 0.85), (0, 0, 0), (0.11, 0.07, 0.30), mat_light, 1)

    # "maca": cabo curto com faixas, cabeça esférica com 8 cravos, ponta superior
    make_piece("Maca_Handle", "maca", haR, "CYL", (0.02, 0.01, -0.02), (0, 0, 0), (0.05, 0.05, 0.24), mat_light_alt, 0)
    make_piece("Maca_Head", "maca", haR, "SPHERE", (0.02, 0.01, 0.16), (0, 0, 0), (0.20, 0.20, 0.20), mat_light, 1)
    make_piece("Maca_TopSpike", "maca", haR, "CONE", (0.02, 0.01, 0.29), (0, 0, 0), (0.06, 0.06, 0.12), mat_light, 0)
    spike_dirs = [
        (0.11, 0.0, 0.16, (0, -1.57, 0)),
        (-0.11, 0.0, 0.16, (0, 1.57, 0)),
        (0.0, 0.11, 0.16, (1.57, 0, 0)),
        (0.0, -0.11, 0.16, (-1.57, 0, 0)),
        (0.08, 0.08, 0.16, (1.1, -1.1, 0)),
        (-0.08, 0.08, 0.16, (1.1, 1.1, 0)),
        (0.08, -0.08, 0.16, (-1.1, -1.1, 0)),
        (-0.08, -0.08, 0.16, (-1.1, 1.1, 0)),
    ]
    for idx, (sx, sy, sz, srot) in enumerate(spike_dirs):
        make_piece(f"Maca_Spike_{idx}", "maca", haR, "CONE", (sx, sy, sz), srot, (0.055, 0.055, 0.10), mat_light_alt, 0)

    # "arco": arco recurvo na mão esquerda (haL), em pé, com reforços nas pontas e corda fina
    make_piece("Arco_Riser", "arco", haL, "CUBE", (0.08, -0.01, 0.02), (0, 0, 0), (0.05, 0.05, 0.24), mat_light, 1, 0.01)
    make_piece("Arco_LimbTop", "arco", haL, "CUBE", (0.04, -0.01, 0.22), (0, 0.35, 0), (0.045, 0.045, 0.24), mat_light, 1, 0.01)
    make_piece("Arco_LimbBot", "arco", haL, "CUBE", (0.04, -0.01, -0.18), (0, -0.35, 0), (0.045, 0.045, 0.24), mat_light, 1, 0.01)
    make_piece("Arco_TipTop", "arco", haL, "CYL", (0.00, -0.01, 0.33), (0, 0.6, 0), (0.055, 0.055, 0.06), mat_light_alt, 0)
    make_piece("Arco_TipBot", "arco", haL, "CYL", (0.00, -0.01, -0.29), (0, -0.6, 0), (0.055, 0.055, 0.06), mat_light_alt, 0)
    make_piece("Arco_String", "arco", haL, "CYL", (-0.03, -0.01, 0.02), (0, 0.09, 0), (0.012, 0.012, 0.64), mat_light_alt, 0)

    # "cajado": haste de madeira torcida, garras no topo segurando icosaedro, pedras orbitando
    make_piece("Cajado_Shaft", "cajado", haR, "CYL", (0.02, 0.01, 0.24), (0, 0, 0), (0.055, 0.055, 0.95), mat_light, 1)
    make_piece("Cajado_Crystal", "cajado", haR, "ICO", (0.02, 0.01, 0.80), (0.3, 0.4, 0), (0.18, 0.18, 0.22), mat_light_alt, 0)
    for idx in range(4):
        ang = idx * (math.pi / 2.0)
        make_piece(
            f"Cajado_Claw_{idx}",
            "cajado",
            haR,
            "CUBE",
            (0.02 + math.cos(ang) * 0.08, 0.01 + math.sin(ang) * 0.08, 0.72),
            (math.sin(ang) * 0.35, -math.cos(ang) * 0.35, ang),
            (0.03, 0.03, 0.14),
            mat_light,
            0,
            0.005,
        )
    for idx in range(3):
        ang = idx * (2.0 * math.pi / 3.0)
        make_piece(
            f"Cajado_Orb_{idx}",
            "cajado",
            haR,
            "ICO",
            (0.02 + math.cos(ang) * 0.22, 0.01 + math.sin(ang) * 0.22, 0.80 + 0.04 * (idx - 1)),
            (0, 0, ang),
            (0.055, 0.055, 0.055),
            mat_light,
            0,
        )

    # ---------------- ESCUDO ("escudo" no antebraço esquerdo elL) ----------------
    make_piece("Escudo_Disk", "escudo", elL, "CYL", (0.01, -0.10, -0.06), (1.57, 0, 0), (0.36, 0.36, 0.045), mat_light, 1, 0.008)
    make_piece("Escudo_Boss", "escudo", elL, "SPHERE", (0.01, -0.125, -0.06), (1.57, 0, 0), (0.11, 0.11, 0.06), mat_light_alt, 1)
    for idx, (rx, rz) in enumerate([(0.10, 0.04), (-0.10, 0.04), (0.10, -0.16), (-0.10, -0.16)]):
        make_piece(f"Escudo_Rivet_{idx}", "escudo", elL, "SPHERE", (0.01 + rx, -0.125, -0.06 + rz), (0, 0, 0), (0.025, 0.025, 0.025), mat_light_alt, 0)

    # ---------------- ROUPAS / ARMADURAS ----------------
    # "tunica": túnica acolchoada com costuras, gola em V e cinto largo
    make_piece("Tunica_Body", "tunica", torso, "CYL", (0.01, 0.0, 0.08), (0, 0, 0), (0.36, 0.44, 0.42), mat_light, 1, 0.015)
    make_piece("Tunica_Belt", "tunica", torso, "CYL", (0.01, 0.0, 0.02), (0, 0, 0), (0.38, 0.46, 0.08), mat_light_alt, 1, 0.01)

    # "couro": gibão de couro com tiras cruzadas no peito, ombreira simples de um lado, bolsinha no cinto
    make_piece("Couro_Vest", "couro", torso, "SPHERE", (0.01, 0.0, 0.15), (0, 0, 0), (0.34, 0.42, 0.36), mat_light, 2)
    make_piece("Couro_Strap1", "couro", torso, "CUBE", (0.14, 0.0, 0.16), (0, 0.55, 0), (0.06, 0.38, 0.03), mat_light_alt, 0)
    make_piece("Couro_Strap2", "couro", torso, "CUBE", (0.14, 0.0, 0.16), (0, -0.55, 0), (0.06, 0.38, 0.03), mat_light_alt, 0)
    make_piece("Couro_PauldronR", "couro", shR, "SPHERE", (0.0, 0.03, -0.01), (0, 0, 0), (0.19, 0.21, 0.15), mat_light_alt, 1)
    make_piece("Couro_Pouch", "couro", torso, "CUBE", (0.12, 0.20, -0.02), (0, 0, 0), (0.10, 0.12, 0.11), mat_light_alt, 1, 0.015)

    # "malha": cota de malha até a coxa, ombros cobertos
    make_piece("Malha_Torso", "malha", torso, "CYL", (0.01, 0.0, 0.04), (0, 0, 0), (0.35, 0.43, 0.50), mat_light, 1, 0.012)
    make_piece("Malha_ShR", "malha", shR, "SPHERE", (0.0, 0.02, -0.02), (0, 0, 0), (0.18, 0.20, 0.16), mat_light_alt, 1)
    make_piece("Malha_ShL", "malha", shL, "SPHERE", (0.0, -0.02, -0.02), (0, 0, 0), (0.18, 0.20, 0.16), mat_light_alt, 1)

    # "placas": peitoral de placas com borda, ombreiras grandes arredondadas, faixas na cintura, coxais
    make_piece("Placas_Chest", "placas", torso, "SPHERE", (0.02, 0.0, 0.16), (0, 0, 0), (0.36, 0.45, 0.36), mat_light, 2)
    make_piece("Placas_PauldronR", "placas", shR, "SPHERE", (0.0, 0.04, 0.0), (0, 0, 0), (0.24, 0.26, 0.20), mat_light_alt, 2)
    make_piece("Placas_PauldronL", "placas", shL, "SPHERE", (0.0, -0.04, 0.0), (0, 0, 0), (0.24, 0.26, 0.20), mat_light_alt, 2)
    make_piece("Placas_Waist", "placas", torso, "CYL", (0.01, 0.0, 0.01), (0, 0, 0), (0.38, 0.46, 0.09), mat_light_alt, 1, 0.012)
    make_piece("Placas_TassetR", "placas", hiR, "CUBE", (0.03, 0.12, -0.09), (0.15, -0.15, 0), (0.16, 0.12, 0.16), mat_light, 1, 0.01)
    make_piece("Placas_TassetL", "placas", hiL, "CUBE", (0.03, -0.12, -0.09), (-0.15, -0.15, 0), (0.16, 0.12, 0.16), mat_light, 1, 0.01)

    # "manto": manto de mago longo até os pés, mangas largas, capuz abaixado nas costas, faixa na cintura
    make_piece("Manto_Robe", "manto", torso, "CONE", (0.0, 0.0, -0.14), (0, 0, 0), (0.50, 0.56, 0.96), mat_light, 2)
    make_piece("Manto_Hood", "manto", cape_j, "SPHERE", (-0.06, 0.0, 0.02), (0, 0.4, 0), (0.28, 0.34, 0.26), mat_light_alt, 1)
    make_piece("Manto_SleeveR", "manto", shR, "CONE", (0.01, 0.03, -0.12), (0, 0, 0), (0.24, 0.24, 0.28), mat_light, 1)
    make_piece("Manto_SleeveL", "manto", shL, "CONE", (0.01, -0.03, -0.12), (0, 0, 0), (0.24, 0.24, 0.28), mat_light, 1)
    make_piece("Manto_Sash", "manto", torso, "CYL", (0.01, 0.0, 0.02), (0, 0, 0), (0.40, 0.48, 0.07), mat_light_alt, 1, 0.01)

    # ---------------- CABEÇA (ESCONDE "cabelo" QUANDO USADA) ----------------
    # "gorro": gorro de pano com dobra e pena pequena
    make_piece("Gorro_Cap", "gorro", head, "CONE", (-0.04, 0.0, 0.86), (0, 0.45, 0), (0.86, 0.96, 0.55), mat_light, 2)
    make_piece("Gorro_Cuff", "gorro", head, "CYL", (0.01, 0.0, 0.72), (0, -0.08, 0), (0.86, 0.96, 0.14), mat_light_alt, 1, 0.02)
    make_piece("Gorro_Feather", "gorro", head, "CONE", (0.15, 0.22, 0.92), (0.4, -0.5, 0), (0.04, 0.12, 0.24), mat_light, 1)

    # "elmo": elmo aberto com domo, aro, protetor de nariz, proteção da nuca e crista curta
    make_piece("Elmo_Dome", "elmo", head, "SPHERE", (0.01, 0.0, 0.50), (0, 0, 0), (0.92, 1.04, 0.92), mat_light, 2)
    make_piece("Elmo_NoseGuard", "elmo", head, "CUBE", (0.46, 0.0, 0.42), (0, 0.1, 0), (0.05, 0.05, 0.16), mat_light_alt, 0, 0.005)
    make_piece("Elmo_NeckGuard", "elmo", head, "CYL", (-0.18, 0.0, 0.34), (0, 0.35, 0), (0.68, 0.86, 0.26), mat_light_alt, 1, 0.01)
    make_piece("Elmo_Crest", "elmo", head, "CUBE", (-0.04, 0.0, 1.00), (0, 0.2, 0), (0.58, 0.07, 0.14), mat_light_alt, 1, 0.01)

    # "chapeu": chapéu de mago pontudo com aba larga, ponta caída para trás e faixa
    make_piece("Chapeu_Brim", "chapeu", head, "CYL", (0.0, 0.0, 0.74), (0, -0.05, 0), (1.35, 1.45, 0.05), mat_light, 1, 0.01)
    make_piece("Chapeu_Band", "chapeu", head, "CYL", (0.0, 0.0, 0.78), (0, -0.05, 0), (0.88, 0.98, 0.08), mat_light_alt, 1, 0.01)
    make_piece("Chapeu_Cone1", "chapeu", head, "CONE", (-0.08, 0.0, 1.06), (0, 0.35, 0), (0.82, 0.90, 0.62), mat_light, 2)
    make_piece("Chapeu_Tip", "chapeu", head, "CONE", (-0.34, 0.0, 1.24), (0, 1.15, 0), (0.34, 0.34, 0.44), mat_light, 2)

    # "coroa": coroa com 8 pontas e gemas na frente
    make_piece("Coroa_Ring", "coroa", head, "CYL", (0.01, 0.0, 0.78), (0, 0, 0), (0.76, 0.84, 0.11), mat_light, 1, 0.01)
    for idx in range(8):
        ang = idx * (2.0 * math.pi / 8.0)
        make_piece(
            f"Coroa_Point_{idx}",
            "coroa",
            head,
            "CONE",
            (0.01 + math.cos(ang) * 0.35, math.sin(ang) * 0.39, 0.90),
            (math.sin(ang) * 0.18, -math.cos(ang) * 0.18, ang),
            (0.11, 0.11, 0.18),
            mat_light_alt,
            0,
        )
    make_piece("Coroa_Gem", "coroa", head, "ICO", (0.39, 0.0, 0.79), (0, 0, 0), (0.09, 0.09, 0.09), mat_light_alt, 0)

    # ---------------- CAPA ("capa" presa nos ombros, atrás) ----------------
    make_piece("Capa_Collar", "capa", cape_j, "CYL", (0.04, 0.0, 0.02), (0, 0.2, 0), (0.24, 0.44, 0.08), mat_light_alt, 1, 0.01)
    make_piece("Capa_Main", "capa", cape_j, "CUBE", (-0.12, 0.0, -0.34), (0, 0.16, 0), (0.14, 0.56, 0.76), mat_light, 2, 0.02)
    for idx, py in enumerate([-0.18, 0.0, 0.18]):
        make_piece(f"Capa_Fold_{idx}", "capa", cape_j, "CUBE", (-0.16, py, -0.34), (0, 0.16, 0), (0.06, 0.09, 0.74), mat_light_alt, 1, 0.015)


# ==============================================================================
# POSES (EXATAMENTE 21 QUADROS NA ORDEM ESPECIFICADA)
# ==============================================================================

def reset_pose(joints):
    """Reseta todas as juntas para a postura neutra."""
    joints["root"].location = Vector((0.0, 0.0, 0.62))
    joints["root"].rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")
    for k, j in joints.items():
        if k != "root":
            j.rotation_euler = Euler((0.0, 0.0, 0.0), "XYZ")


def set_rot(j, rx=0.0, ry=0.0, rz=0.0):
    """Define rotação em graus de forma legível."""
    j.rotation_euler = Euler((math.radians(rx), math.radians(ry), math.radians(rz)), "XYZ")


def pose_idle0(joints):
    reset_pose(joints)
    set_rot(joints["head"], 0, -4, 0)
    set_rot(joints["shR"], -6, 8, 0)
    set_rot(joints["elR"], 0, -22, 0)
    set_rot(joints["shL"], 6, 8, 0)
    set_rot(joints["elL"], 0, -22, 0)
    set_rot(joints["cape"], 0, 8, 0)


def pose_idle1(joints):
    reset_pose(joints)
    joints["root"].location.z = 0.605
    set_rot(joints["torso"], 0, 5, 0)
    set_rot(joints["head"], 0, 5, 3)
    set_rot(joints["shR"], -8, 12, 0)
    set_rot(joints["elR"], 0, -28, 0)
    set_rot(joints["shL"], 8, 12, 0)
    set_rot(joints["elL"], 0, -28, 0)
    set_rot(joints["cape"], 0, 13, 0)


def pose_walk0(joints):
    # Contato: perna direita à frente (+Y), esquerda atrás (-Y), braços opostos
    reset_pose(joints)
    joints["root"].location.z = 0.60
    set_rot(joints["torso"], 0, 6, 6)
    set_rot(joints["head"], 0, -5, -4)
    set_rot(joints["hiR"], 28, 0, 0)
    set_rot(joints["knR"], 0, -18, 0)
    set_rot(joints["hiL"], -26, 0, 0)
    set_rot(joints["knL"], 0, -32, 0)
    set_rot(joints["shR"], -24, 10, 0)
    set_rot(joints["elR"], 0, -25, 0)
    set_rot(joints["shL"], 24, 10, 0)
    set_rot(joints["elL"], 0, -25, 0)
    set_rot(joints["cape"], 0, 18, -4)


def pose_walk1(joints):
    # Passagem: apoio na perna direita, esquerda elevada
    reset_pose(joints)
    joints["root"].location.z = 0.64
    set_rot(joints["torso"], 0, 4, 0)
    set_rot(joints["head"], 0, -3, 0)
    set_rot(joints["hiR"], -4, 0, 0)
    set_rot(joints["knR"], 0, -8, 0)
    set_rot(joints["hiL"], 14, 0, 0)
    set_rot(joints["knL"], 0, -55, 0)
    set_rot(joints["shR"], 4, 8, 0)
    set_rot(joints["elR"], 0, -20, 0)
    set_rot(joints["shL"], -4, 8, 0)
    set_rot(joints["elL"], 0, -20, 0)
    set_rot(joints["cape"], 0, 14, 0)


def pose_walk2(joints):
    # Contato oposto: perna esquerda à frente, direita atrás
    reset_pose(joints)
    joints["root"].location.z = 0.60
    set_rot(joints["torso"], 0, 6, -6)
    set_rot(joints["head"], 0, -5, 4)
    set_rot(joints["hiL"], 28, 0, 0)
    set_rot(joints["knL"], 0, -18, 0)
    set_rot(joints["hiR"], -26, 0, 0)
    set_rot(joints["knR"], 0, -32, 0)
    set_rot(joints["shL"], -24, 10, 0)
    set_rot(joints["elL"], 0, -25, 0)
    set_rot(joints["shR"], 24, 10, 0)
    set_rot(joints["elR"], 0, -25, 0)
    set_rot(joints["cape"], 0, 18, 4)


def pose_walk3(joints):
    # Passagem oposta: apoio na esquerda, direita elevada
    reset_pose(joints)
    joints["root"].location.z = 0.64
    set_rot(joints["torso"], 0, 4, 0)
    set_rot(joints["head"], 0, -3, 0)
    set_rot(joints["hiL"], -4, 0, 0)
    set_rot(joints["knL"], 0, -8, 0)
    set_rot(joints["hiR"], 14, 0, 0)
    set_rot(joints["knR"], 0, -55, 0)
    set_rot(joints["shL"], 4, 8, 0)
    set_rot(joints["elL"], 0, -20, 0)
    set_rot(joints["shR"], -4, 8, 0)
    set_rot(joints["elR"], 0, -20, 0)
    set_rot(joints["cape"], 0, 14, 0)


def pose_hurt(joints):
    # Tronco e cabeça para trás (-Y na inclinação para trás), braços erguidos de surpresa
    reset_pose(joints)
    joints["root"].location = Vector((-0.05, 0.0, 0.60))
    set_rot(joints["torso"], 16, 0, 0)
    set_rot(joints["head"], 14, -8, 0)
    set_rot(joints["shR"], -12, -55, 10)
    set_rot(joints["elR"], 0, -35, 0)
    set_rot(joints["shL"], 12, -55, -10)
    set_rot(joints["elL"], 0, -35, 0)
    set_rot(joints["hiR"], 10, 0, 0)
    set_rot(joints["hiL"], -10, 0, 0)
    set_rot(joints["cape"], 0, 22, 0)


def pose_die0(joints):
    # De joelhos, cabeça baixa
    reset_pose(joints)
    joints["root"].location = Vector((0.0, 0.0, 0.42))
    set_rot(joints["torso"], 0, 16, 0)
    set_rot(joints["head"], 0, 22, 0)
    set_rot(joints["hiR"], 18, 0, 0)
    set_rot(joints["knR"], 0, -95, 0)
    set_rot(joints["hiL"], -18, 0, 0)
    set_rot(joints["knL"], 0, -95, 0)
    set_rot(joints["shR"], -8, 25, 0)
    set_rot(joints["elR"], 0, -35, 0)
    set_rot(joints["shL"], 8, 25, 0)
    set_rot(joints["elL"], 0, -35, 0)
    set_rot(joints["cape"], 0, 20, 0)


def pose_die1(joints):
    # Deitado de lado no chão, bem dentro do enquadramento ortográfico
    reset_pose(joints)
    joints["root"].location = Vector((-0.25, 0.0, 0.24))
    set_rot(joints["root"], 0, -82, 0)
    set_rot(joints["torso"], 0, -8, 0)
    set_rot(joints["head"], 0, -10, 0)
    set_rot(joints["hiR"], 12, -8, 0)
    set_rot(joints["hiL"], -14, -12, 0)
    set_rot(joints["shR"], -15, -20, 0)
    set_rot(joints["shL"], 15, -25, 0)
    set_rot(joints["cape"], 0, 10, 0)


def pose_corte0(joints):
    # Antecipação: arma erguida atrás da cabeça, torso gira
    reset_pose(joints)
    joints["root"].location.z = 0.60
    set_rot(joints["torso"], 0, -8, -28)
    set_rot(joints["head"], 0, 0, 18)
    set_rot(joints["shR"], -15, -115, 10)
    set_rot(joints["elR"], 0, -25, 0)
    set_rot(joints["haR"], 0, -20, 0)
    set_rot(joints["shL"], 18, 20, 0)
    set_rot(joints["elL"], 0, -30, 0)
    set_rot(joints["hiR"], 16, 0, 0)
    set_rot(joints["hiL"], -18, 0, 0)
    set_rot(joints["cape"], 0, 20, -18)


def pose_corte1(joints):
    # Golpe diagonal no meio do movimento
    reset_pose(joints)
    joints["root"].location = Vector((0.04, 0.0, 0.60))
    set_rot(joints["torso"], 0, 14, 12)
    set_rot(joints["head"], 0, -6, -8)
    set_rot(joints["shR"], -35, -35, 25)
    set_rot(joints["elR"], 0, -12, 0)
    set_rot(joints["shL"], 10, 25, 0)
    set_rot(joints["hiR"], 22, 0, 0)
    set_rot(joints["hiL"], -22, 0, 0)
    set_rot(joints["cape"], 0, 25, 10)


def pose_corte2(joints):
    # Fim do golpe embaixo à frente
    reset_pose(joints)
    joints["root"].location = Vector((0.08, 0.0, 0.57))
    set_rot(joints["torso"], 0, 22, 34)
    set_rot(joints["head"], 0, -12, -20)
    set_rot(joints["shR"], -25, 38, 35)
    set_rot(joints["elR"], 0, -10, 0)
    set_rot(joints["haR"], 0, 25, 0)
    set_rot(joints["shL"], 15, -18, 0)
    set_rot(joints["hiR"], 26, 0, 0)
    set_rot(joints["knR"], 0, -20, 0)
    set_rot(joints["hiL"], -26, 0, 0)
    set_rot(joints["cape"], 0, 28, 20)


def pose_estocada0(joints):
    # Lança recua com as duas mãos
    reset_pose(joints)
    joints["root"].location = Vector((-0.05, 0.0, 0.60))
    set_rot(joints["torso"], 0, -6, -20)
    set_rot(joints["head"], 0, 2, 12)
    set_rot(joints["shR"], -10, -45, 0)
    set_rot(joints["elR"], 0, -75, 0)
    set_rot(joints["shL"], 15, -35, 0)
    set_rot(joints["elL"], 0, -65, 0)
    set_rot(joints["hiR"], 15, 0, 0)
    set_rot(joints["hiL"], -15, 0, 0)
    set_rot(joints["cape"], 0, 18, -10)


def pose_estocada1(joints):
    # Avança com o tronco
    reset_pose(joints)
    joints["root"].location = Vector((0.04, 0.0, 0.59))
    set_rot(joints["torso"], 0, 12, 8)
    set_rot(joints["head"], 0, -8, -4)
    set_rot(joints["shR"], -6, -75, 0)
    set_rot(joints["elR"], 0, -25, 0)
    set_rot(joints["shL"], 8, -65, 0)
    set_rot(joints["elL"], 0, -20, 0)
    set_rot(joints["hiR"], 22, 0, 0)
    set_rot(joints["hiL"], -22, 0, 0)
    set_rot(joints["cape"], 0, 24, 6)


def pose_estocada2(joints):
    # Braços totalmente esticados à frente, corpo inclinado
    reset_pose(joints)
    joints["root"].location = Vector((0.08, 0.0, 0.57))
    set_rot(joints["torso"], 0, 20, 14)
    set_rot(joints["head"], 0, -14, -8)
    set_rot(joints["shR"], -4, -88, 0)
    set_rot(joints["elR"], 0, -4, 0)
    set_rot(joints["shL"], 6, -84, 0)
    set_rot(joints["elL"], 0, -4, 0)
    set_rot(joints["hiR"], 28, 0, 0)
    set_rot(joints["knR"], 0, -18, 0)
    set_rot(joints["hiL"], -26, 0, 0)
    set_rot(joints["cape"], 0, 28, 8)


def pose_arco0(joints):
    # Braço esquerdo esticado à frente segurando o arco; direito puxa até o rosto
    reset_pose(joints)
    set_rot(joints["torso"], 0, 4, 10)
    set_rot(joints["head"], 0, -2, -8)
    set_rot(joints["shL"], 6, -85, 0)
    set_rot(joints["elL"], 0, -5, 0)
    set_rot(joints["shR"], -10, -70, 0)
    set_rot(joints["elR"], 0, -75, 0)
    set_rot(joints["cape"], 0, 14, 5)


def pose_arco1(joints):
    # Segura a corda puxada
    reset_pose(joints)
    joints["root"].location.z = 0.61
    set_rot(joints["torso"], 0, 5, 14)
    set_rot(joints["head"], 0, -3, -10)
    set_rot(joints["shL"], 6, -86, 0)
    set_rot(joints["elL"], 0, -3, 0)
    set_rot(joints["shR"], -12, -78, 0)
    set_rot(joints["elR"], 0, -88, 0)
    set_rot(joints["cape"], 0, 16, 6)


def pose_arco2(joints):
    # Solta a corda (coice leve do braço direito)
    reset_pose(joints)
    set_rot(joints["torso"], 0, 6, 16)
    set_rot(joints["head"], 0, -4, -12)
    set_rot(joints["shL"], 6, -86, 0)
    set_rot(joints["elL"], 0, -3, 0)
    set_rot(joints["shR"], -14, -55, 0)
    set_rot(joints["elR"], 0, -45, 0)
    set_rot(joints["cape"], 0, 18, 8)


def pose_magia0(joints):
    # Cajado erguido acima da cabeça; mão esquerda aberta
    reset_pose(joints)
    joints["root"].location.z = 0.63
    set_rot(joints["torso"], 0, -6, 0)
    set_rot(joints["head"], 0, -12, 0)
    set_rot(joints["shR"], -8, -145, 0)
    set_rot(joints["elR"], 0, -15, 0)
    set_rot(joints["shL"], 14, -55, 0)
    set_rot(joints["elL"], 0, -25, 0)
    set_rot(joints["cape"], 0, 16, 0)


def pose_magia1(joints):
    # Cajado descendo
    reset_pose(joints)
    joints["root"].location.z = 0.60
    set_rot(joints["torso"], 0, 6, 8)
    set_rot(joints["head"], 0, -6, -4)
    set_rot(joints["shR"], -8, -105, 0)
    set_rot(joints["elR"], 0, -18, 0)
    set_rot(joints["shL"], 12, -70, 0)
    set_rot(joints["elL"], 0, -15, 0)
    set_rot(joints["cape"], 0, 20, 4)


def pose_magia2(joints):
    # Cajado apontado à frente; mão livre aberta
    reset_pose(joints)
    joints["root"].location = Vector((0.04, 0.0, 0.59))
    set_rot(joints["torso"], 0, 12, 12)
    set_rot(joints["head"], 0, -8, -8)
    set_rot(joints["shR"], -8, -85, 0)
    set_rot(joints["elR"], 0, -6, 0)
    set_rot(joints["shL"], 10, -78, 0)
    set_rot(joints["elL"], 0, -8, 0)
    set_rot(joints["cape"], 0, 22, 6)


POSE_FUNCS = {
    "idle0": pose_idle0,
    "idle1": pose_idle1,
    "walk0": pose_walk0,
    "walk1": pose_walk1,
    "walk2": pose_walk2,
    "walk3": pose_walk3,
    "hurt": pose_hurt,
    "die0": pose_die0,
    "die1": pose_die1,
    "corte0": pose_corte0,
    "corte1": pose_corte1,
    "corte2": pose_corte2,
    "estocada0": pose_estocada0,
    "estocada1": pose_estocada1,
    "estocada2": pose_estocada2,
    "arco0": pose_arco0,
    "arco1": pose_arco1,
    "arco2": pose_arco2,
    "magia0": pose_magia0,
    "magia1": pose_magia1,
    "magia2": pose_magia2,
}


# ==============================================================================
# CÂMERA, LUZ, RENDER E LOOP DE CAMADAS
# ==============================================================================

def setup_camera_and_light():
    """Configura câmera ortográfica 3/4 de cima e luz solar na direção pedida."""
    col = ensure_collection("Scene_Setup")

    # Câmera
    cam_data = bpy.data.cameras.new("OrthoCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ORTHO_SCALE
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0

    cam_obj = bpy.data.objects.new("OrthoCam", cam_data)
    col.objects.link(cam_obj)

    cam_pos = CAM_TARGET + CAM_DIR * 10.0
    cam_obj.location = cam_pos
    direction = CAM_TARGET - cam_pos
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam_obj

    # Luz solar
    sun_data = bpy.data.lights.new("SunLight", type="SUN")
    sun_data.energy = 2.5
    sun_obj = bpy.data.objects.new("SunLight", sun_data)
    col.objects.link(sun_obj)
    # Em Blender, a luz SUN aponta no eixo local -Z; alinhamos -Z com LIGHT_DIR
    sun_obj.rotation_euler = (-LIGHT_DIR).to_track_quat("-Z", "Y").to_euler()


def configure_render():
    """Configura Eevee, resolução, transparência, Standard e Freestyle."""
    scene = bpy.context.scene
    for engine_name in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            scene.render.engine = engine_name
            break
        except TypeError:
            continue

    scene.render.resolution_x = RENDER_W
    scene.render.resolution_y = RENDER_H
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    # Color management Standard
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.0

    # Freestyle: cor #16101c, espessura 1.6
    scene.render.use_freestyle = True
    view_layer = scene.view_layers[0]
    view_layer.use_freestyle = True
    fs_settings = view_layer.freestyle_settings
    if len(fs_settings.linesets) == 0:
        fs_settings.linesets.new("HeroOutline")
    lineset = fs_settings.linesets[0]
    lineset.select_silhouette = True
    lineset.select_crease = True
    lineset.select_border = True
    lineset.select_edge_mark = False

    linestyle = lineset.linestyle
    linestyle.color = (0x16 / 255.0, 0x10 / 255.0, 0x1C / 255.0)
    linestyle.thickness = 1.6


def set_layer_visibility_and_holdout(target_layer):
    """Mostra apenas target_layer + base; marca base como holdout quando target_layer != 'base'."""
    base_col = bpy.data.collections.get("Layer_base")
    base_objs = set(base_col.objects) if base_col else set()

    for layer_name in ALL_LAYERS:
        col = bpy.data.collections.get(f"Layer_{layer_name}")
        if not col:
            continue
        is_visible = (layer_name == "base") or (layer_name == target_layer)
        col.hide_render = not is_visible
        col.hide_viewport = not is_visible

        for obj in col.objects:
            obj.hide_render = not is_visible
            obj.hide_viewport = not is_visible
            if obj in base_objs:
                obj.is_holdout = (target_layer != "base")
            else:
                obj.is_holdout = False


def parse_cli_args(argv):
    """Lê argumentos opcionais após '--': pasta, camadas e quadros."""
    if "--" not in argv:
        raise ValueError("Informe a pasta de saída após '--'. Ex: -- ./out")
    args = argv[argv.index("--") + 1 :]
    if len(args) < 1 or not args[0].strip():
        raise ValueError("Pasta de saída inválida após '--'.")

    out_dir = args[0].strip()

    if len(args) >= 2 and args[1].strip():
        layers = [x.strip() for x in args[1].split(",") if x.strip()]
    else:
        layers = list(ALL_LAYERS)

    if len(args) >= 3 and args[2].strip():
        frames = [x.strip() for x in args[2].split(",") if x.strip()]
    else:
        frames = list(ALL_FRAMES)

    for lyr in layers:
        if lyr not in ALL_LAYERS:
            raise ValueError(f"Camada desconhecida: '{lyr}'")
    for frm in frames:
        if frm not in POSE_FUNCS:
            raise ValueError(f"Quadro desconhecido: '{frm}'")

    return out_dir, layers, frames


def main():
    out_dir, layers, frames = parse_cli_args(sys.argv)

    clear_scene()
    configure_render()
    setup_camera_and_light()
    joints = build_skeleton()
    build_character_and_pieces(joints)

    scene = bpy.context.scene
    for lyr in layers:
        set_layer_visibility_and_holdout(lyr)
        lyr_dir = os.path.join(out_dir, lyr)
        os.makedirs(lyr_dir, exist_ok=True)

        for frm in frames:
            POSE_FUNCS[frm](joints)
            bpy.context.view_layer.update()
            scene.render.filepath = os.path.join(lyr_dir, f"{frm}.png")
            bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
