"""Bake river coverage, foliage coverage and downstream X slope in the AR-024 map space."""
from pathlib import Path

import cv2
import numpy as np

assets = Path(__file__).resolve().parents[1] / "assets"
source = assets / "source/pic/scene/map_1-1/brave_guy_scene02_campus-route-detail.png"
image = cv2.imread(str(source))
hue, sat, val = cv2.split(cv2.cvtColor(image, cv2.COLOR_BGR2HSV))
y, x = np.indices(hue.shape)
# Confine color selection to the stream. Blue greenhouse glazing and roof tiles stay static.
wet = ((hue >= 78) & (hue < 120) & (sat > 36) & (x < 347) & (y > 568) & (y < 1316))
wet = cv2.morphologyEx(wet.astype('uint8')*255, cv2.MORPH_CLOSE, np.ones((7,7),np.uint8))
count, labels, stats, _ = cv2.connectedComponentsWithStats(wet)
wet = (labels == (1+stats[1:,cv2.CC_STAT_AREA].argmax())).astype('uint8')*255
# Smooth the row-wise center of the actual water to follow both bends.
rows = wet.sum(axis=1)
valid = rows > 0
center = np.interp(y[:,0], y[valid,0], (wet*x).sum(axis=1)[valid]/rows[valid])
slope = np.gradient(cv2.GaussianBlur(center[:,None],(1,0),16).ravel())
direction = np.broadcast_to(np.clip(128+slope[:,None]*64,0,255).astype('uint8'),wet.shape)
green = ((hue >= 24) & (hue <= 79) & (sat > 58))
pink = ((hue >= 159) | (hue < 5)) & (sat > 31) & (val > 150)
# Blossom regions exclude roof tiles and the purple central paving.
groves = [(33,182,93,84),(207,20,62,50),(421,34,77,62),(803,31,63,60),(1101,49,52,67),
          (105,365,88,57),(465,361,58,52),(644,362,57,47),(468,465,57,55),(640,463,52,54),
          (942,494,65,54),(27,508,47,56),(1099,496,52,76),(50,918,64,66),(586,821,105,85),
          (359,1260,107,59),(1023,1138,91,63),(1086,779,54,75)]
canopy = np.zeros_like(wet)
for cx,cy,rx,ry in groves:
    cv2.ellipse(canopy,(cx,cy),(rx,ry),0,0,360,255,-1)
plants = np.where(green,164,0).astype('uint8')
plants[pink & (canopy > 0)] = 255
plants = cv2.morphologyEx(plants,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8))
plants[(wet > 0) | ((x > 853) & (x < 1017) & (y > 717) & (y < 1049))] = 0
mask = cv2.merge([direction,cv2.GaussianBlur(plants,(0,0),1.6),cv2.GaussianBlur(wet,(0,0),1.3)])
dest = assets / "runtime/stage-art/brave_guy_scene02_campus-motion.png"
cv2.imwrite(str(dest),cv2.resize(mask,(561,701),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_PNG_COMPRESSION,9])
print(dest.name, np.count_nonzero(wet), "river pixels")
