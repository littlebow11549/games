import sys;W=sys.argv[-1]
exec(open('/tmp/claude-0/s/475839374800/scratchpad/stele/build.py').read())
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.004,scale_to_bounds=False);bpy.ops.object.mode_set(mode='OBJECT')
# front of the stele earns more texels than its back and base
uv=ob.data.uv_layers.active
sc.render.engine='CYCLES';sc.cycles.samples=16 if W!='normal' else 8;sc.cycles.use_denoising=False;sc.render.bake.margin=8
im=bpy.data.images.new('b',1024,1024,alpha=False);im.colorspace_settings.name='sRGB' if W in('color','emit') else 'Non-Color'
for k,(col,ecol,r,metal) in m_nodes.items():
    nt=MAT[k].node_tree;t=nt.nodes.new('ShaderNodeTexImage');t.image=im;nt.nodes.active=t
    if W!='normal':
        e=nt.nodes.new('ShaderNodeEmission');o=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
        if W=='orm':
            c=nt.nodes.new('ShaderNodeCombineColor');c.inputs[0].default_value=1;nt.links.new(r,c.inputs[1]);c.inputs[2].default_value=metal;src=c.outputs[0]
        else:src=col if W=='color' else ecol
        if hasattr(src,'links'):nt.links.new(src,e.inputs[0])
        else:e.inputs[0].default_value=(*src,1)
        nt.links.new(e.outputs[0],o.inputs[0])
bpy.ops.object.bake(type='NORMAL' if W=='normal' else 'EMIT')
im.filepath_raw=D+f'b_{W}.png';im.file_format='PNG';im.save()
if W=='color':bpy.ops.wm.save_as_mainfile(filepath=D+'stele_uv.blend')
print('ok',W)
