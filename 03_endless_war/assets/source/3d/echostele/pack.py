import bpy
from PIL import Image
D='/tmp/claude-0/s/475839374800/scratchpad/stele/'
bpy.ops.wm.open_mainfile(filepath=D+'stele_uv.blend');ob=bpy.data.objects['prop_echostele']
for f in('color','emit','orm','normal'):Image.open(D+f'b_{f}.png').convert('RGB').save(D+f'b_{f}.png')
m=bpy.data.materials.new('echostele');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
def t(f,cs):
    n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(D+f'b_{f}.png');n.image.colorspace_settings.name=cs;return n.outputs[0]
L=nt.links;L.new(t('color','sRGB'),b.inputs['Base Color']);L.new(t('emit','sRGB'),b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=1
s=nt.nodes.new('ShaderNodeSeparateColor');L.new(t('orm','Non-Color'),s.inputs[0]);L.new(s.outputs[1],b.inputs['Roughness']);L.new(s.outputs[2],b.inputs['Metallic'])
n=nt.nodes.new('ShaderNodeNormalMap');L.new(t('normal','Non-Color'),n.inputs[1]);L.new(n.outputs[0],b.inputs['Normal'])
ob.data.materials.clear();ob.data.materials.append(m)
for p in ob.data.polygons:p.material_index=0
bpy.ops.object.select_all(action='DESELECT');ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=D+'prop_echostele.glb',use_selection=True,export_image_format='WEBP',export_image_quality=88)
