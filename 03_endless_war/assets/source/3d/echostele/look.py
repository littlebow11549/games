exec(open('/tmp/claude-0/s/475839374800/scratchpad/stele/build.py').read())
def studio(cam=((1.7,-4.4,3.1),(0,0,1.2)),res=(700,900),spp=24,out='look.png'):
    sc.render.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=True;sc.render.resolution_x,sc.render.resolution_y=res;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.07,.075,.19,1);w.node_tree.nodes['Background'].inputs[1].default_value=1.3
    for loc,e,c,s in(((-3,-4,5),420,(1,.86,.72),2),((3.5,2,3.5),420,(.55,.5,1),1.5),((2.5,-3,1),70,(.6,.4,1),1)):
        l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=c;l.size=s;o=bpy.data.objects.new('l',l);o.location=loc;o.rotation_euler=(Vector((0,0,1.2))-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
    bm=bmesh.new();bmesh.ops.create_grid(bm,x_segments=1,y_segments=1,size=8);m=bpy.data.materials.new('f');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.05,.05,.12,1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.3;MAT['f']=m;mesh('floor',bm,'f')
    c=bpy.data.cameras.new('c');c.lens=50;o=bpy.data.objects.new('c',c);o.location=cam[0];o.rotation_euler=(Vector(cam[1])-Vector(cam[0])).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);sc.camera=o;sc.render.filepath=D+out;bpy.ops.render.render(write_still=True)
if __name__=='__main__':studio()
