from PIL import Image
import numpy as np, hashlib, json
from pathlib import Path
root=Path(__file__).parent
p=root/'delivery/components/ar115-bond'
a={f.stem:np.array(Image.open(f).convert('RGBA')) for f in p.glob('*.png')}
frame=a['meter_bond_frame'];fill=a['meter_bond_fill'];full=a['meter_bond_fill_full'];mask=a['meter_bond_track_mask']
m=mask[:,:,3]
assert len(a)==4
for k,v in a.items(): assert v.shape==(62,240,4) and not (v[:10,:,3].any() or v[-10:,:,3].any() or v[:,:10,3].any() or v[:,-10:,3].any())
assert np.array_equal(fill[:,:,3],full[:,:,3])
assert (fill[:,:,3][m==255]==255).all() and (full[:,:,3][m==255]==255).all()
assert (frame[:,:,3][m==255]==255).all()
assert (mask[:,:,:3][m==255]==255).all() and (mask[:,:,:3][m==0]==0).all()
l=lambda v: float(np.mean(np.dot(v[27:37,88:145,:3],[.2126,.7152,.0722])))
assert l(fill)-l(frame)>65 and l(full)>l(fill)+20
xx=np.where(m>127)[1]; cut=round((xx.min()+xx.max()+1)/2)
half=m.copy();half[:,cut:]=0
stats={"dimensions":"240x62 RGBA", "frame_alpha_bbox":Image.fromarray(frame).getbbox(),"transparent_border_px":10,"mask_channel":"alpha; opaque white track, transparent black RGB outside", "fill_alpha_identical": True,"mask_coverage_frame_and_fills":True,"half_clip_x":int(cut),"half_alpha_area_fraction":float(half.sum()/m.sum()),"central_grayscale":{"empty":round(l(frame),1),"normal":round(l(fill),1),"full":round(l(full),1)},"components":{f.name:{"sha256":hashlib.sha256(f.read_bytes()).hexdigest(),"bbox":Image.open(f).getbbox()} for f in p.glob('*.png')}}
(root/'delivery/records/ar115/qa.json').write_text(json.dumps(stats,indent=2,ensure_ascii=False))
print(json.dumps(stats,indent=2))
