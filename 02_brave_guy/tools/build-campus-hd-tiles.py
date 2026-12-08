"""Register four AR-025 paintings to AR-024, blend their overlaps, and pack lossless GPU tiles.

Requires numpy, opencv-python-headless and Pillow with WebP. Run from any directory.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

GAME = Path(__file__).resolve().parents[1]
SOURCE = GAME / "assets/source/pic/scene/map_1-1"
RUNTIME = GAME / "assets/runtime/stage-art"
PREFIX = "brave_guy_scene02_campus-hd-"
ORIGINS = {"nw": (0, 0), "ne": (497, 0), "sw": (0, 637), "se": (497, 637)}
CROP_W, CROP_H = 625, 765
GUTTER = 16


def read(path):
    with Image.open(path) as image:
        return np.asarray(image.convert("RGB"))


def gray(rgb):
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)


def register(painting, crop, width, height):
    # Find the affine crop shift first. Dense, smoothed residual flow follows irregular masonry.
    crop_h, crop_w = crop.shape[:2]
    small = cv2.resize(painting, (crop_w, crop_h), interpolation=cv2.INTER_AREA)
    original, candidate = gray(crop), gray(small)
    sift = cv2.SIFT_create(4500)
    ref_kp, ref_desc = sift.detectAndCompute(original, None)
    new_kp, new_desc = sift.detectAndCompute(candidate, None)
    pairs = cv2.BFMatcher().knnMatch(ref_desc, new_desc, k=2)
    matches = [a for a,b in pairs if a.distance < .76*b.distance]
    if len(matches) < 20:
        raise ValueError("Insufficient shared landmarks for registration")
    affine, inliers = cv2.estimateAffine2D(
        np.float32([ref_kp[m.queryIdx].pt for m in matches]),
        np.float32([new_kp[m.trainIdx].pt for m in matches]), ransacReprojThreshold=2.3)
    if affine is None or inliers.sum() < 18:
        raise ValueError("Unstable crop registration")

    yy, xx = np.indices((crop_h, crop_w), dtype=np.float32)
    mx = affine[0,0]*xx + affine[0,1]*yy + affine[0,2]
    my = affine[1,0]*xx + affine[1,1]*yy + affine[1,2]
    aligned = cv2.remap(candidate, mx.astype('f'), my.astype('f'), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101)
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(original, aligned, None)
    flow = cv2.GaussianBlur(flow, (0,0), 1.6)
    xx, yy = xx+flow[:,:,0], yy+flow[:,:,1]
    mx = (affine[0,0]*xx + affine[0,1]*yy + affine[0,2]+.5) * painting.shape[1]/crop_w-.5
    my = (affine[1,0]*xx + affine[1,1]*yy + affine[1,2]+.5) * painting.shape[0]/crop_h-.5
    mx = cv2.resize(mx.astype('f'), (width,height))
    my = cv2.resize(my.astype('f'), (width,height))
    drawn = cv2.remap(painting, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT_101).astype('f')
    base = cv2.resize(crop, (width,height), interpolation=cv2.INTER_LANCZOS4).astype('f')
    # Retain the approved palette. Near any material or outline that the redraw moved too far,
    # keep the original structure while transferring fine surface detail from the painting.
    delta = drawn-base
    fine = delta-cv2.GaussianBlur(delta,(0,0),2.0)
    middle = delta-fine-cv2.GaussianBlur(delta,(0,0),15)
    mismatch = cv2.GaussianBlur(np.abs(delta).mean(axis=2),(0,0),4)
    confidence = np.clip((52-mismatch)/34,.12,1)[...,None]
    distance = np.minimum.reduce([mx,my,painting.shape[1]-1-mx,painting.shape[0]-1-my])
    coverage = np.clip(distance/8,0,1)[...,None]
    corrected = base+coverage*(fine+confidence*middle)
    return np.clip(corrected,0,255).astype('uint8'), int(inliers.sum())


def join_horizontal(left, right, offset):
    """Find a low-disagreement seam inside the overlap; feather frequencies at their own scales."""
    overlap = left.shape[1]-offset
    a, b = left[:,offset:].astype('f'), right[:,:overlap].astype('f')
    diff = cv2.GaussianBlur(np.abs(a-b).mean(axis=2),(0,0),2)
    height,width = diff.shape
    # Keep distance from both input crop edges.
    margin = width//5
    cost = diff[:,margin:width-margin].copy()
    parent = np.zeros(cost.shape,np.int8)
    for y in range(1,height):
        p = np.pad(cost[y-1],1,constant_values=1e9)
        choices = np.stack([p[:-2]+.35,p[1:-1],p[2:]+.35])
        parent[y] = np.argmin(choices,axis=0)-1
        cost[y] += choices.min(axis=0)
    column = int(cost[-1].argmin())
    seam = np.empty(height,int)
    for y in range(height-1,-1,-1):
        seam[y] = column+margin
        column += int(parent[y,column])
    mask = (np.arange(width)[None,:] >= seam[:,None]).astype('f')
    sharp = cv2.GaussianBlur(mask,(0,0),3)[...,None]
    broad = cv2.GaussianBlur(mask,(0,0),12)[...,None]
    low = cv2.GaussianBlur(b-a,(0,0),5)
    mixed = a + sharp*(b-a-low) + broad*low
    return np.concatenate([left[:,:offset],np.clip(mixed,0,255).round().astype('uint8'),right[:,overlap:]],axis=1)


def build():
    cv2.setRNGSeed(42)
    master = read(SOURCE / "brave_guy_scene02_campus-route-detail.png")
    raw = {k:read(SOURCE / f"{PREFIX}{k}.png") for k in ORIGINS}
    scale = min(min(img.shape[1]/CROP_W,img.shape[0]/CROP_H) for img in raw.values())
    # Each content pane must fit inside the native detail density of every redraw.
    half_w, half_h = int(561*scale), int(701*scale)
    full_w, full_h = 2*half_w, 2*half_h
    off_x, off_y = round(497*full_w/1122),round(637*full_h/1402)
    tiles = {}
    for name,(x,y) in ORIGINS.items():
        crop = master[y:y+CROP_H,x:x+CROP_W]
        tiles[name],n = register(raw[name],crop,full_w-off_x,full_h-off_y)
        print(f"{name}: source {raw[name].shape[1]}x{raw[name].shape[0]}, {n} matching landmarks")
    north = join_horizontal(tiles['nw'],tiles['ne'],off_x)
    south = join_horizontal(tiles['sw'],tiles['se'],off_x)
    atlas = join_horizontal(north.transpose(1,0,2),south.transpose(1,0,2),off_y).transpose(1,0,2)
    # Neighbor pixels extend outside each drawable tile. Bilinear and mip filtering can sample
    # across a GPU texture edge without introducing a dark border or a line of clamped color.
    padded = np.pad(atlas,((GUTTER,GUTTER),(GUTTER,GUTTER),(0,0)),mode='edge')
    for name in ORIGINS:
        x = half_w if name.endswith('e') else 0
        y = half_h if name.startswith('s') else 0
        tile = padded[y:y+half_h+2*GUTTER,x:x+half_w+2*GUTTER]
        path = RUNTIME / f"{PREFIX}{name}.webp"
        Image.fromarray(tile).save(path,lossless=True,method=6)
        if not np.array_equal(read(path),tile):
            raise ValueError(f"Pixel mismatch in {name}")
    print(f"atlas {full_w}x{full_h}; tile content {half_w}x{half_h}; filtering border {GUTTER}px")


if __name__ == "__main__":
    build()
