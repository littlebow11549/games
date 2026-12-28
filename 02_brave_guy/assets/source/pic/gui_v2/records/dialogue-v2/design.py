from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageColor
import numpy as np, math, json, subprocess, hashlib
root=Path(__file__).parent; out=root/'delivery/components/dialogue-v2'; rec=root/'delivery/records/dialogue-v2'
INK='#101915';paper='#FFF8E4'; paper2='#F4E8C8'; dark='#10241A'; dark2='#183B28'
C={'hero':('#7CCF48','#D5F286','#2C792E'),'angel':('#F58DBA','#FFD4E5','#B3437B'),'enemy':('#A98AE2','#E0CFF8','#69529B'),'guest':('#72C5E9','#D0EEFF','#28668B'),'system':('#F5C83F','#FFF0A0','#B67A23'),'danger':('#E97559','#FFC1A2','#B1503E'),'neutral':('#A8BD99','#E7F1D2','#537758'),'defeat':('#9E8BC8','#E2D5F9','#655389')}
data={}
def svg(w,h,body,defs=''):
 return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{defs}</defs>{body}</svg>'
def path(d,fill,stroke=None,sw=0):
 return f'<path d="{d}" fill="{fill}"'+(f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="miter"' if stroke else '')+'/>'
def dots(x,y,w,h,col,corner='tl',gap=9,r=2.8,opacity=.75):
 ss=''
 for yy in range(0,h,gap):
  for xx in range(0,w,gap):
   vx=xx/max(1,w);vy=yy/max(1,h)
   if 'r' in corner:vx=1-vx
   if 'b' in corner:vy=1-vy
   v=max(0,1-vx-vy*.85)
   if v>.07:
    rr=r*v+.23
    ss+=f'<circle cx="{x+xx+(3 if (yy//gap)%2 else 0)}" cy="{y+yy}" r="{rr:.2f}" fill="{col}" opacity="{opacity}"/>'
 return ss
def grad(id,a,b):
 return f'<linearGradient id="{id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
def save(n,w,h,body,defs='',purpose='',slice=None,content=None):
 src=svg(w,h,body,defs)
 p=rec/f'{n}.svg';p.write_text(src)
 dest=out/f'{n}.png'
 subprocess.run(['inkscape',str(p),'--export-type=png','--export-filename='+str(dest),'--export-width='+str(w),'--export-height='+str(h)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
 im=Image.open(dest).convert('RGBA'); a=np.array(im);a[a[:,:,3]==0,:3]=0;Image.fromarray(a).save(dest)
 assert a[0,:,3].max()==a[-1,:,3].max()==a[:,0,3].max()==a[:,-1,3].max()==0
 data[n]={'size':[w,h],'alpha_bbox':im.getbbox(),'purpose':purpose,'slice':slice,'safe_content':content,'sha256':hashlib.sha256(dest.read_bytes()).hexdigest()}
# Long paper shape: distinct asymmetric 20px bevel, subtle corner accents confined to 64px.
def long(n,theme,darkmode=False,purpose=''):
 w,h=780,300;a,hi,s=C[theme]
 outer='M18 64L42 26L126 16L111 30H732L762 55L745 259L714 281H685L665 286L669 277H42L18 253Z'
 inner='M35 68L52 44H724L744 61L728 249L707 263H49L35 242Z'
 defs=grad('rim',hi,a)+grad('sheet',dark2,dark) if darkmode else grad('rim',hi,a)+grad('sheet',paper,paper2)
 b=path('M21 68L45 30H734L765 59L747 268L716 289H47L21 261Z',s,INK,5)
 b+=path(outer,'url(#rim)',INK,7)+path(inner,'url(#sheet)',INK,4)
 b+=path('M27 64L45 29L119 19L99 40L45 44Z',hi,INK,3)
 b+=path('M34 77L56 55L73 52L46 65L57 65L36 94Z',a)
 b+=path('M670 278L697 263L656 265L662 259H729L711 269Z',hi,INK,2)
 b+=path('M734 228L728 248L711 264L692 264L720 248Z',a)
 # scatter only outside content zones; no noisy gradients in reading area
 b+=dots(50,239,58,15,s,'bl',6,2,.6)+dots(694,53,33,33,s,'tr',6,1.9,.65)
 # clean slim adjoining upper and lower inner keylines
 b+=path('M77 50H676L690 46H75Z',hi)+path('M66 260H698L707 256H66Z',a)
 save(n,w,h,b,defs,purpose,[77,104,65,138],[68,60,714,238])
for n,t,d,p in [('frame_story_hero','hero',False,'主角劇情、變身圖卡'),('frame_story_angel','angel',False,'小天使劇情、開場'),('frame_story_enemy','enemy',False,'魔王、NPC 與敵方劇情'),('frame_story_guest','guest',False,'夥伴、客席劇情'),('frame_narration','system',True,'無說話者旁白、章節敘述')]:long(n,t,d,p)
# Nameplates. Same anchor, silhouette, text-free.
def plate(n,t):
 w,h=300,100;a,hi,s=C[t]
 b=path('M19 30L44 15H289L258 87H12Z',s,INK,5)
 b+=path('M14 24L42 11H287L257 79H9Z','url(#g)',INK,5)
 b+=path('M21 29L44 14L90 15L71 24H47L23 44Z',hi)
 b+=path('M251 69L269 41L260 70L254 76H215Z',s)
 b+=dots(27,42,51,28,INK,'bl',6,2.3,.65)
 b+=path('M85 18H266L260 22H76Z',hi)
 save(n,w,h,b,grad('g',hi,a),'說話者名牌',[24,40,20,44],[53,25,250,72])
for t in ['hero','angel','enemy','guest','system']:plate('nameplate_'+t,t)
# Floating speech: standard fixed 9-sliced bubble and independent bottom tail so multi-line does not distort.
def bubble(n,t,darkmode=False,purpose=''):
 w,h=440,220;a,hi,s=C[t]
 b=path('M12 20L38 13H412L428 30V190L405 209H29L13 191Z',s,INK,5)
 b+=path('M10 15L35 9H411L429 27V182L405 202H29L10 185Z','url(#p)',INK,5)
 b+=path('M15 15L36 10H88L72 19H36L17 34Z',a,INK,2)
 b+=path('M415 163V180L402 196H347L369 189H400Z',a)
 b+=path('M39 23H400L406 27H36Z',hi)+dots(27,171,49,20,s,'bl',6,2.25,.7)
 defs=grad('p',dark2,dark) if darkmode else grad('p',paper,paper2)
 save(n,w,h,b,defs,purpose,[45,45,43,45],[28,31,410,170])
for n,t,d,p in [('bubble_hero','hero',False,'主角／勇氣一般喊話'),('bubble_angel','angel',False,'小天使／夥伴'),('bubble_guest','guest',False,'學生或客席夥伴'),('bubble_enemy','danger',False,'敵人挑釁'),('bubble_nightmare','enemy',False,'惡夢超人一般發言'),('bubble_brave_support','system',False,'勇氣夥伴提醒'),('bubble_scared','guest',False,'敵人恐懼、退縮'),('bubble_menu','system',False,'主選單語錄'),('bubble_hint','hero',True,'教學提示、戰鬥短句'),('bubble_urgency','danger',True,'錯誤與重要提醒')]:bubble(n,t,d,p)
# Tail drawn separately, no decor in copy. Two directions.
for t in ['hero','angel','guest','enemy','system','neutral','danger']:
 a,hi,s=C[t]
 b=path('M8 6H43L21 39L18 24Z',s,INK,4)+path('M8 5H42L20 31L17 19Z',paper2,INK,3)+path('M11 5H38L34 9H13Z',paper2)
 save('tail_'+t,52,46,b,purpose='說話泡泡尾巴（底端中央，可鏡像）')
# Impact black-white blast. Existing style approved, preserve monochrome note, different cleaner silhouette.
w,h=960,360
pts=[(20,158),(90,139),(61,90),(180,111),(145,32),(247,76),(289,20),(335,72),(409,29),(459,77),(521,12),(548,73),(639,33),(652,81),(772,25),(742,94),(902,72),(856,128),(944,162),(879,193),(931,253),(827,242),(856,326),(748,277),(697,340),(659,290),(568,340),(527,288),(457,345),(428,289),(342,334),(324,287),(219,331),(236,273),(111,304),(149,240),(23,247),(96,198)]
d='M'+'L'.join(f'{x} {y}' for x,y in pts)+'Z'
b=path(d,'#fffef6',INK,7)+path('M115 164L164 152L135 145L173 139L88 101L115 148L52 157Z',INK)+path('M814 248L768 237L787 257L743 246L826 308L811 270L894 258Z',INK)+dots(144,231,105,49,'#26302a','bl',9,3,.8)+dots(741,104,98,62,'#26302a','tr',9,3,.8)
save('impact_burst',w,h,b,purpose='高衝擊過場、戰鬥喊話（黑白底，說話者字色由程式）',content=[185,100,775,260])
# Modal frame, square master so 9-slice adapts all heights. No chevrons intruding into center.
def panel(n,t,mode='normal',purpose=''):
 w,h=640,800;a,hi,s=C[t]
 surface1,surface2=('#143322','#0C1C15') if mode=='normal' else ('#2A1D38','#151321') if mode=='defeat' else ('#33251D','#1A1716') if mode=='danger' else ('#312438','#17251F') if mode=='secret' else ('#203847','#10242B')
 o='M14 48L47 14H591L626 48V752L592 786H48L14 752Z'
 i='M31 55L54 32H583L609 57V744L584 768H55L31 745Z'
 b=path(o,'url(#rim)',INK,7)+path(i,'url(#surface)',INK,4)
 b+=path('M22 49L48 22H116L90 35H54L34 55L34 91Z',hi,INK,2)
 b+=path('M606 713V747L583 775H526L551 764H580L598 742Z',hi,INK,2)
 b+=path('M25 82L31 82V716L25 716Z',s)+path('M618 84L610 84V716L618 716Z',s)
 b+=path('M52 37H583L590 42H49Z',hi)+path('M53 764H573L584 758H53Z',a)
 b+=dots(43,727,49,27,a,'bl',7,2.4,.7)+dots(553,41,35,35,a,'tr',7,2.4,.7)
 save(n,w,h,b,grad('rim',hi,a)+grad('surface',surface1,surface2),purpose,[82,92,82,92],[64,78,576,722])
for args in [('panel_pause','hero','normal','暫停與教學展開'),('panel_result_win','system','normal','通關／完整計時結算／最終勝利'),('panel_result_lose','defeat','defeat','敗北、重試、難度切換'),('panel_roster','hero','normal','選角'),('panel_unlock','angel','secret','角色解鎖'),('panel_secret','angel','secret','隱藏功能選擇'),('panel_restart','system','normal','重新開始劇情確認'),('panel_reset','danger','danger','刪除進度／錯誤'),('panel_orientation','guest','blue','橫／直向提示')]:panel(*args)
# header strip and inner tile for panel group; no icon or text
for t in ['system','hero','angel','defeat','danger','guest']:
 a,hi,s=C[t]
 b=path('M13 26L35 9H488L505 24L476 90H10Z',s,INK,5)+path('M12 22L37 8H503L475 81H9Z','url(#g)',INK,5)+path('M24 26L38 13H112L81 22H44L23 46Z',hi)+dots(425,51,41,24,INK,'br',6,2.1,.52)
 save('header_'+t,520,100,b,grad('g',hi,a),'彈窗標題底板',[26,40,24,45],[57,21,462,76])
# Read-only notice blocks (three kinds).
for t in ['hero','system','danger']:
 a,hi,s=C[t]; b=path('M12 26L29 10H398L428 34V154L410 174H30L12 154Z', 'url(#p)',INK,5)+path('M18 24L30 11H75L63 20H33L19 40Z',a)+path('M24 149V161H44L58 165H30Z',a)+dots(34,133,45,23,s,'bl',6,2,.6)
 save('tile_'+t,440,184,b,grad('p','#274435','#14291F') if t!='danger' else grad('p','#482920','#251C17'),'次級資訊／記錄／錯誤提醒',[40,45,38,45],[32,25,408,147])
Path(rec/'components.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
print('created',len(data),'RGBA components',sum((out/f'{n}.png').stat().st_size for n in data),'bytes')
