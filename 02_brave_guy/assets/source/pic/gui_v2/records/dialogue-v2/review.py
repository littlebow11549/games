from pathlib import Path
from PIL import Image,ImageDraw,ImageFont,ImageOps,ImageEnhance
import math,json
root=Path(__file__).parent;out=root/'delivery/components/dialogue-v2';rec=root/'delivery/records/dialogue-v2'
M=json.loads((rec/'components.json').read_text())
F='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';B='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def ft(size,b=False):return ImageFont.truetype(B if b else F,size,index=3)
def load(name):return Image.open(out/(name+'.png')).convert('RGBA')
def nine(n,w,h):
 im=load(n);t,r,b,l=M[n]['slice']; scale=.5
 # 2x master border widths -> CSS 1x; preserve corner detail
 dxl,dxr,dyt,dyb=round(l*scale),round(r*scale),round(t*scale),round(b*scale)
 if dxl+dxr>w-4:
  ratio=(w-4)/(dxl+dxr);dxl,dxr=round(dxl*ratio),round(dxr*ratio)
 if dyt+dyb>h-4:
  ratio=(h-4)/(dyt+dyb);dyt,dyb=round(dyt*ratio),round(dyb*ratio)
 X=[0,l,im.width-r,im.width];Y=[0,t,im.height-b,im.height]
 x=[0,dxl,w-dxr,w];y=[0,dyt,h-dyb,h];a=Image.new('RGBA',(w,h))
 for j in range(3):
  for i in range(3):
   tile=im.crop((X[i],Y[j],X[i+1],Y[j+1])).resize((x[i+1]-x[i],y[j+1]-y[j]),Image.Resampling.LANCZOS)
   a.paste(tile,(x[i],y[j]))
 return a
def paste(im,n,x,y,w,h):
 a=nine(n,w,h) if M[n]['slice'] else load(n).resize((w,h),Image.Resampling.LANCZOS)
 im.alpha_composite(a,(x,y))
def tx(im,xy,s,size=15,fill='#18221a',bold=False,anchor=None,stroke=0):
 ImageDraw.Draw(im).text(xy,s,font=ft(size,bold),fill=fill,anchor=anchor,stroke_width=stroke,stroke_fill='#111')
def wrap(s,w,size,b=False):
 d=ImageDraw.Draw(Image.new('RGB',(1,1)));font=ft(size,b)
 # Japanese and Chinese char-wrap, Latin by token. No synthetic font size reduction.
 words=s.split(' ') if ' ' in s and sum(ch.isascii() for ch in s)>.5*len(s) else list(s)
 glue=' ' if len(words)>1 and isinstance(words[0],str) and len(words[0])>1 else ''
 out=[];line=''
 for q in words:
  q2=line+glue+q if line else q
  if d.textlength(q2,font=font)>w and line:out.append(line);line=q
  else:line=q2
 if line:out.append(line)
 return out
def paragraph(im,x,y,w,s,size=16,fill='#18221a',bold=False,linegap=5):
 lines=wrap(s,w,size,bold)
 for i,l in enumerate(lines):tx(im,(x,y+i*(size+linegap)),l,size,fill,bold)
 return len(lines)*(size+linegap)
def bg(n,size=(390,420),dim=1):
 ref=root.parent/'ar115/reference'/('plate_2-2_entry.webp' if n=='night' else 'plate_1-1_entry.webp')
 im=ImageOps.fit(Image.open(ref).convert('RGB'),size,method=Image.Resampling.LANCZOS)
 if dim!=1:im=ImageEnhance.Brightness(im).enhance(dim)
 return im.convert('RGBA')
def button(im,label,x,y,w,h=46,kind='primary'):
 # Existing approved AR-078 actions; no new function or icon. Danger made from header_v2.
 if kind=='danger':
  paste(im,'header_danger',x,y,w,h)
 else:
  ref=root/'refs'/('button_primary_normal.webp' if kind=='primary' else 'button_secondary_green_normal.webp')
  a=Image.open(ref).convert('RGBA').resize((w,h),Image.Resampling.LANCZOS);im.alpha_composite(a,(x,y))
 tx(im,(x+w/2,y+h/2),label,14,'#172219',True,'mm')
def story(theme,name,copy,night=False,narr=False,w=390,h=420,opening=False):
 im=bg('night' if night else 'day',(w,h),.87)
 frame='frame_narration' if narr else 'frame_story_'+theme
 bw=w-18; fh=160 if not opening else 182;x=9;y=h-fh-10
 paste(im,frame,x,y,bw,fh)
 if not narr:
  nw=132 if len(name)<7 else 175
  paste(im,'nameplate_'+theme,x+15,y-14,nw,43);tx(im,(x+15+nw/2,y+5),name,14,'#142119',True,'mm')
 paste(im,'header_system',w-100,y-12,88,40);tx(im,(w-56,y+7),'跳過',13,'#182219',True,'mm')
 paragraph(im,x+34,y+44,bw-70,copy,16,'#182219' if not narr else '#f5f8e9')
 tx(im,(w-40,h-33),'▼',16,'#284b26' if not narr else '#FFDE78',True,'mm')
 return im
