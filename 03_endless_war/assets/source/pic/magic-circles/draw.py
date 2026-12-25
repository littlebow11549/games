from pathlib import Path
import math, subprocess, hashlib, json
from PIL import Image,ImageChops,ImageDraw
import numpy as np
D=Path(__file__).parent
S=2048
WHITE='#eeeeee'; MED='#999999'; LOW='#4d4d4d'
def svg_begin():
    return ['<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="-1024 -1024 2048 2048"><rect x="-1024" y="-1024" width="2048" height="2048" fill="#000"/><g stroke-linecap="round" stroke-linejoin="round">']
def p(d,w=6,color=WHITE,fill='none'):
    return f'<path d="{d}" stroke="{color}" stroke-width="{w}" fill="{fill}"/>'
def circle(r,w,color,cx=0,cy=0):
    return f'<circle cx="{cx}" cy="{cy}" r="{r}" stroke="{color}" stroke-width="{w}" fill="none"/>'
def poly(pts,w=5,c=WHITE,fill='none'):
    return p('M'+' L'.join(f'{x},{y}' for x,y in pts)+' Z',w,c,fill)
def arc(r,a,b,w,color):
    x,y=r*math.sin(math.radians(a)),-r*math.cos(math.radians(a))
    X,Y=r*math.sin(math.radians(b)),-r*math.cos(math.radians(b))
    return p(f'M{x:.4f},{y:.4f} A{r},{r} 0 {int(b-a>180)} 1 {X:.4f},{Y:.4f}',w,color)
