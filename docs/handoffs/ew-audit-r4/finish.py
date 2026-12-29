"""Assemble the two synchronized camera takes without motion interpolation."""
from pathlib import Path
import subprocess as sp,os,tempfile
os.chdir(Path(__file__).resolve().parent)
cuts=[
('enemy09-slash','1-2','獵獸部隊・精英','揮砍時看手指與大腿之間的三角面',13),
('weiyan-ult','1-1','衛焰','畢方焚天　看抬臂時的腋下及腰線',7),
('shipo-attack','1-1','石破','第一拳　看後領與肩胛靠近龜甲的位置',4),
('shipo-run','1-1','旋龜','奔跑　看後膝轉向與足部銜接',8),
('enemy03-pounce','1-1','噬群幼獸','前撲　看前肢張開時的軀幹',23),
('miniboss01-move','1-1','小型巨獸','移動　看背甲下緣和上臂的接縫',15),
('beast04-attack','4-2','狍鴞','撲擊　看前爪收握時和胸腹的連接',24)]
font='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def text(label,x,y,sz,col):
    return f"drawtext=fontfile={font}:text='{label}':x={x}:y={y}:fontsize={sz}:fontcolor=0x{col}"
def ff(*args):
    sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*args],check=True)
out=Path(os.getenv('D','.'))/'EW-Joints-R4.mp4'
Path('qa').mkdir(exist_ok=True)
with open('cuts.txt','w') as listing:
    for idx,(key,stage,who,title,peak) in enumerate(cuts,1):
        folder=Path('clips')/key
        a,b=([j.absolute() for j in sorted((folder/str(k)).glob('*.jpg'))] for k in range(2))
        assert len(a)==len(b)>peak,(key,len(a),len(b))
        # First at actual speed, then 1/3 speed with the selected frame held.
        seq=list(range(len(a)))+[i for i in range(len(a)) for _ in range(3+30*(i==peak))]
        filters=['[0:v][1:v]hstack,pad=1000:656:0:80:color=0x0b1523','drawbox=x=499:y=80:w=2:h=500:c=0x0b1523:t=fill',
        text(f'0{idx}  /  07     {who}',22,26,26,'ffcc7e'),text('原版   r31',369,28,22,'c8d5ed'),text('修正後',526,28,22,'73f5d8'),
        text(f'關卡  {stage}','w-tw-24',29,20,'96adc4'),text(title,22,604,23,'eff5ff'),
        text('原速','w-tw-23',605,21,'a9c1e1')+f":enable='lt(n,{len(a)})'",
        text('慢放  × 1/3','w-tw-23',605,21,'a9c1e1')+f":enable='gte(n,{len(a)})'",
        text('關節定格','w-tw-190',605,21,'ffcc7e')+f":enable='between(n,{len(a)+peak*3},{len(a)+peak*3+30})'",'setsar=1']
        with tempfile.TemporaryDirectory() as tmp:
            for k,frames in enumerate((a,b)):
                for j,i in enumerate(seq):os.symlink(frames[i],f'{tmp}/{k}-{j:04}.jpg')
            ff('-threads','2','-framerate','30','-i',tmp+'/0-%04d.jpg','-threads','2','-framerate','30','-i',tmp+'/1-%04d.jpg','-filter_complex',','.join(filters),'-threads','2','-an','-pix_fmt','yuv420p','-c:v','libx264','-crf','17',f'qa/cut{idx}.mp4')
        print(f'file qa/cut{idx}.mp4',file=listing)
ff('-f','concat','-safe','0','-i','cuts.txt','-c','copy','-movflags','+faststart',str(out))
