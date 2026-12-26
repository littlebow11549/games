"""Offline check of final GLB bytes, no project code or source geometry needed.
python3 check.py a.glb b.glb ... > audit.jsonl (requires numpy, scipy).
Samples authored keys and 50% shortest-arc SLERP midpoints. All distances in GLB
units. Extrema include accessories. Edge strain is relative to the unposed mesh.
Jaw motion compares the lower muzzle under the authored rotation with the same
pose and that rotation cancelled. A positive value proves actual skin motion,
not facial fidelity. Contact minima cannot exclude intersections between samples.
"""
from pathlib import Path
import numpy as np
import json, sys, hashlib, struct
from scipy.spatial.transform import Rotation


def load(path):
    b = Path(path).read_bytes()
    magic, ver, full, n, tag = struct.unpack_from('<4s4I', b)
    assert magic == b'glTF' and ver == 2 and full == len(b) and tag == 0x4E4F534A
    d = json.loads(b[20:20+n])
    length, tag = struct.unpack_from('<II', b, 20+n)
    assert tag == 0x004E4942 and length + 28 + n == full
    def access(index):
        a = d['accessors'][index]
        v = d['bufferViews'][a['bufferView']]
        fmt = {5121:'u1', 5123:'<u2', 5125:'<u4', 5126:'<f4'}[a['componentType']]
        cols = {'VEC2':2, 'VEC3':3, 'VEC4':4, 'MAT4':16, 'SCALAR':1}[a['type']]
        off = 28+n+v.get('byteOffset',0)+a.get('byteOffset',0)
        assert 'byteStride' not in v and 'sparse' not in a
        r = np.frombuffer(b, dtype=fmt, count=a['count']*cols, offset=off).reshape((-1,cols))
        assert np.isfinite(r).all()
        return r
    return d, access, hashlib.sha256(b).hexdigest()