def bubble_scene(n,tail,label,copy,night=False):
 im=bg('night' if night else 'day',(390,310),.96)
 w=254;h=max(86,45+len(wrap(copy,w-38,15))*20);x=(390-w)//2;y=30
 paste(im,n,x,y,w,h)
 if tail:paste(im,tail,195-13,y+h-8,26,23)
 is_dark=n in ('bubble_hint','bubble_urgency')
 tx(im,(x+19,y+13),label,12,'#E9F5D2' if is_dark else '#264d3c',True)
 paragraph(im,x+19,y+34,w-38,copy,15,'#f6f7e8' if is_dark else '#18221a')
 return im
def burst():
 im=bg('night',(390,310),.7)
 paste(im,'impact_burst',14,67,362,155)
 for i,l in enumerate(wrap('再拖五分鐘，你就永遠別想走！',240,22,True)):tx(im,(195,121+27*i),l,22,'#d0adff',True,'mm',2)
 return im
def modal(n,title,body,button1,button2=None,night=False,theme='system',subtile=None,w=390,h=420):
 im=bg('night' if night else 'day',(w,h),.50)
 pw=min(360,w-24); x=(w-pw)//2
 # sizing based on actual line wraps and button count, preserving 44px targets.
 lines=wrap(body,pw-65,14);ph=min(h-16,max(242,92+len(lines)*20+(103 if button2 else 55)+(55 if subtile else 0)))
 y=(h-ph)//2
 paste(im,n,x,y,pw,ph)
 paste(im,'header_'+theme,x+24,y+17,pw-48,45);tx(im,(w/2,y+38),title,19,'#14241b',True,'mm')
 yy=y+74
 paragraph(im,x+32,yy,pw-64,body,14,'#fff9e7')
 yy+=len(lines)*20
 if subtile:
  paste(im,'tile_hero',x+30,yy+7,pw-60,45);tx(im,(w/2,yy+30),subtile,14,'#f5ffec',True,'mm')
 bx=x+49;bw=pw-98
 if button2:
  button(im,button2,bx,y+ph-110,bw,46,'secondary')
  button(im,button1,bx,y+ph-60,bw,46,'danger' if n=='panel_reset' else 'primary')
 elif button1:button(im,button1,bx,y+ph-62,bw,46)
 else:
  # Orientation gate has no buttons, only the existing rotation symbol.
  d=ImageDraw.Draw(im);cx=w//2;cy=y+ph-70;d.rounded_rectangle((cx-16,cy-26,cx+16,cy+26),radius=6,outline='#c8f0ff',width=3);d.arc((cx-42,cy-34,cx+42,cy+34),190,325,fill='#c8f0ff',width=3);d.polygon([(cx+40,cy-13),(cx+25,cy-9),(cx+36,cy-1)],fill='#c8f0ff')
 return im
