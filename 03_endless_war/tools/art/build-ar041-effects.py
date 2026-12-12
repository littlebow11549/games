"""Compile AR-041 combat atlases from the illustrated plates. Requires Pillow, numpy and scipy."""
import argparse
import hashlib
import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parents[2]
FX = ROOT / "assets/source/pic/fx"
RUNTIME = ROOT / "assets/runtime/fx/elements"
# Each row chooses a plate and cell, followed by the number of frames and playback.
EFFECTS = [
    ("flame", "火焰", "elements", 0, 16, "loop"),
    ("fire_feather", "火羽", "elements", 1, 16, "loop"),
    ("lightning_blue", "藍白分岔閃電", None, 0, 4, "variant"),
    ("lightning_violet", "紫電分岔閃電", None, 0, 4, "variant"),
    ("foxfire", "青白狐火", "elements", 2, 8, "loop"),
    ("sacred_feather", "白金聖羽", "elements", 3, 8, "loop"),
    ("halo", "白金光環", "colossus", 4, 8, "loop"),
    ("splash", "水花", "elements", 4, 8, "loop"),
    ("wave", "浪線", "elements", 5, 8, "loop"),
    ("rocks", "岩塊", "matter", 0, 8, "loop"),
    ("shards", "碎石", "matter", 1, 8, "once"),
    ("beast_core", "獸核脈光", "matter", 2, 8, "loop"),
    ("awakening", "人性回歸", "matter", 3, 8, "once"),
    ("reverse_clock", "逆熵時鐘", "matter", 4, 12, "loop"),
    ("mirror_crack", "鏡面裂痕", "matter", 5, 4, "once"),
    ("building_dust", "建築碎裂塵爆", "colossus", 0, 16, "once"),
    ("wing_sweep", "火翼掃擊殘影", "colossus", 1, 8, "once"),
    ("footprint", "巨獸腳印衝擊", "colossus", 2, 8, "once"),
    ("dodge_echo", "閃避殘影", "colossus", 3, 4, "once"),
]
# These textures have a matching event in the currently playable combat code.
IN_GAME = {"flame", "fire_feather", "foxfire", "halo", "lightning_blue", "lightning_violet",
           "awakening", "beast_core", "dodge_echo"}


