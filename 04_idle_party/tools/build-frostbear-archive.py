from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
import sys
src,out=map(Path,sys.argv[1:3])
im=Image.open(src).convert('RGB')
assert im.size==(1536,1024)
page=Image.new('RGB',(3000,2000),'#f3f6f8'); d=ImageDraw.Draw(page)
ink='#142b3d'; navy='#0e223e'; mute='#465f71'; accent='#a35429'; line='#b9cbd3'; pale='#fcf9ef'
def font(size,b=False):
 return ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-'+('Bold' if b else 'Regular')+'.ttc',size,index=3)
def t(x,y,s,n=30,fill=ink,b=False,anchor='lt'):
 d.text((x,y),s,fill,font=font(n,b),anchor=anchor)
def rect(coords,c):d.rectangle(coords,fill=c)
def section(x,y,w,name,en):
 rect((x,y,x+8,y+42),accent);t(x+24,y+2,name,38,b=True);t(x+280,y+10,en,23,mute,True)
 d.line((x,y+61,x+w,y+61),fill=line,width=2)
def cropped(box,x,y,w,h):
 cut=im.crop(box); cut.thumbnail((w,h),Image.Resampling.LANCZOS)
 page.paste(cut,(x+(w-cut.width)//2,y+(h-cut.height)//2))
rect((0,0,3000,118),navy);rect((0,0,20,118),accent)
t(64,41,'星之旅途  ／  星門人物誌',43,'#ffffff',True)
t(832,54,'STAR JOURNEY  /  CHARACTER ARCHIVE',24,'#b5c9d6',True)
t(2924,50,'北境篇  ／  13',28,'#ffffff',True,'rt')
t(62,168,'霜垣・奧洛',78,b=True);t(66,270,'ORO  /  FROSTBEAR',32,accent,True)
t(67,333,'RAINBOW  ・  前排  ・  極光守護者',28,mute,True)
d.line((1064,162,1064,1880),fill=line,width=2)
rect((64,411,1013,1395),navy)
cropped((1,72,487,1021),65,411,947,984)
t(67,1453,'跟著橘圍巾，就能回家。',36,accent,True)
t(67,1516,'雪夜裡，最後一輛車看不到燈塔，',31,mute)
t(67,1567,'卻總能跟著他的橘圍巾回家。',31,mute)
d.line((67,1642,1013,1642),fill=line,width=2)
t(67,1686,'設計辨識',30,b=True)
t(67,1740,'橘色針織圍巾、深藍絎縫大衣',29,mute)
t(67,1788,'八芒星扣、冰晶盾、極光輪廓',29,mute)
for x,y,w,name,en in [(1120,180,1050,'造型三視圖','TURNAROUND'),(1120,690,1050,'表情設定','EXPRESSIONS'),(1120,1126,1050,'守護演出','WARD ANIMATION'),(2230,180,703,'守護靈與道具','RELICS'),(2230,1060,703,'配色與材質','COLOR / MATERIAL')]: section(x,y,w,name,en)
for box,x,label in [((494,77,731,455),1121,'正面'),((738,77,911,455),1471,'側面'),((914,77,1129,455),1821,'背面')]:
 rect((x,264,x+329,637),pale);cropped(box,x,264,330,374);t(x+165,648,label,22,mute,False,'mt')
for i,label in enumerate(['平靜','警戒','休憩','歡笑']):
 x=1120+i*264
 rect((x,778,x+242,1013),pale);cropped((495+i*158,456,653+i*158,647),x,778,243,236)
 t(x+121,1031,label,23,mute,False,'mt')
rect((1120,1212,2169,1591),pale);cropped((493,649,1130,1005),1120,1212,1050,380)
t(1120,1616,'行軍背影與極光壁壘概念',29,b=True)
t(1120,1680,'極光壁壘｜全隊減傷並打斷蓄力',25,mute)
t(1120,1730,'冰稜盾擊｜以盾突擊',25,mute)
t(1120,1780,'北辰護送｜保護兩名存活後排',25,mute)
t(1120,1830,'霜地紮根｜壁壘內額外減傷',25,mute)
for box,y,h,label in [((1136,74,1532,345),262,283,'極光守護靈'),((1136,346,1533,642),621,305,'冰晶盾 ／ 八芒星扣')]:
 rect((2230,y,2932,y+h),pale);cropped(box,2230,y,703,h);t(2581,y+h+20,label,25,mute,False,'mt')
for i,(color,label) in enumerate([('#243c64','夜藍'),('#367982','極光青'),('#b65729','圍巾橘'),('#f2e9d9','雪毛白'),('#c39443','金飾')]):
 x=2230+i*142;rect((x,1142,x+128,1226),color);t(x+64,1246,label,22,mute,False,'mt')
for i,label in enumerate(['雪白毛皮','橘色針織','藍布絎縫']):
 x=2230+i*238;rect((x,1338,x+222,1583),pale)
 cropped((1150+i*127,760,1271+i*127,950),x,1338,223,246);t(x+111,1604,label,23,mute,False,'mt')
d.line((64,1905,2934,1905),fill=line,width=2)
t(65,1930,'星門人物誌 ／ 角色設定 13 ／ 原畫局部與原生解析度排版',24,mute)
t(2934,1930,'FB03  /  FROSTBEAR',24,mute,True,'rt')
page.save(out,lossless=True,method=4)
