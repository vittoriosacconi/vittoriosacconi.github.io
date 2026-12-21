# Arma un avatar de Microsoft Rocketbox (MIT) en un .glb con piel y clips de idle. Lo llama el troca.mjs.
# A mano (desde la raíz del proyecto):
#   <blender> --background --factory-startup --python fonte/avatar/monta.py -- <pasta> <saida.glb> nome=arquivo.fbx[:ini:fim] ...
# <pasta> tiene el .fbx del avatar (Female_Adult_NN.fbx etc.), tex/ (las .tga) y anim/ (los .fbx de animación).

import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
PASTA, SAIDA = argv[0], argv[1]
CLIPES = []
for a in argv[2:]:
    nome, resto = a.split('=', 1)
    partes = resto.split(':')
    CLIPES.append((nome, partes[0], int(partes[1]) if len(partes) > 1 else None, int(partes[2]) if len(partes) > 2 else None))

ALTURA = 1.78      # metros, de la suela a lo alto del pelo
FPS = 30
EMENDA = 20        # cuadros finales llevados de vuelta al primero (loop sin tirón)

bpy.ops.wm.read_factory_settings(use_empty=True)
cena = bpy.context.scene
cena.render.fps = FPS

# --- avatar -----------------------------------------------------------------
AVATAR = next(f for f in sorted(os.listdir(PASTA)) if f.lower().endswith('.fbx'))
bpy.ops.import_scene.fbx(filepath=os.path.join(PASTA, AVATAR))
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
malha = next(o for o in bpy.data.objects if o.type == 'MESH')
arm.name, malha.name = "Avatar", "Avatar_malha"
for o in list(bpy.data.objects):
    if o.type == 'EMPTY':
        bpy.data.objects.remove(o)
if arm.animation_data:
    arm.animation_data.action = None
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
arm.data.pose_position = 'POSE'

# --- materiales ---------------------------------------------------------------
TEX = os.path.join(PASTA, 'tex')

def img(nome, cor=True):
    i = bpy.data.images.load(os.path.join(TEX, nome), check_existing=True)
    i.colorspace_settings.name = 'sRGB' if cor else 'Non-Color'
    return i

def rugosidade(spec_nome, saida_nome, base=0.7, ganho=0.9, minimo=0.18):
    """El specular de Rocketbox (gris, casi negro) se vuelve rugosidad: brillo alto = liso."""
    s = img(spec_nome, False)
    px = np.array(s.pixels[:], dtype=np.float32).reshape(-1, 4)
    r = np.clip(base - px[:, 0] * ganho, minimo, base)
    out = np.stack([r, r, r, np.ones_like(r)], 1)
    novo = bpy.data.images.new(saida_nome, s.size[0], s.size[1], alpha=False, float_buffer=False)
    novo.colorspace_settings.name = 'Non-Color'
    novo.pixels.foreach_set(out.ravel())
    novo.filepath_raw = os.path.join(bpy.app.tempdir, saida_nome + '.png')
    novo.file_format = 'PNG'
    novo.save()
    return novo