def board(name,title,subtitle,cards,cellh=420,cols=2):
 cellw=390; gap=24;pad=30
 W=2*pad+cols*cellw+(cols-1)*gap; rows=math.ceil(len(cards)/cols);H=106+rows*(cellh+43+gap)+10
 a=Image.new('RGBA',(W,H),'#111d19')
 tx(a,(pad,20),title,27,'#f5f6e5',True);tx(a,(pad,62),subtitle,15,'#a8c2a7')
 for i,(label,im) in enumerate(cards):
  x=pad+(i%cols)*(cellw+gap); y=106+(i//cols)*(cellh+43+gap)
  tx(a,(x,y),f'{i+1:02d}  {label}',17,'#d9f6b2',True)
  a.alpha_composite(im,(x,y+34))
 a.convert('RGB').save(rec/name)
# Three visible-story samples: no changes to script text.
board('dialogue-v2_01_story.png','勇氣超人｜劇情對話 V2','靜態合成 · 原遊戲場景／原台詞，實機尚未接入',[
 ('主角：日常／關卡',story('hero','主角','報告、小考、分組、社團成果……全部都今天截止？')),
 ('小天使：劇情／變身',story('angel','小天使','喊錯兩次還敢拖長音。你全身上下就那張嘴最有勇氣。',True)),
 ('敵方：魔王／NPC',story('enemy','佛賴弟王','再五分鐘啦～你自己也常講啊～',True)),
 ('旁白：章節與劇情',story('system','','主角在鐘門下攤開那張「截止」紙條，背面寫著「開始」。',True,True)),
 ('開場：故事卡',story('angel','序章','小天使：「恭喜，比我想的還亂。我可以給你力量，路要你自己走。」',False,opening=True)),
 ('過場／客席：一般對話',story('guest','夥伴','我還是會怕。但這一次，我想自己往前走。',True))],420)
board('dialogue-v2_02_world.png','勇氣超人｜戰鬥與提示','靜態合成 · 小型泡泡不遮表演、黑白喊話獨立。',[
 ('玩家／勇氣',bubble_scene('bubble_hero','tail_hero','主角','你才廢物！')),
 ('小天使／夥伴',bubble_scene('bubble_angel','tail_angel','小天使','紅圈是叫你閃開。',True)),
 ('學生/客席夥伴',bubble_scene('bubble_guest','tail_guest','夥伴','一個一個來。')),
 ('敵方挑釁',bubble_scene('bubble_enemy','tail_danger','小幹譙','打不到～打不到～',True)),
 ('恐懼／退縮',bubble_scene('bubble_scared','tail_guest','敵人','我只是路過。')),
 ('惡夢超人',bubble_scene('bubble_nightmare','tail_enemy','惡夢超人','我已經很努力了，你還想怎樣？',True)),
 ('主選單語錄',bubble_scene('bubble_menu','tail_system','小天使','恭喜，比我想的還亂。')),
 ('勇氣助陣',bubble_scene('bubble_brave_support','tail_system','勇氣夥伴','排好隊，一個一個來。',True)),
 ('教學與戰鬥提示',bubble_scene('bubble_hint',None,'操作提示','紅圈是叫你閃開，不是叫你站進去拍照。')),
 ('錯誤與重要提醒',bubble_scene('bubble_urgency',None,'重要提醒','無法清除儲存資料，請檢查瀏覽器設定後重試。',True)),
 ('高衝擊喊話',burst())],310)
board('dialogue-v2_03_system.png','勇氣超人｜系統視窗 V2','靜態合成 · 相同切角、語意配色、主次危險分明。',[
 ('暫停及操作說明',modal('panel_pause','暫停','操作與戰鬥提示','繼續','重新開始這一關',subtile='操作與戰鬥提示',theme='hero')),
 ('通關／計時結算',modal('panel_result_win','突破','本關最快紀錄','下一關','選關',subtile='最快紀錄',theme='system')),
 ('敗北／重試',modal('panel_result_lose','敗北','迷失的結局','再試一次','回標題／選關',True,'defeat')),
 ('夢境換角',modal('panel_roster','夢境換角','選擇本關角色。每次進關都能重新選擇。','返回',None,False,'hero',subtile='角色選擇區（沿用原大卡）')),
 ('角色解鎖',modal('panel_unlock','已解鎖','知道了，準備出發！','知道了，準備出發！',None,True,'angel')),
 ('隱藏功能選擇',modal('panel_secret','小天使','準備好了嗎？','確定','先不要',True,'angel')),
 ('重玩劇情',modal('panel_restart','重新開始旅程？','已通過的關卡不會鎖起來，隨時能從「選關」進去。','從序章開始','先不要',False,'system')),
 ('清除所有進度',modal('panel_reset','清除所有進度？','將刪除此裝置的通關、招式解鎖、劇情觀看紀錄，以及單關與全程排行榜。無法復原。','確定清除，重新開始','取消，保留進度',True,'danger')),
 ('方向提示',modal('panel_orientation','請轉動裝置','橫向／直向提示，文字由目前語系提供。',None,None,True,'guest'))],420)
# 1:1 actual viewport samples; full screen still static illustration.
a=story('hero','主角','勇氣寶石力量～美少⋯不對，勇氣美少年⋯不對⋯是勇氣超人～～～',False,w=390,h=844);a.convert('RGB').save(rec/'dialogue-v2_390x844_story.png')
a=modal('panel_reset','清除所有進度？','將刪除此裝置的通關、招式解鎖、劇情觀看紀錄，以及單關與全程排行榜。無法復原。語言、音量與畫質設定保留。','確定清除，重新開始','取消，保留進度',True,'danger',w=320,h=568);a.convert('RGB').save(rec/'dialogue-v2_320x568_reset.png')
# actual source component contact sheet (no mock text in the asset itself)
items=list(M)
W=1200;cw=300;ch=182;H=72+math.ceil(len(items)/4)*ch
a=Image.new('RGBA',(W,H),'#22312a');tx(a,(18,12),'V2 元件索引 · 46 張透明 PNG',26,'white',True)
for i,n in enumerate(items):
 x=i%4*cw;y=72+i//4*ch;im=load(n);im.thumbnail((274,140),Image.Resampling.LANCZOS)
 tx(a,(x+12,y+2),n,12,'#d8ebd1');a.alpha_composite(im,(x+(cw-im.width)//2,y+26))
a.convert('RGB').save(rec/'dialogue-v2_components.png')
