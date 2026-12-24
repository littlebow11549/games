#!/usr/bin/env python3
"""由 assets/source/pic 產生 assets/runtime 的執行用素材，並寫出 data/art-catalog.json。
GPT 重畫後把新檔以同名放進 source，重跑本腳本即可同名換檔（用途 ID 不變）。
用法：python3 03_endless_war/tools/art/build-runtime.py
尺寸＝實際顯示尺寸×2；保留透明；PNG 無損最佳化，立繪用 WebP（含 alpha）。"""
import json, os, sys, subprocess
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'assets/source/pic')
RT = os.path.join(ROOT, 'assets/runtime')
PENDING = {  # 待 GPT 重畫：先用現版，重畫後同名換檔
    'icon_skill_hailan_atk', 'icon_skill_weiyan_featherkick', 'icon_skill_shenting_chain', 'icon_skill_shipo_quake',
    'icon_skill_divine_bifang', 'icon_skill_bond_weiyan_shenting', 'icon_skill_bond_weiyan_baizhi', 'icon_skill_bond_yueli_weiyan', 'icon_skill_baizhi_atk',
}
HEROES = ['weiyan', 'shenting', 'baizhi', 'hailan', 'yueli', 'shipo']
items = []  # (id, kind, src(rel to SRC), dst(rel to RT), size|None, note)

for h in HEROES:
    for k in ('atk', 'ult'):
        items.append((f'icon_skill_{h}_{k}', 'icon', f'icons/endless_war_icon_skill_{h}_{k}_v3.png', f'icons/icon_skill_{h}_{k}.png', 160 if k == 'atk' else 128))
for n in 'weiyan_flamedash weiyan_featherkick shenting_chain shenting_stomp baizhi_healzone baizhi_foxorbs yueli_dayshield yueli_nightveil hailan_tidedash hailan_glide shipo_shell shipo_quake divine_bifang dodge switch bond_weiyan_shenting bond_shenting_baizhi bond_weiyan_baizhi bond_yueli_weiyan bond_hailan_shipo'.split():
    items.append((f'icon_skill_{n}', 'icon', f'icons/endless_war_icon_skill_{n}_v3.png', f'icons/icon_skill_{n}.png', 128))
for s in 'kui paoxiao xiangliu zhulong zhuyan'.split():
    items.append((f'icon_soul_{s}', 'icon', f'icons/endless_war_icon_soul_{s}_v3.png', f'icons/icon_soul_{s}.png', 128))
for n in 'circle fan line ring'.split():
    items.append((f'fx_telegraph_{n}', 'fx', f'fx/endless_war_fx_telegraph_{n}_v2.png', f'fx/fx_telegraph_{n}.png', 512))  # v2 彩版（總監 12-11 可接）；遮罩沿用 v1
    items.append((f'fx_telegraph_{n}_mask', 'fx', f'fx/endless_war_fx_telegraph_{n}_mask_v1.png', f'fx/fx_telegraph_{n}_mask.png', 512))
items.append(('fx_manga_hit_spark', 'fx', 'fx/endless_war_fx_manga_hit_spark_v1.png', 'fx/fx_manga_hit_spark.png', None))
items.append(('fx_manga_impact_mask', 'fx', 'fx/endless_war_fx_manga_impact_mask_v1.png', 'fx/fx_manga_impact_mask.png', None))
for h in ['weiyan', 'shenting', 'baizhi', 'hailan', 'yueli']:
    for e in ('neutral', 'smile', 'angry', 'sad'):
        items.append((f'portrait_{h}_{e}', 'portrait', f'cinematics/endless_war_portrait_{h}_{e}.png', f'portraits/portrait_{h}_{e}.webp', 960))
for n in 'common_back common_close dialog_skip common_slider_knob common_slider_track hud_action_normal hud_action_pressed hud_action_disabled hud_action_cooldown common_toggle_on common_toggle_off hud_hp_meter_fill hud_resonance_meter_frame hud_resonance_meter_fill'.split():
    items.append((f'ui_{n}', 'ui', f'ui/endless_war_ui_{n}_v1.png', f'ui/ui_{n}.png', None))

