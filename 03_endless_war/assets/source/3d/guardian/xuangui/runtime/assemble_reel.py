from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
import subprocess,math
D=Path(__file__).parent
R=D/'review';font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);sm=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
durs={'idle':2.,'run':.7,'wave':.4,'heavy':.6,'sweep':.8}; labels={'idle':'Breathing / tail','run':'Heavy four-foot gait','wave':'Single front stomp','heavy':'Double front stomp','sweep':'Retract / shell slam'}
for n,d in durs.items():
 p=R/'frames'/n;frames=sorted(p.glob('*_game.png'));q=p/'combined';q.mkdir(exist_ok=True)
 for i in range(max(2,round(d*24))):
  j=round(i/(max(2,round(d*24))-1)*(len(frames)-1));g=frames[j];s=Path(str(g).replace('_game.png','_side.png'))
  canvas=Image.new('RGB',(800,448),'#24272d');draw=ImageDraw.Draw(canvas)
  draw.text((12,10),f'{n.upper()}  |  {labels[n]}  |  {d:.1f}s',font=font,fill='#f3e9d2')
  draw.text((12,420),'55° GAME CAMERA',font=sm,fill='#e0e2e8');draw.text((412,420),'SIDE / FOOT CONTACT',font=sm,fill='#e0e2e8')
  canvas.paste(Image.open(g).convert('RGB'),(5,28));canvas.paste(Image.open(s).convert('RGB'),(405,28));canvas.save(q/f'{i:03}.png')
 subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','24','-i',str(q/'%03d.png'),'-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',str(R/f'{n}.mp4')],check=True)
(R/'concat.txt').write_text('\n'.join(f"file '{n}.mp4'" for n in durs))
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','concat','-safe','0','-i',str(R/'concat.txt'),'-c','copy','-movflags','+faststart',str(R/'motion_reel.mp4')],check=True)
