"""Split closed costume panels before skinning. No changes to source masters.
Use manifold3d 4 for closed cuts and NumPy for exact geometric seam keys.
"""
from pathlib import Path
import sys
import numpy as np
work = Path(sys.argv[1])
sys.path.insert(0,str(work/'build'))
import manifold3d as m

def solid(file):
    with file.open('rb') as f:
        n,count = np.fromfile(f,'<u4',count=2)
        v = np.fromfile(f,'<f4',count=8*n).reshape(-1,8)
        t = np.fromfile(f,'<u4',count=count).reshape(-1,3)
    # glTF UV islands split vertices. Merge the exact position only and
    # keep the attributes on each triangle corner, including at the cut.
    _,idx,inv = np.unique(v[:,:3],axis=0,return_index=True,return_inverse=True)
    to = idx[inv.reshape(-1)]
    origin = np.flatnonzero(to!=np.arange(len(v))).astype('u4')
    return m.Manifold(m.Mesh(v,t,origin,to[origin].astype('u4'))).as_original()

def box(x0,x1,y0,y1,z0,z1):
    return m.Manifold.cube((x1-x0,y1-y0,z1-z0)).translate((x0,y0,z0))

def panels(id,body):
    if id in ('psy','armor','pilot'):
        # The two trouser legs touch on the original T-poses, especially
        # the baggy cargos. A real in-seam keeps the kick from pulling a
        # web of stretched polygons along with the boot.
        height={'psy':.453,'armor':.431,'pilot':.431}[id]
        body=body-box(-.0025,.0025,-.1,height,-.4,.4)
    if id in ('angel','blade'):
        # Ankle cuffs are separate, closed solids. Otherwise the folded
        # garment and the heels can drag each other through the sword.
        if id=='blade':
            shoe=box(-.071,.071,-.012,.245,-.042,.054)+box(-.074,.074,-.01,.077,-.053,.114)
        else:
            shoe=box(-.047,.047,-.012,.136,.019,.084)+box(-.044,.044,-.012,.037,.044,.165)
        boots,body=body.split(shoe)
        if id=='blade':
            # Remove the remaining pair of fused trouser columns from
            # inside the robe. They would otherwise be blown backwards
            # with the train and appear to be a second pair of legs.
            body=body-box(-.075,.075,.178,.404,-.044,.058)
        halves=boots.split(box(0,.5,-.03,.48,-.2,.2))
        for side,part in enumerate(halves):
            yield part,4 if side==0 else -4
    if id=='angel':
        # Decimated halo fragments are replaced by an unbroken, slim ring.
        pieces=[p for p in body.decompose() if p.bounding_box()[1]<.974]
        body=m.Manifold.batch_boolean(pieces,m.OpType.Add)
        # Feathered mantle lies behind the upper arms. Separate it from
        # the sheer front drapery and from the curls down the spine.
        for s in (-1,1):
            x0,x1=sorted([.108*s,.31*s])
            wing,body=body.split(box(x0,x1,.291,.96,-.26,-.026))
            yield wing,s*1
            x0,x1=sorted([.151*s,.333*s])
            silk,body=body.split(box(x0,x1,.204,.742,-.026,.12))
            yield silk,s*2
    if id=='blade':
        # Distinct closed back locks. Follow the air gap between the hair
        # and collar in a profile of the actual master. A welded costume
        # must not stretch out behind the head as the ponytail streams.
        edge=([(.49,-.058),(.558,-.039),(.64,-.029),(.707,-.035),(.765,-.05),(.834,-.038),(.865,-.026)]
              if id=='blade' else
              [(.433,-.076),(.525,-.063),(.596,-.047),(.68,-.05),(.755,-.049),(.846,-.041)])
        w=.089 if id=='blade' else .105
        contour=[(edge[0][0],-.21),(edge[-1][0],-.21),*edge[::-1]]
        cutter=m.CrossSection([contour]).extrude(2*w).transform(((0.,0.,1.,-w),(1.,0.,0.,0.),(0.,1.,0.,0.)))
        locks,body=body.split(cutter)
        yield locks,3
    yield body,0

def finish(shape,part,id):
    if shape.num_tri()==0:
        raise ValueError('empty part')
    raw=shape.to_mesh()
    v=raw.vert_properties.copy()
    f=raw.tri_verts.copy()
    # New faces have no source texels. Line them with a small patch of
    # the matching inner fabric. Never interpolate UVs between islands.
    empty=np.linalg.norm(v[:,3:6],axis=1)<.01
    if empty.any():
        a,b,c=v[f,0:3].transpose(1,0,2)
        normals=np.cross(b-a,c-a)
        n=np.zeros_like(v[:,:3])
        for k in range(3):
            np.add.at(n,f[:,k],normals)
        v[empty,3:6]=n[empty]
        ref=[.16,.58,-.095] if abs(part)==1 else [.225,.48,.045] if abs(part)==2 else [.048,.25,-.018]
        if abs(part)==4:ref=[.035,.069,.040]
        if part==3:ref=[.025,.666,-.074]
        elif part==0 and id in ('angel','blade'):ref=[.04,.628,-.012]
        target=v[:,:3].copy()
        target[:,0]=abs(target[:,0])
        d=np.linalg.norm(target-ref,axis=1)
        d[empty]=np.inf
        v[empty,6:8]=v[d.argmin(),6:8]
    length=np.linalg.norm(v[:,3:6],axis=1)
    v[length<1e-8,3:6]=[0,0,1]
    v[:,3:6]/=np.maximum(np.linalg.norm(v[:,3:6],axis=1)[:,None],1e-9)
    if not np.isfinite(v).all():raise ValueError('non-finite normal')
    return np.column_stack([v,np.full(len(v),part,'<f4')]),f

for id in sys.argv[2:]:
    for quality in ('low','medium','high'):
        name=id+'-'+quality
        shape=solid(work/(name+'.mesh'))
        allv,allf=[],[]
        base=0
        for piece,k in panels(id,shape):
            v,f=finish(piece,k,id)
            allv.append(v);allf.append(f+base)
            base+=len(v)
        v=np.concatenate(allv)
        f=np.concatenate(allf)
        assert len(v)<65536 and f.max()<len(v)
        print(name,len(v),len(f),[len(a) for a in allf],flush=True)
        with (work/(name+'.cut')).open('wb') as stream:
            np.array([len(v),f.size],'<u4').tofile(stream)
            v.astype('<f4').tofile(stream)
            f.astype('<u4').tofile(stream)
