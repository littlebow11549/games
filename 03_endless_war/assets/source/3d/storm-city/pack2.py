import sys,os
from lib import *
src,name,k=sys.argv[1],sys.argv[2],float(sys.argv[3]);pre=sys.argv[4]
bpy.ops.wm.open_mainfile(filepath=src+('.blend' if src.endswith(name) else '/stele_uv.blend'));ob=bpy.data.objects[name];fold=os.path.dirname(src+'x') if pre!='b' else src
for f,s in(('color',1024),('emit',512),('normal',512)):Image.open(f'{fold}/{pre}_{f}.png').convert('RGB').resize((s,s),Image.LANCZOS).save(D+f'p_{name}_{f}.png')
m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];L=nt.links
def t(f,cs):
    n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(D+f'p_{name}_{f}.png');n.image.colorspace_settings.name=cs;return n.outputs[0]
L.new(t('color','sRGB'),b.inputs['Base Color']);L.new(t('emit','sRGB'),b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1;b.inputs['Roughness'].default_value=.46;b.inputs['Metallic'].default_value=0
n=nt.nodes.new('ShaderNodeNormalMap');L.new(t('normal','Non-Color'),n.inputs[1]);L.new(n.outputs[0],b.inputs['Normal'])
ob.data.materials.clear();ob.data.materials.append(m)
for p in ob.data.polygons:p.material_index=0
if len(ob.data.uv_layers)>1:
    for q in[q.name for q in ob.data.uv_layers if q.name!='bake']:ob.data.uv_layers.remove(ob.data.uv_layers[q])
ob.data.transform(Matrix.Scale(k,4));bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);O=f'/home/user/games/03_endless_war/assets/runtime/models/{name}.glb'
O=D+name+'.glb';bpy.ops.export_scene.gltf(filepath=O,use_selection=True,export_image_format='WEBP',export_image_quality=86);print('glb',name,os.path.getsize(O),len(ob.data.vertices))