def crop_plate(plate, index, size):
    boundaries = {"elements": (508, 1025, 512), "matter": (507, 1029, 452), "colossus": (508, 1025, 492)}
    first, second, divider = boundaries[plate]
    with Image.open(FX / "ar041_effect_plates" / (plate + ".png")) as sheet:
        xs = (0, first, second, sheet.width)
        ys = (0, divider, sheet.height)
        row, col = divmod(index, 3)
        rgb = sheet.crop((xs[col], ys[row], xs[col+1], ys[row+1])).convert("RGB")
    pixels = np.float32(rgb)
    light = pixels.max(2)
    # Recover the straight-alpha color of soft glows rendered over a black plate.
    alpha = np.clip((light-6)/58, 0, 1)
    rgb = pixels / np.maximum(.001, alpha[:, :, None])
    rgba = Image.fromarray(np.uint8(np.dstack((np.clip(rgb, 0, 255), alpha*255))))
    bounds = rgba.getchannel("A").point(lambda a: 255 if a > 65 else 0).getbbox()
    rgba = rgba.crop(bounds)
    rgba.thumbnail((round(size*.77), round(size*.77)), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size))
    canvas.paste(rgba, ((size-rgba.width)//2, (size-rgba.height)//2))
    return np.asarray(canvas.convert("RGBa"), dtype=np.float32)


def lightning(size, variant, violet):
    # The emissive centre line stays on the same two endpoints for every variant.
    hi = size * 2
    rng = random.Random((873 if violet else 479) + variant)
    def kink(x0, y0, x1, y1, steps, amplitude):
        points = []
        for i in range(steps + 1):
            t = i / steps
            points.append(((x0+(x1-x0)*t)*hi, (y0+(y1-y0)*t +
                           math.sin(math.pi*t)*rng.uniform(-amplitude, amplitude))*hi))
        return points
    trunk = kink(.025,.5,.975,.5,29,.064)
    branches = []
    for j in [3,7,10,13,16,20,24]:
        x,y = np.array(trunk[j])/hi
        endx = min(.969, x+rng.uniform(.09,.18))
        endy = y+(-1 if j%2 else 1)*rng.uniform(.12,.26)
        branch = kink(x,y,endx,endy,9,.035)
        bx,by = np.array(branch[4])/hi
        branches.extend((branch, kink(bx,by,endx+.005,(by+endy)/2-.035,5,.021)))
    outer = (104, 66, 250) if violet else (73, 91, 250)
    inner = (209, 153, 255) if violet else (103, 225, 255)
    canvas = Image.new("RGB",(hi,hi))
    for width, color in [(.012,outer),(.005,inner),(.0022,(249,252,255))]:
        pen = ImageDraw.Draw(canvas)
        for p in branches: pen.line(p, fill=color, width=max(1,round(hi*width*.52)))
        pen.line(trunk, fill=color, width=max(1,round(hi*width)), joint="curve")
    raw = np.float32(canvas) + np.float32(canvas.filter(ImageFilter.GaussianBlur(hi*.009))) * 1.5
    rgb = np.uint8(np.clip(raw,0,255))
    alpha = rgb.max(2)
    straight = np.uint8(np.minimum(255,rgb.astype(float)*255 / np.maximum(1,alpha)[:,:,None]))
    return Image.fromarray(np.dstack((straight,alpha))).resize((size,size),Image.Resampling.LANCZOS)


def animate(source, key, t):
    side = source.shape[0]
    y,x = np.mgrid[:side,:side].astype(np.float32)
    x = (x+.5)/side-.5
    y = (y+.5)/side-.5
    phase = math.tau*t
    sin, cos = math.sin(phase), math.cos(phase)
    radius = np.hypot(x,y)
    opacity = 1
    if key in {"flame","foxfire","fire_feather","sacred_feather"}:
        bend = np.clip(.45-y,0,.92)**1.5
        x += .045*bend*np.sin(phase+11*y)
        y += (.014*cos + .011*np.sin(phase+17*x))*bend
    elif key in {"wave","splash","halo"}:
        x += .014*np.sin(phase+13*y)
        y += (.021 if key != "halo" else .009)*np.sin(phase+13*x)
    elif key in {"rocks","beast_core"}:
        x /= 1+.035*sin
        y = (y+.016*cos)/(1+.028*sin)
    elif key == "reverse_clock":
        # Inverse sample clockwise so the artwork travels anticlockwise.
        angle = phase + .07*np.sin(phase+radius*12)
        x,y = x*np.cos(angle)-y*np.sin(angle), x*np.sin(angle)+y*np.cos(angle)
    elif key in {"building_dust","shards","footprint","mirror_crack"}:
        if key == "mirror_crack":
            opacity = np.clip((.05+.58*t-radius)*24,0,1)
        else:
            spread = .32+.82*t**.61
            x /= spread
            y = (y-.12*(1-t)) / (.57+.48*t)
            if key == "building_dust":
                x += .016*t*np.sin(y*21+t*4)
                y += .018*t*np.sin(18*x-t*6)
            opacity = (1-.76*t**3)
    elif key == "awakening":
        opacity = np.clip((y+.43*t+.015)*20+.42,0,1)
        y += .085*t-.045
        x += .013*np.sin(11*y+5*t)
    elif key == "wing_sweep":
        angle=.8*(.5-t)
        x,y=x*math.cos(angle)-y*math.sin(angle),x*math.sin(angle)+y*math.cos(angle)
        opacity=np.clip((x+.1+.65*t)*11,0,1)*(1-.55*t**3)
    elif key == "dodge_echo":
        x -= .21*(t-.5)
        opacity=(1-.74*t)
    coords = ((y+.5)*side-.5,(x+.5)*side-.5)
    frame=np.stack([map_coordinates(source[:,:,c],coords,order=1,prefilter=False) for c in range(4)],axis=2)
    frame *= np.asarray(opacity)[...,None]
    return Image.fromarray(np.uint8(np.clip(frame,0,255)),mode="RGBa").convert("RGBA")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview",type=Path)
    args=parser.parse_args()
    records=ROOT/"assets/records/ar041_effects"
    records.mkdir(parents=True,exist_ok=True)
    RUNTIME.mkdir(parents=True,exist_ok=True)
    entries=[]
    previews=[]
    for key,label,plate,slot,count,playback in EFFECTS:
        side=512 if key=="dodge_echo" else 1024
        cols=2 if count<=4 else 4
        size=side//cols
        sheet=Image.new("RGBA",(side,side))
        source=crop_plate(plate,slot,size) if plate else None
        for i in range(count):
            t=i/(count if playback=="loop" else count-1)
            frame=animate(source,key,t) if plate else lightning(size,i,key.endswith("violet"))
            sheet.paste(frame,((i%cols)*size,(i//cols)*size))
            if i==count//2: previews.append((label,frame))
        path=FX/f"endless_war_fx_{key}_v1.png"
        sheet.save(path,compress_level=7)
        entry=dict(id=key,label=label,source=str(path.relative_to(ROOT)),width=side,height=side,
                   columns=cols,usedRows=math.ceil(count/cols),cell=size,frames=count,playback=playback,
                   fps=0 if playback=="variant" else 16 if count==16 else 12,anchor=[.5,.5],
                   sha256=hashlib.sha256(path.read_bytes()).hexdigest())
        if key in IN_GAME:
            target=RUNTIME/(key+".webp")
            sheet.save(target,lossless=True,method=4,exact=True)
            entry["runtime"]=str(target.relative_to(ROOT))
        entries.append(entry)
    (records/"manifest.json").write_text(json.dumps(dict(format="rgba8",order="row-major",effects=entries),
                                                         ensure_ascii=False,indent=2)+"\n")
    if args.preview:
        board=Image.new("RGB",(850,4*164),"#101b24")
        pen=ImageDraw.Draw(board)
        font=ImageFont.truetype("/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",16)
        for i,(label,frame) in enumerate(previews):
            x,y=(i%5)*170,(i//5)*164
            frame.thumbnail((150,139),Image.Resampling.LANCZOS)
            board.paste(frame,(x+(170-frame.width)//2,y+1),frame)
            pen.text((x+85,y+147),label,font=font,fill="#eddbb7",anchor="mm")
        board.save(args.preview)


if __name__ == "__main__":
    main()