# 標題、劇情卡、載入、決戰背景、頭像（尺寸＝顯示寬×2；WebP）。opts：q＝品質、box＝裁切（頭像：中心 x,y 與邊長）
AVATAR_BOX = {'weiyan': (450, 330, 540), 'shenting': (450, 370, 540), 'baizhi': (497, 400, 620), 'yueli': (440, 370, 600), 'hailan': (540, 500, 560)}
items.append(('ui_logo_title', 'logo', 'branding/endless_war_logo06_primary.png', 'ui/ui_logo_title.webp', 960, {'q': 93}))
for lang in ('en', 'ja'):
    items.append((f'ui_logo_title_{lang}', 'logo', f'branding/endless_war_logo06_{lang}.png', f'ui/ui_logo_title_{lang}.webp', 960, {'q': 93}))
items.append(('bg_title', 'bg', 'style/endless_war_style01_main-menu_v2.png', 'bg/bg_title.webp', 780, {'q': 70}))
# One high-density master. AVIF retains full chroma on fine ink lines.
items.append(('title_sky', 'bg', 'style/endless_war_style01_title_sky.png', 'bg/title_sky.webp', 1254, {'q': 91}))
title_src = 'style/endless_war_style01_main-menu_v6.png'
items.append(('title_trio_v6', 'bg', title_src, 'bg/title_trio_v6.avif', 1122))
items.append(('title_trio_compat', 'bg', title_src, 'bg/title_trio_v6.webp', 930, {'q': 76}))
for st in '1-2 2-1 2-2 3-1 3-2 4-1 4-2 5-1 5-2'.split():  # AR-050 選關主視覺（1-1 沿用 bg_title）
    items.append((f'keyart_{st}', 'bg', f'keyart/endless_war_keyart_{st}.png', f'bg/keyart_{st}.webp', 780, {'q': 70}))
items.append(('cg_cg01', 'bg', 'cinematics/endless_war_cg01_prologue-city.png', 'cg/cg01.webp', 780, {'q': 74}))
items.append(('cg_cg02', 'bg', 'cinematics/endless_war_cg02_first-mission.png', 'cg/cg02.webp', 780, {'q': 74}))
for c, f in (('cg03', 'cg03_zhuyan-rises_v2'), ('cg04', 'cg04_yueli-descends_v2'), ('cg05', 'cg05_the-bet_v2'), ('cg06', 'cg06_save-me_v2')):  # 1-2 首領戰劇情（總監 12-11 通過）
    items.append((f'cg_{c}', 'bg', f'cinematics/endless_war_{f}.png', f'cg/{c}.webp', 780, {'q': 74}))
for f in ('cg09_confession', 'cg10_kui-shield', 'cg11_fall', 'cg12_blame', 'cg13_shipo-defects', 'cg14_brother', 'cg15_father', 'cg16_shenting-returns', 'cg17_all-to-yueli', 'cg18_baichong-stays'):
    c = f.split('_', 1)[0]
    items.append((f'cg_{c}', 'bg', f'cinematics/endless_war_{f}.png', f'cg/{c}.webp', 780, {'q': 74}))
items.append(('cg_cg19', 'bg', 'cinematics/endless_war_cg19_carnival_v2.png', 'cg/cg19.webp', 780, {'q': 70}))
items.append(('bg_loading', 'bg', 'branding/endless_war_loading01_weiyan.png', 'bg/bg_loading.webp', 780, {'q': 72}))
items.append(('bg_kaiju', 'bg', 'concept/endless_war_kaiju01_city.png', 'bg/bg_kaiju.webp', 1440, {'q': 66}))
# 石破的對話立繪（AR-042）未交：頭像先從設定圖第一格表情裁切，立繪交件後改回 AVATAR_BOX
items.append(('avatar_shipo', 'avatar', 'sheet/endless_war_sheet06_shipo_v3_textless.png', 'portraits/avatar_shipo.webp', 128, {'q': 88, 'box': (1232, 1250, 250), 'keyout': True}))
for h, b in AVATAR_BOX.items():
    items.append((f'avatar_{h}', 'avatar', f'cinematics/endless_war_portrait_{h}_neutral.png', f'portraits/avatar_{h}.webp', 128, {'q': 88, 'box': b}))