def material(nome, cor, normal=None, rug=None, mascara=False):
    m = bpy.data.materials.new(nome)
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    nt.links.new(bsdf.outputs[0], out.inputs[0])
    bsdf.inputs['Metallic'].default_value = 0.0
    bsdf.inputs['Specular IOR Level'].default_value = 0.5
    tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = cor
    nt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
    if normal:
        tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = normal
        nm = nt.nodes.new('ShaderNodeNormalMap')
        nt.links.new(tn.outputs['Color'], nm.inputs['Color'])
        nt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    if rug:
        tr = nt.nodes.new('ShaderNodeTexImage'); tr.image = rug
        nt.links.new(tr.outputs['Color'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = 0.65
    if mascara:
        # alpha > 0.5: el exportador de glTF lo reconoce como alphaMode MASK, corte 0.5
        gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'
        gt.inputs[1].default_value = 0.5
        nt.links.new(tc.outputs['Alpha'], gt.inputs[0])
        nt.links.new(gt.outputs[0], bsdf.inputs['Alpha'])
        m.use_backface_culling = False
    else:
        m.use_backface_culling = True
    return m

# los slots de Rocketbox se llaman <prefixo>_body, <prefixo>_head y, cuando hay pelo en tarjetas, <prefixo>_opacity
mats = {}
for nome in {m.name for m in malha.data.materials}:
    pre, parte = nome.rsplit('_', 1)
    if parte == 'body':
        mats[nome] = material('corpo', img(f'{pre}_body_color.tga'), img(f'{pre}_body_normal.tga', False),
                              rugosidade(f'{pre}_body_specular.tga', f'{pre}_body_rough', 0.72, 0.8, 0.45))
    elif parte == 'head':
        mats[nome] = material('cabeca', img(f'{pre}_head_color.tga'), img(f'{pre}_head_normal.tga', False),
                              rugosidade(f'{pre}_head_specular.tga', f'{pre}_head_rough', 0.68, 0.6, 0.18))
    elif parte == 'opacity':
        mats[nome] = material('cabelo', img(f'{pre}_opacity_color.tga'), mascara=True)
print('AVATAR', AVATAR, 'materiales', sorted(mats))
for i, m in enumerate(malha.data.materials):
    malha.data.materials[i] = mats[m.name]

# --- animaciones: rotación de cada hueso en el espacio del mundo (las poses de reposo difieren) ---
def bake_clipe(nome, arquivo, ini, fim):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.fbx(filepath=os.path.join(PASTA, 'anim', arquivo))
    novos = [o for o in bpy.data.objects if o not in antes]
    fonte = next(o for o in novos if o.type == 'ARMATURE')
    fonte.matrix_world = arm.matrix_world.copy()
    a0, a1 = map(int, fonte.animation_data.action.frame_range)
    ini = ini or a0
    fim = fim or a1
    for pb in arm.pose.bones:
        if pb.name not in fonte.pose.bones:
            continue
        c = pb.constraints.new('COPY_ROTATION')
        c.target, c.subtarget = fonte, pb.name
        c.target_space = c.owner_space = 'WORLD'
        if pb.name == 'Bip01 Pelvis':
            c2 = pb.constraints.new('COPY_LOCATION')
            c2.target, c2.subtarget = fonte, pb.name
            c2.target_space = c2.owner_space = 'WORLD'
    bpy.ops.object.select_all(action='DESELECT')
    arm.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    bpy.ops.pose.select_all(action='SELECT')
    bpy.ops.nla.bake(frame_start=ini, frame_end=fim, only_selected=False, visual_keying=True,
                     clear_constraints=True, use_current_action=False, bake_types={'POSE'})
    bpy.ops.object.mode_set(mode='OBJECT')
    acao = arm.animation_data.action
    acao.name = nome
    arm.animation_data.action = None
    for o in novos:
        bpy.data.objects.remove(o)
    return acao, ini, fim

def curvas(acao):
    if hasattr(acao, 'fcurves') and len(getattr(acao, 'fcurves', [])):
        return list(acao.fcurves)
    out = []
    for camada in acao.layers:
        for faixa in camada.strips:
            for cb in faixa.channelbags:
                out += list(cb.fcurves)
    return out

def emenda(acao, ini, fim):
    """Desplaza el tramo final para que el último cuadro vuelva exactamente al primero."""
    n = min(EMENDA, (fim - ini) // 3)
    pior = 0.0
    for fc in curvas(acao):
        kps = fc.keyframe_points
        if len(kps) < 2:
            continue
        v0, v1 = kps[0].co[1], kps[-1].co[1]
        d = v0 - v1
        pior = max(pior, abs(d))
        for kp in kps:
            t = (kp.co[0] - (fim - n)) / n
            if t <= 0:
                continue
            w = t * t * (3 - 2 * t)
            kp.co[1] += d * w
            kp.handle_left[1] += d * w
            kp.handle_right[1] += d * w
            kp.interpolation = 'LINEAR'
        fc.update()
    return pior

for nome, arquivo, ini, fim in CLIPES:
    acao, ini, fim = bake_clipe(nome, arquivo, ini, fim)
    # empieza en el cuadro 0
    for fc in curvas(acao):
        for kp in fc.keyframe_points:
            kp.co[0] -= ini; kp.handle_left[0] -= ini; kp.handle_right[0] -= ini
    pior = emenda(acao, 0, fim - ini)
    print(f'CLIPE {nome}: {arquivo} cuadros {ini}-{fim} ({(fim - ini) / FPS:.2f} s), mayor salto corregido {pior:.4f}')
    acao.use_fake_user = True

# --- escala, suelo y frente (pose del 1.er cuadro del 1.er clip) ------------------------
arm.animation_data_create()
primeira = bpy.data.actions[CLIPES[0][0]]
arm.animation_data.action = primeira
if hasattr(arm.animation_data, 'action_slot') and primeira.slots:
    arm.animation_data.action_slot = primeira.slots[0]
cena.frame_set(0)

def caixa():
    dg = bpy.context.evaluated_depsgraph_get()
    ev = malha.evaluated_get(dg)
    me = ev.to_mesh()
    co = np.array([(ev.matrix_world @ v.co)[:] for v in me.vertices])
    ev.to_mesh_clear()
    return co.min(0), co.max(0)

def osso(n):
    return arm.matrix_world @ arm.pose.bones[n].head

# frente: del centro de la cabeza a la nariz, en el plano del suelo; girar hacia −Y de Blender (= +Z en glTF)
f = osso('Bip01 MNose') - osso('Bip01 Head'); f.z = 0
ang = math.atan2(f.x, -f.y)
arm.matrix_world = Matrix.Rotation(ang, 4, 'Z') @ arm.matrix_world
cena.frame_set(0)
lo, hi = caixa()
k = ALTURA / (hi[2] - lo[2])
arm.matrix_world = Matrix.Scale(k, 4) @ arm.matrix_world
cena.frame_set(0)
lo, hi = caixa()
pe = (osso('Bip01 L Foot') + osso('Bip01 R Foot') + osso('Bip01 L Toe0') + osso('Bip01 R Toe0')) / 4
arm.location -= Vector((pe.x, pe.y, lo[2]))
cena.frame_set(0)
lo, hi = caixa()
f = osso('Bip01 MNose') - osso('Bip01 Head')
print(f'ALTURA {hi[2] - lo[2]:.3f} m, pies en z {lo[2]:.4f}, frente {tuple(round(x, 3) for x in f.normalized())}, escala {k:.4f}')

# --- NLA: una pista por clip (el nombre se vuelve el nombre de la animación en glTF) -----
arm.animation_data.action = None
for nome, *_ in CLIPES:
    tr = arm.animation_data.nla_tracks.new()
    tr.name = nome
    tr.strips.new(nome, 0, bpy.data.actions[nome])
    tr.mute = False

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(
    filepath=SAIDA, export_format='GLB', export_yup=True,
    export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=True,
    export_frame_step=1, export_skins=True, export_def_bones=False,
    export_image_format='AUTO', export_materials='EXPORT', export_apply=False,
    export_cameras=False, export_lights=False,
)
print('SALVO', SAIDA)
