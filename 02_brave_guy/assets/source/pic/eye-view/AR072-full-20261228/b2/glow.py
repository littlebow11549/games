from PIL import Image,ImageDraw,ImageFilter
from pathlib import Path
import numpy as np,json,hashlib
# Carefully traced actual thin fissures visible in the T10 native artwork;
# coordinates referenced to its 512×768 reduced QA preview.
cracks=[
[(184,0),(171,13),(164,29),(155,32),(156,42),(145,41),(145,52),(138,66),(130,83),(126,96),(116,112),(102,120),(91,137),(77,142),(68,156),(56,158),(48,161)],
[(420,188),(405,197),(392,213),(379,220),(369,234),(355,245),(349,261),(338,266),(331,282),(329,296),(316,311),(306,325),(293,336),(279,343),(266,350),(257,354),(249,361),(246,372),(238,379),(234,391),(232,401)],
[(457,437),(451,451),(438,466),(432,484),(428,491),(410,505),(396,516),(383,528),(379,544),(367,558),(362,571),(357,591),(347,601),(336,615),(326,633),(316,647)],
[(177,625),(190,643),(201,665),(204,678),(196,692),(192,704),(182,716),(181,732),(173,744),(170,767)]
]
size=(1024,1536); mask=Image.new('L',size,0); d=ImageDraw.Draw(mask)
for j,pts in enumerate(cracks):
  pts=[(x*2,y*2) for x,y in pts]
  d.line(pts,fill=245,width=4,joint='curve')
core=np.asarray(mask,dtype=float)/255
halo=np.asarray(mask.filter(ImageFilter.GaussianBlur(7)),dtype=float)/255
halo2=np.asarray(mask.filter(ImageFilter.GaussianBlur(18)),dtype=float)/255
a=np.clip((core*.92+halo*.75+halo2*.62),0,1)
g=np.dstack([a*47,a*222,a*110]);g=np.round(g).astype('uint8')
# all pixels away from traced cracks remain pure black, with left/right matching
g[:,:20]=0;g[:,-20:]=0
out=Path('textures/brave_guy_eyetex_wall_4-1_glow.png'); Image.fromarray(g).save(out,optimize=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
mp=Path('manifest.json'); data=json.loads(mp.read_text())
data.append({'id':'T10-glow','name':out.name,'description':'Aligned traced green fissure emissive companion, pure black away from glow','size':[1024,1536],'native':'T10.png','native_size':[1024,1536],'native_sha256':sha(Path('native/T10.png')),'file':str(out),'sha256':sha(out),'wrap_x':True,'wrap_y':False,'edge_x_max':0,'edge_y_max':None,'RGB_mean':np.round(g.mean((0,1)),2).tolist()})
mp.write_text(json.dumps(data,ensure_ascii=False,indent=2))
base=np.asarray(Image.open('textures/brave_guy_eyetex_wall_4-1.png'),dtype=float)
preview=Image.fromarray(np.clip(base+g,0,255).astype('uint8'));preview.thumbnail((512,768));preview.save('qa/T10-glow-over-wall.png')
tile=Image.fromarray(np.tile(g,(2,2,1)));tile.thumbnail((1024,1024));tile.save('qa/brave_guy_eyetex_wall_4-1_glow_tiled.png')