# ── 2026-12-11 總監複審「可接」的已交件（使用者指示先接上，待使用者驗收）──
for n in 'result_panel result_failure_panel dialog_panel fragment_memory_frame base_party_frame base_codex_frame base_music_frame'.split():
    for part in ('resize', 'crest'):
        items.append((f'ui_{n}_{part}', 'ui', f'ui/endless_war_ui_{n}_v2_{part}.png', f'ui/v2/{n}_{part}.png', None))
for n in 'blessing_frame_common blessing_frame_rare blessing_frame_legendary dialog_nameplate dialog_choice_normal dialog_choice_pressed fragment_progress_frame common_tab_active common_tab_idle hud_boss_meter_frame hud_boss_meter_fill hud_overdrive_meter_fill'.split():
    items.append((f'ui_{n}', 'ui', f'ui/endless_war_ui_{n}_v2.png', f'ui/v2/{n}.png', None))
for i in range(1, 9):
    items.append((f'bless_card_{i:02d}', 'card', f'ui/ar040_v2/endless_war_ui_blessing_illustration_{i:02d}.png', f'bless/card_{i:02d}.webp', 400, {'q': 82}))
    items.append((f'bless_icon_{i:02d}', 'ui', f'ui/ar040_v2/endless_war_ui_blessing_icon_{i:02d}.png', f'bless/icon_{i:02d}.png', None))
for n in 'weiyan_featherkick shenting_chain baizhi_atk shipo_quake divine_bifang bond_weiyan_baizhi bond_yueli_weiyan'.split():
    items.append((f'icon_glyph_{n}', 'ui', f'icons/endless_war_icon_skill_{n}_v4_glyph_88.png', f'icons/glyph_{n}.png', None))
for a in ('speed', 'focus'):
    for o in ('portrait', 'landscape'):
        for t in ('ink', 'light'):
            items.append((f'fx_manga_{a}_{o}_{t}', 'ui', f'fx/endless_war_fx_manga_{a}_{o}_v2_{t}.png', f'fx/manga_{a}_{o}_{t}.webp', None, {'q': 80}))
for n in ('noise', 'flow'):
    items.append((f'fx_{n}_tile', 'ui', f'fx/endless_war_fx_{n}_tile_v1.png', f'fx/{n}_tile.png', None))
for n in 'joystick-base joystick-thumb hud-party-frame health-track health-fill hud-objective-frame hud-pause-frame'.split():  # 總監：HUD 改用已定案 AR-044 切片
    items.append((f'ui_ar044_{n}', 'ui', f'ui/endless_war_ar044_manga/{n}.png', f'ui/ar044/{n}.png', None))

for st in ('locked', 'unlocked'):  # AR-040 世界地圖兩態（顯示寬 390 CSS px ×2）
    items.append((f'ui_worldmap_{st}', 'bg', f'ui/ar040_v2/endless_war_ui_worldmap_{st}.png', f'ui/worldmap/worldmap_{st}.webp', 780, {'q': 62}))
for n in 'city deepsea storm earth kunlun mirror'.split():  # 六區節點：88 px（顯示 44 CSS px）
    items.append((f'ui_worldmap_node_{n}', 'ui', f'ui/ar040_v2/endless_war_ui_worldmap_node_{n}.png', f'ui/worldmap/node_{n}.png', None))

for n in 'foe_hpbar_frame foe_hpbar_fill foe_hpbar_fill_elite status_wet status_poison status_mark'.split():  # AR-051 D段
    items.append((f'ui_{n}', 'ui', f'ui/endless_war_ui_{n}_v1.png', f'ui/foe/{n}.png', None))