def audit(path):
    d,get,digest = load(path)
    nodes = d['nodes']
    skin, = d['skins']
    ibm = get(skin['inverseBindMatrices']).reshape(-1,4,4).transpose((0,2,1))
    bones = skin['joints']
    names = [nodes[i]['name'] for i in bones]
    jaw = [i for i,k in enumerate(names) if 'jaw' in k.lower() or 'mandible' in k.lower()]
    par = np.full(len(nodes), -1)
    for i,node in enumerate(nodes):
        for child in node.get('children',[]):
            assert child > i
            par[child] = i
    tri = 0
    extras = []
    for i,node in enumerate(nodes):
        if 'mesh' not in node: continue
        for prim in d['meshes'][node['mesh']]['primitives']:
            attrs = prim['attributes']
            f = get(prim['indices']).reshape(-1,3)
            p = get(attrs['POSITION'])
            assert f.max() < len(p)
            tri += len(f)
            if 'skin' in node:
                rest,faces = p,f
                joints,weights = get(attrs['JOINTS_0']), get(attrs['WEIGHTS_0'])
                assert joints.max() < len(bones) and weights.min()>=0
                assert np.max(abs(weights.sum(axis=1)-1)) < 1.e-5
            else:
                extras.append((i,p))
    # UV seam duplicates do not increase the geometric edge count.
    points,unique,reverse = np.unique(rest,axis=0,return_index=True,return_inverse=True)
    f = reverse.ravel()[faces]
    edges = np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1),axis=0)
    lengths = lambda v: np.sqrt(np.sum((v[edges[:,0]]-v[edges[:,1]])**2,axis=1))
    initial = lengths(points)
    assert initial.min() > 0
    parts=[]
    for i,k in enumerate(names):
        loc,channel = np.where((joints==i) & (weights>0))
        parts.append((i,loc,weights[loc,channel,None]))
    lower = np.isin(joints,jaw) & (weights>.01)
    nonlip = ~lower[unique].any(1)[edges].any(1)
    feet=[i for i,k in enumerate(names) if k.lower().startswith(('hoof','paw'))]
    sole=(np.isin(joints,feet) & (weights>.5)).any(1)
    trs = np.array([n.get('translation',[0,0,0]) for n in nodes],float)
    rots = np.array([n.get('rotation',[0,0,0,1]) for n in nodes],float)
    assert all('scale' not in n and 'matrix' not in n for n in nodes)
    def compute(t,q):
        m = np.broadcast_to(np.eye(4),(len(nodes),4,4)).copy()
        m[:,:3,:3] = Rotation.from_quat(q).as_matrix()
        m[:,:3,3] = t
        for i,j in enumerate(par):
            if j>=0: m[i] = m[j] @ m[i]
        return m
    bind = compute(trs,rots)[bones] @ ibm
    assert np.max(abs(bind - np.eye(4))) < 1e-5
    one = dict(asset=Path(path).name,sha256=digest,triangles=tri,bones=len(bones),
               lower_muzzle_vertices=int(lower[unique].any(1).sum()),jaw_joints=len(jaw),clips={})
    neutral=None
    for a in sorted(d['animations'],key=lambda m:m['name']!='idle'):
        name = a['name']
        inputs = {s['input'] for s in a['samplers']}
        assert len(inputs)==1
        time = get(next(iter(inputs))).ravel()
        assert np.all(np.diff(time)>0)
        count = len(time)*2-1
        keys = {'translation':np.tile(trs,(count,1,1)),'rotation':np.tile(rots,(count,1,1))}
        for ch in a['channels']:
            sam = a['samplers'][ch['sampler']]
            assert sam.get('interpolation','LINEAR')=='LINEAR'
            key,idx = ch['target']['path'],ch['target']['node']
            values = get(sam['output']).astype(float)
            keys[key][::2,idx] = values
            pairs = values[1:].copy()
            if key=='rotation':
                pairs[(values[:-1]*pairs).sum(1)<0]*=-1
            keys[key][1::2,idx] = .5*(values[:-1]+pairs)
        absolute = []
        contact=[]
        for j,(t,q) in enumerate(zip(keys['translation'],keys['rotation'])):
            mat = compute(t,q)
            posed = mat[bones] @ ibm
            v = np.zeros_like(rest,dtype=float)
            jaw_delta = 0.
            for i,loc,w in parts:
                if not len(loc): continue
                p = rest[loc] @ posed[i,:3,:3].T + posed[i,:3,3]
                v[loc] += w * p
                if i in jaw:
                    shut = posed[bones.index(par[bones[i]])]
                    dp = w*(p-(rest[loc]@shut[:3,:3].T+shut[:3,3]))
                    jaw_delta=max(jaw_delta,np.linalg.norm(dp,axis=1).max())
            allv = np.concatenate([v]+[p@mat[i,:3,:3].T+mat[i,:3,3] for i,p in extras])
            assert np.isfinite(allv).all()
            if j==0:
                start=allv
                if name=='idle':neutral=allv
            if sole.any(): contact.append(v[sole,1].min())
            strain = lengths(v[unique])/initial
            absolute.append([allv[:,1].min(),jaw_delta,strain.max(),strain[nonlip].max(),
                             np.percentile(strain,99),np.linalg.norm(allv-start,axis=1).max(),
                             np.linalg.norm(v[unique][reverse.ravel()]-v,axis=1).max()])
        data = np.asarray(absolute)
        err=lambda x,y:np.linalg.norm(x-y,axis=1).max()
        rec=dict(samples=count,key_floor_min=data[::2,0].min(),sample_floor_min=data[:,0].min(),
                 max_floor_clearance=data[:,0].max(),jaw_excursion=np.ptp(data[:,1]),
                 peak_stretch=data[:,2].max(),peak_nonlip_stretch=data[:,3].max(),
                 worst_p99_stretch=data[:,4].max(),motion=data[:,5].max(),max_uv_crack=data[:,6].max(),
                 seam_gap=err(start,allv),from_idle=err(start,neutral),to_idle=err(allv,neutral))
        if contact:
            rec.update(sole_min=min(contact),sole_max=max(contact))
        one['clips'][name]={k:round(float(t),7) if k!='samples' else t for k,t in rec.items()}
    assert set(one['clips']) == set('idle move attack skill hit death'.split())
    return one

if __name__=='__main__':
    for path in sys.argv[1:]:
        print(json.dumps(audit(path)),flush=True)