def end(l,basename,zone):
    l+=['</g></svg>'];src=D/(basename+'.svg');src.write_text('\n'.join(l))
    out=D/(basename+'.png')
    # Real vector rasterization at native 2048; no scaled source; explicit RGB.
    subprocess.run(['inkscape',str(src),'--export-type=png','--export-filename='+str(out),'--export-width=2048','--export-height=2048'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    im=Image.open(out).convert('RGB')
    a=np.array(im); yy,xx=np.indices((S,S));rr=np.hypot(xx-(S-1)/2,yy-(S-1)/2)
    if zone=='outer':
        mask=(rr<.62*1024)|(rr>.96*1024)
    else:
        mask=rr>.58*1024
    print(basename,'clipped nonblack',np.count_nonzero(a[mask]))
    if np.any(mask & (a[:,:,0]>0)):
        pts=np.column_stack(np.nonzero(mask & (a[:,:,0]>0))); print('clipped bbox',pts.min(axis=0)-1024,pts.max(axis=0)-1024); print(pts[::max(1,len(pts)//20)]-1024)
    a[mask]=0
    Image.fromarray(a).save(out,optimize=True)
    return Image.open(out)
# Outer: eight individually authored full-feather motifs, rotated exactly, a circular bronze engraving treatment.
o=svg_begin()
# single continuous major outer boundary; fine concentric rail and staggered broken fillets 
o+=[circle(969,6,WHITE),circle(954,2,LOW),circle(641,3,MED),circle(655,2,LOW)]
# outer ring tick pattern elegant notch, 8 repeats; arc subdivisions on rails
for n in range(8):
    angle=n*45
    o+=[f'<g transform="rotate({angle})">']
    # narrow flame-tipped quill feather follows clockwise arc; graphic shape carved and forked, not generic circles
    o+=[
      p('M-276,-704 C-210,-713 -122,-768 -62,-836 C14,-912 112,-913 249,-875 C186,-858 138,-837 108,-809 L147,-827 C111,-782 51,-755 -10,-749 L26,-776 C-31,-741 -90,-730 -138,-732 L-92,-757 C-159,-727 -218,-709 -276,-704 Z',7,WHITE),
      p('M-276,-704 C-139,-739 -37,-811 54,-845 C111,-866 165,-872 249,-875',7,WHITE),
      # tail-to-head fire vein bridging to the next rotated quill root
      p('M249,-875 C290,-864 310,-840 301,-815 Q324,-826 319,-797 C315,-757 296,-722 303,-693',4,MED),
      p('M262,-871 Q302,-853 295,-826 M312,-803 Q304,-785 303,-773 M311,-749 Q302,-729 303,-710',2,LOW),
      # central vane separating blade strata, multiple distinct curling flame barbs
      p('M-195,-729 C-137,-751 -125,-807 -62,-836 M-141,-756 C-91,-790 -55,-863 5,-878 M-76,-790 C-35,-828 4,-883 79,-892 M1,-827 Q66,-879 151,-884 M75,-852 Q121,-879 193,-880',4,MED),
      p('M-183,-733 Q-136,-745 -92,-757 M-110,-767 Q-64,-773 26,-776 M-36,-805 Q47,-796 108,-809 M43,-839 Q100,-822 147,-827 M127,-866 Q170,-861 207,-869',4,MED),
      # selected low-valued fill flame-vane panels, crisp and isolated
      p('M-118,-761 C-89,-802 -55,-847 -12,-866 C-50,-828 -55,-800 -88,-780 Z',2,LOW,LOW),
      p('M-36,-805 Q19,-859 72,-880 Q36,-840 -4,-817 Z',2,LOW,LOW),
      p('M36,-838 Q100,-884 151,-884 L106,-857 Q65,-847 36,-838 Z',2,LOW,LOW),
      p('M-55,-782 Q1,-788 54,-804 L27,-788 Q-14,-779 -55,-782 Z',2,LOW,LOW),
      # narrow double fillets inside shaft, engraved chevron detail
      p('M-240,-713 Q-114,-750 -1,-815 Q113,-870 224,-874',2,LOW),
      p('M-154,-747 Q-116,-783 -89,-799 M-135,-752 Q-98,-787 -77,-814 M-68,-788 Q-40,-824 -18,-838 M-54,-797 Q-29,-830 -6,-845 M15,-831 Q51,-864 71,-868 M36,-842 Q66,-865 88,-871',2,LOW),
      # flame at the inner seam between feather ends; curling shape points to next feather
      '<g transform="translate(0,-674) scale(0.76,0.54) translate(0,674)">',
      p('M-64,-675 C-96,-707 -66,-733 -42,-746 C-55,-725 -39,-716 -21,-730 C-1,-746 2,-766 -9,-785 C30,-756 43,-732 23,-709 C16,-701 15,-694 26,-693 C46,-700 62,-719 63,-740 C90,-708 73,-682 42,-672 C16,-664 -23,-665 -64,-675 Z',6,WHITE),
      p('M-35,-677 Q-56,-704 -27,-718 C-29,-701 -13,-700 -2,-716 Q11,-734 7,-750 Q35,-726 17,-704 Q8,-688 25,-681',4,MED),
      p('M-5,-676 Q-13,-690 0,-698 Q16,-685 8,-675 Z',2,LOW,LOW),
      '</g>',
      # inner rail tangential broken double channels framing flame and stabilizing rotation
      p('M-262,-678 Q-213,-700 -129,-672 M-254,-687 Q-204,-708 -145,-684 M83,-666 Q167,-689 262,-678 M99,-677 Q175,-700 252,-692',4,MED),
      p('M-254,-669 Q-190,-669 -144,-660 M99,-661 Q165,-669 240,-668',2,LOW),
      # engraved flame accents near the upper/circumferential seam (small and controlled)
      p('M-157,-914 Q-146,-933 -125,-940 Q-131,-927 -119,-926 Q-102,-927 -97,-944 Q-79,-930 -96,-917 Q-120,-904 -157,-914 Z',4,MED),
      p('M-133,-918 Q-115,-927 -107,-932 M-80,-910 Q-46,-918 -18,-923 M-57,-935 Q-28,-941 -1,-945',2,LOW),
      p('M-258,-901 Q-232,-912 -206,-919 M-247,-891 Q-220,-903 -194,-910 M-181,-921 L-169,-925',3,MED),
      p('M91,-938 Q121,-934 150,-928 M161,-928 Q180,-922 207,-915 M218,-913 L235,-906',3,MED),
      p('M-256,-877 Q-239,-883 -221,-894 M202,-899 Q219,-892 240,-886',2,LOW),
      '</g>'
    ]
    # precise notched rim at sector marks 
    for j in range(1,10):
        a=angle-22.5+j*4.5
        o.append(arc(946,a-1.0,a+1.0,2,LOW))
    o.append(arc(925,angle-18,angle-13,4,MED))
    o.append(arc(925,angle+14,angle+18,4,MED))
outer=end(o,'ew_circle_weiyan_outer','outer')
# Inner: designed as ornate circular one-legged firebird totem. Main head high above center, negative space for player's body.
i=svg_begin()
# no full circle: broken arcs and curls gently unite the major wing outline. 
i += [arc(571,-159,-62,3,MED),arc(571,62,159,3,MED),arc(563,-157,-68,2,LOW),arc(563,68,157,2,LOW)]
# Feather wings hand-authored in layers; their outlines follow the inner disk near periphery, not generic geometry.
# first left wing outline and each independent feather lobe, main contours stronger; asym head/leg later.
wing=[
('M-112,-233 C-150,-300 -220,-342 -325,-422 C-341,-389 -356,-351 -329,-316 C-399,-340 -439,-317 -488,-269 C-450,-270 -427,-254 -409,-225 C-459,-244 -508,-203 -544,-143 C-511,-154 -487,-139 -466,-114 C-510,-117 -549,-60 -571,13 C-542,-4 -518,6 -494,24 C-532,42 -546,105 -541,169 C-516,150 -493,145 -471,152 C-489,194 -458,256 -421,304 C-415,266 -385,248 -359,241 C-343,280 -307,316 -260,337 C-280,291 -262,258 -242,241 C-273,198 -286,156 -257,114 C-247,73 -265,20 -237,-26 C-216,-66 -209,-118 -168,-153 C-127,-176 -105,-201 -112,-233 Z',7,WHITE,'none'),
# plume individual long blades with thin continuous carved arcs
('M-112,-233 C-171,-249 -253,-340 -325,-422 C-296,-344 -283,-301 -245,-271 Q-198,-238 -168,-153',6,WHITE,'none'),
('M-169,-195 C-272,-249 -347,-280 -488,-269 C-423,-242 -388,-218 -358,-182 C-297,-167 -265,-151 -228,-101',6,WHITE,'none'),
('M-224,-112 C-321,-161 -384,-181 -409,-225 M-228,-100 C-328,-121 -445,-147 -544,-143 C-469,-119 -429,-92 -406,-65 C-328,-75 -285,-48 -247,-7',6,WHITE,'none'),
('M-246,-4 C-339,-48 -451,-66 -571,13 C-484,-17 -438,2 -410,37 Q-318,10 -264,62',7,WHITE,'none'),
('M-266,52 C-347,31 -429,52 -494,24 M-257,114 C-349,91 -414,107 -541,169 C-455,131 -414,152 -394,180 Q-334,151 -284,174',6,WHITE,'none'),
('M-283,164 C-359,170 -423,209 -421,304 C-397,252 -372,231 -359,241 C-334,202 -301,196 -273,200',6,WHITE,'none'),
('M-272,206 C-316,248 -304,282 -260,337 C-272,292 -257,264 -242,241',6,WHITE,'none'),
# low-value blade facets and nested contour marks; art-directed orientation follows feather bend.
('M-305,-389 C-273,-331 -249,-303 -210,-268 L-240,-277 Q-282,-333 -305,-389 Z',2,LOW,LOW),
('M-467,-263 Q-385,-254 -325,-210 Q-387,-225 -416,-235 Z',2,LOW,LOW),
('M-522,-138 Q-446,-135 -395,-103 Q-458,-116 -480,-122 Z',2,LOW,LOW),
('M-545,3 Q-471,-35 -421,-16 Q-473,-7 -503,-3 Z',2,LOW,LOW),
('M-515,154 Q-449,122 -409,137 Q-447,138 -472,150 Z',2,LOW,LOW),
('M-410,279 Q-396,237 -365,217 Q-382,217 -394,245 Z',2,LOW,LOW),
('M-270,315 Q-285,286 -282,262 Q-295,279 -270,315 Z',2,LOW,LOW),
# secondary vane spine and cuts, precise line hierarchy.
('M-144,-227 Q-225,-285 -290,-373 M-166,-198 Q-252,-259 -303,-276 M-197,-166 C-272,-202 -346,-254 -443,-255 M-209,-135 Q-287,-185 -350,-193 M-242,-77 C-343,-128 -418,-133 -495,-138 M-258,-20 Q-345,-64 -409,-68 M-264,31 C-359,0 -443,-23 -527,4 M-264,80 Q-363,48 -420,69 M-278,137 C-374,106 -438,126 -505,155 M-285,191 Q-354,169 -389,218 M-263,238 Q-294,260 -284,282',4,MED,'none'),
# feather barbs curved like flames, individually placed.
('M-256,-353 Q-247,-324 -222,-307 M-249,-346 Q-238,-320 -212,-302 M-237,-330 Q-224,-307 -200,-292 M-300,-304 Q-277,-296 -258,-276 M-342,-258 Q-314,-239 -286,-226 M-371,-252 Q-334,-235 -312,-220 M-400,-247 Q-358,-229 -342,-208 M-318,-173 Q-287,-152 -268,-126 M-338,-183 Q-300,-158 -286,-137 M-420,-134 Q-383,-124 -355,-107 M-457,-137 Q-419,-119 -399,-106 M-372,-105 Q-329,-84 -305,-70 M-420,-34 Q-381,-33 -348,-17 M-452,-26 Q-411,-26 -382,-11 M-490,-10 Q-452,-12 -418,0 M-406,76 Q-366,65 -336,78 M-442,91 Q-408,72 -373,77 M-473,121 Q-436,104 -414,110 M-377,186 Q-344,180 -322,192 M-387,207 Q-364,189 -350,190 M-288,248 Q-267,228 -262,224',2,LOW,'none'),
# flame tongues from tips, crisp stylized and no detached particles.
('M-310,-402 Q-334,-450 -356,-447 Q-354,-422 -376,-419 Q-360,-391 -336,-386 M-495,-265 Q-508,-283 -509,-294 Q-519,-276 -516,-253 Q-503,-238 -488,-244 M-547,-141 Q-564,-150 -565,-163 Q-574,-139 -565,-120 Q-559,-111 -553,-114 M-568,19 Q-579,31 -574,51 Q-567,38 -555,46 M-539,175 Q-558,199 -545,225 Q-537,208 -522,207 M-421,304 Q-426,332 -402,349 Q-409,327 -395,318',3,MED,'none'),
]
for mirrored in [False,True]:
    i.append('<g'+(' transform="scale(-1,1)"' if mirrored else '')+'>')
    i.extend(p(d,w,c,f) for d,w,c,f in wing)
    i.append('</g>')
# neck & proud crested head (long beak side profile, orientation up), head safety from center.
i+=[
p('M28,-193 C-9,-183 -63,-202 -87,-238 C-113,-277 -102,-321 -77,-353 C-62,-372 -64,-397 -75,-414 C-72,-435 -55,-449 -41,-459 C-58,-492 -43,-529 -15,-557 C-26,-524 -5,-504 5,-479 C20,-510 46,-528 79,-535 C51,-515 45,-489 51,-468 C74,-486 109,-488 134,-479 C109,-469 96,-453 92,-435 C112,-443 141,-432 155,-407 C129,-415 110,-411 96,-398 C111,-367 106,-337 88,-309 C61,-271 20,-247 28,-193 Z',7,WHITE),
# beak long and triangular with elegant separated upper/lower mandible (left/up)
p('M-75,-414 C-101,-425 -118,-417 -137,-409 L-270,-391 L-152,-371 Q-117,-365 -93,-383 Z',7,WHITE),
p('M-252,-391 Q-183,-397 -144,-395 L-97,-392',4,MED),
p('M-258,-387 L-149,-352 Q-118,-350 -100,-367 L-93,-383',6,WHITE),
p('M-144,-376 Q-139,-364 -126,-366',3,MED),
# eye and brow sharp
p('M-81,-418 Q-57,-442 -27,-428 Q-39,-405 -62,-404 Q-75,-407 -81,-418 Z',6,WHITE),
p('M-67,-421 Q-59,-431 -52,-422 Q-54,-413 -61,-414 Z',3,MED,MED),
p('M-89,-424 Q-60,-452 -20,-438 M-15,-430 Q11,-449 51,-468',4,MED),
# carved crest central rays
p('M-38,-456 Q-49,-491 -22,-524 M-21,-456 Q-10,-492 5,-479 M11,-451 Q37,-478 54,-505 M38,-445 Q72,-468 97,-477 M63,-438 Q88,-446 126,-414',4,MED),
p('M-18,-507 Q-17,-486 -8,-472 Q-25,-488 -18,-507 Z M44,-501 Q27,-475 22,-460 Q38,-477 44,-501 Z M102,-463 Q80,-459 66,-442 Q94,-448 102,-463 Z',2,LOW,LOW),
# neck curved plume outlines and ribs, central negative gap untouched by the breast.
p('M-89,-381 Q-73,-366 -68,-341 C-54,-309 -74,-281 -63,-250 Q-42,-224 3,-215 M-62,-399 Q-17,-370 -22,-333 Q-34,-298 -16,-268 Q3,-243 28,-239 M-26,-405 Q30,-396 57,-369 C79,-339 48,-305 31,-288 Q7,-264 28,-239',5,WHITE),
p('M-70,-369 Q-40,-349 -46,-316 M-49,-300 Q-43,-280 -57,-265 M-27,-369 Q-1,-346 -3,-325 Q-14,-296 5,-275 M3,-390 Q48,-374 61,-344 M37,-338 Q17,-312 13,-290 M-53,-253 Q-32,-233 -5,-229',4,MED),
p('M-62,-353 Q-53,-332 -61,-307 L-62,-320 Z M12,-363 Q25,-349 24,-333 Q39,-350 12,-363 Z M-4,-264 Q9,-251 24,-246 L11,-268 Z',2,LOW,LOW),
# body deliberately flows around right side of center. One talon emerges from lower olive breast side.
p('M24,-214 C90,-205 162,-165 192,-109 C219,-54 211,0 180,55 C165,79 170,116 142,160 C112,207 76,226 48,246 Q28,262 12,292 L-14,262 C-5,224 15,196 43,168 C75,139 102,108 121,73 C143,31 142,-5 126,-45 C103,-104 57,-143 24,-169 Z',7,WHITE),
p('M36,-203 Q112,-169 153,-100 Q198,-36 173,36 Q164,68 141,92 M136,99 Q113,150 74,179 Q43,211 24,249 M39,-172 Q91,-144 119,-91 Q158,-25 152,46',4,MED),
p('M112,-147 Q161,-118 181,-60 Q146,-100 112,-147 Z M166,66 Q150,99 123,131 Q137,115 141,90 Z M99,166 Q62,208 42,237 Q57,197 99,166 Z',2,LOW,LOW),
# single talon: one visible leg and articulated scaly wrist, claws spread in lower band, avoid center.
p('M12,292 C7,326 -7,359 -12,397 Q-15,418 -27,429 Q-46,447 -81,445 Q-115,443 -137,460 Q-152,472 -152,490 Q-130,475 -115,480 Q-91,490 -62,473 Q-37,459 -18,450 Q-4,463 -12,485 Q-20,500 -7,514 Q1,493 17,487 Q35,476 31,449 Q49,455 66,474 Q76,491 101,485 Q83,474 84,458 Q66,434 38,427 Q66,425 84,412 Q105,393 128,398 Q113,377 91,381 Q73,382 58,393 Q43,400 29,396 C31,363 47,333 54,298 Z',7,WHITE),
p('M22,304 Q27,327 12,359 Q2,384 3,408 M40,310 Q46,327 31,357 Q20,383 19,409 M-5,417 Q11,422 25,416 M-19,432 Q-8,442 14,437 M-70,457 L-64,470 M-94,451 L-89,480 M-118,458 L-112,475 M16,457 L29,463 M52,447 L63,440 M71,463 L82,458 M63,403 L73,415 M87,388 L100,401',3.5,MED),
p('M8,337 L28,332 M3,351 L24,346 M-1,366 L20,360 M-6,381 L15,375 M-9,395 L13,390 M-12,411 L10,405',2,LOW),
# surrounding long tail plumes with tips sweeping downward, on either side of the solitary talon; no second leg.
p('M-114,-185 C-157,-152 -196,-117 -213,-54 C-237,24 -227,76 -192,127 C-159,178 -125,213 -132,267 C-143,313 -173,338 -198,388 C-234,448 -205,496 -180,532 C-184,476 -141,450 -120,403 C-92,344 -96,293 -85,264 Q-53,207 -64,169 Q-79,128 -101,107 C-149,62 -149,16 -130,-27 Q-102,-81 -74,-132',7,WHITE),
p('M-203,-15 Q-222,68 -181,124 Q-138,186 -151,232 M-183,148 Q-129,219 -144,273 Q-167,334 -189,378 M-172,330 Q-135,292 -124,246 Q-115,201 -136,167 M-194,417 Q-160,391 -146,348 M-196,451 Q-193,484 -181,511',4,MED),
p('M-214,8 Q-217,88 -176,121 Q-194,79 -194,47 Z M-152,273 Q-164,306 -185,333 Q-150,306 -140,282 Z M-206,440 Q-197,461 -192,477 Q-183,439 -168,424 Z',2,LOW,LOW),
p('M79,199 Q140,187 186,139 C230,92 251,138 244,196 C242,257 195,297 200,345 C202,394 234,423 221,472 Q206,512 163,539 C188,493 162,469 154,432 C144,383 152,347 171,315 C190,275 181,245 157,226 Q127,226 102,252',7,WHITE),
p('M174,181 Q222,145 229,192 Q232,238 200,275 M207,294 Q175,345 182,389 Q190,416 201,436 M163,362 Q154,416 175,457 Q194,495 173,521',4,MED),
p('M210,178 Q223,170 226,201 Q215,204 211,224 Q205,212 210,178 Z M174,359 Q169,385 178,411 L180,385 Z',2,LOW,LOW),
# short ornamented flame curves across lower circular gaps; asymmetric leaves integrated in totem.
p('M-325,354 Q-351,382 -328,410 Q-318,382 -302,384 Q-276,395 -288,433 Q-274,457 -237,469 Q-260,436 -247,410',4,MED),
p('M325,354 Q351,382 328,410 Q318,382 302,384 Q276,395 288,433 Q274,457 237,469 Q260,436 247,410',4,MED),
p('M-312,373 Q-315,399 -296,409 M312,373 Q315,399 296,409',2,LOW),
]
inner=end(i,'ew_circle_weiyan_inner','inner')
out=ImageChops.lighter(outer,inner);out.resize((1024,1024),Image.Resampling.LANCZOS).save(D/'ew_circle_weiyan_preview.png',optimize=True)
out.resize((300,300),Image.Resampling.LANCZOS).save(D/'preview_300.png')
# QA metrics and a reference contact-sheet, no alterations of original asset
grid=np.indices((S,S)); rr=np.hypot(grid[1]-(S-1)/2,grid[0]-(S-1)/2)
stats={}
for key,im in [('outer',outer),('inner',inner)]:
    ar=np.array(im);g=ar[:,:,0]; nz=g>0
    zone=(rr>=.62*1024)&(rr<=.96*1024) if key=='outer' else rr<=.58*1024
    stats[key]={'size':list(im.size),'mode':im.mode,'rgb_channels_identical':bool(np.array_equal(ar[:,:,0],ar[:,:,1]) and np.array_equal(ar[:,:,0],ar[:,:,2])),
        'nonblack_outside_zone':int(np.count_nonzero(nz&~zone)),'radial_min_px':float(rr[nz].min()),'radial_max_px':float(rr[nz].max()),
        'center_12pct_nonblack':int(np.count_nonzero(nz&(rr<.12*1024))),
        'coverage_nonblack_pct':float(nz[zone].mean()*100),'coverage_ge64_pct':float((g[zone]>=64).mean()*100),
        'coverage_ge128_pct':float((g[zone]>=128).mean()*100),'coverage_ge220_pct':float((g[zone]>=220).mean()*100),
        'sha256':hashlib.sha256((D/f'ew_circle_weiyan_{key}.png').read_bytes()).hexdigest()}
stats['preview_sha256']=hashlib.sha256((D/'ew_circle_weiyan_preview.png').read_bytes()).hexdigest()
(D/'metrics.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2))
print(json.dumps(stats,indent=2))