items.append(('ui_hud_glyph_atlas_v3', 'ui', 'icons/endless_war_icon_original_hud_glyph_atlas_v3.png', 'icons/hud_glyphs_v3.png', None))

def is_mask(i): return i.endswith('_mask')

cat, tb, ta = [], 0, 0
for (iid, kind, src, dst, size, *rest) in items:
    o = rest[0] if rest else {}
    sp, dp = os.path.join(SRC, src), os.path.join(RT, dst)
    if not os.path.exists(sp): print('MISSING', sp); sys.exit(1)
    os.makedirs(os.path.dirname(dp), exist_ok=True)
    im = Image.open(sp).convert('RGBA')
    if kind == 'avatar':
        cx, cy, e = o['box']; im = im.crop((cx - e // 2, cy - e // 2, cx + e // 2, cy + e // 2)).resize((size, size), Image.LANCZOS)
        if o.get('keyout'):  # 設定圖的淺灰底：從四角填滿相近淺色，改成透明
            from PIL import ImageDraw
            m = im.convert('RGB').copy()
            for c in [(0, 0), (size - 1, 0), (0, size - 1), (size - 1, size - 1), (size // 2, 0)]: ImageDraw.floodfill(m, c, (255, 0, 255), thresh=40)
            mask = Image.new('L', im.size, 255); px, mp = m.load(), mask.load()
            for y in range(size):
                for x in range(size):
                    if px[x, y] == (255, 0, 255): mp[x, y] = 0
            im.putalpha(Image.composite(im.getchannel('A'), mask, mask))
    elif kind == 'logo':
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()); im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
    elif kind == 'card':
        im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
    elif kind == 'bg':
        im = im.convert('RGB'); im = im.resize((size, round(im.height * size / im.width)), Image.LANCZOS)
    elif size:  # 長邊（立繪為高）縮到 size
        if kind == 'portrait': w, h = round(im.width * size / im.height), size
        else: w = h = size
        im = im.resize((w, h), Image.LANCZOS)
    if iid == 'title_sky':
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', sp, '-quality', str(o['q']), '-compression_level', '6', dp], check=True)
    elif dst.endswith('.avif'):
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', sp, '-pix_fmt', 'yuv444p',
                        '-c:v', 'libaom-av1', '-crf', '32', '-cpu-used', '5', '-still-picture', '1', dp], check=True)
    elif dst.endswith('.webp'): im.save(dp, 'WEBP', quality=o.get('q', 86), method=6, alpha_quality=100)
    elif is_mask(iid): Image.merge('LA', (Image.new('L', im.size, 255), im.getchannel('A'))).save(dp, optimize=True)
    elif kind == 'icon': im.quantize(256, method=Image.FASTOCTREE, dither=Image.NONE).save(dp, optimize=True)  # 128px 圖示：256 色調色盤（含 alpha），肉眼無差
    else: im.save(dp, optimize=True)
    b0, b1 = os.path.getsize(sp), os.path.getsize(dp); tb += b0; ta += b1
    cat.append({'id': iid, 'kind': kind, 'runtime': 'assets/runtime/pic/' + dst, 'source': 'assets/source/pic/' + src, 'px': list(im.size), 'bytesSource': b0, 'bytesRuntime': b1,
                'status': '待重畫（現版暫用）' if iid in PENDING else ('審稿預覽' if iid == 'cg_cg19' else '現役')})
out = {'version': 1, 'note': '素材用途 ID 對照：runtime 路徑固定，GPT 重畫後以同名放進 assets/source/pic 並重跑 tools/art/build-runtime.py。',
       'pending': sorted(PENDING), 'totals': {'bytesSource': tb, 'bytesRuntime': ta}, 'items': cat}
json.dump(out, open(os.path.join(ROOT, 'data/art-catalog.json'), 'w'), ensure_ascii=False, indent=1)
print(f'{len(cat)} files  source {tb/1024:.0f} KB -> runtime {ta/1024:.0f} KB')
