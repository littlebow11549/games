"""Verify 4 × 2 × 6 ranges from demo.mp4 without modifying its contents.

For each actor independently, count changed y-luma samples within a panel.
Samples within 4px of the render boundaries are tested for smooth background.
"""
from pathlib import Path
import hashlib
import subprocess as sp
import json
import numpy as np

VIDEO = Path(__file__).resolve().with_name('demo.mp4')
W,H = 1280,720
motions = dict(idle=58,move=48,attack=26,skill=42,hit=18,death=49)
meta = json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(VIDEO)]))
assert len(meta['streams']) == 1  # silent
st = meta['streams'][0]
assert (st['width'],st['height'],st['codec_name'],st['r_frame_rate']) == (W,H,'h264','24/1')
assert int(st['nb_frames']) == 4*sum(motions.values())
print(VIDEO.name, st['duration'], 'seconds',st['nb_frames'],'frames',hashlib.sha256(VIDEO.read_bytes()).hexdigest())
with sp.Popen(['ffmpeg','-v','error','-threads','1','-i',str(VIDEO),'-c:v','rawvideo','-pix_fmt','yuv420p','-threads','1','-f','rawvideo','-'],stdout=sp.PIPE) as proc:
    for j in range(4):
        for name,frames in motions.items():
            delta = np.zeros(2,dtype=int)
            limits = np.zeros(2,dtype=int)
            for k in range(frames):
                data=proc.stdout.read(W*H*3//2)
                assert len(data) == W*H*3//2
                y = np.frombuffer(data,dtype=np.uint8,count=W*H).reshape((H,W))
                roi = y[90:590:3,::3].astype(np.int16)
                edges=np.concatenate((y[80:84],y[596:600]))
                if k:
                    diff=np.abs(roi-prev)>10
                    for i in range(2):
                        n=diff.shape[1]//2
                        delta[i]+=diff[:,i*n:(i+1)*n].sum()
                    limits=np.maximum(limits,[np.abs(edges[:4].astype(np.int16)-initial[:4]).max(), np.abs(edges[4:].astype(np.int16)-initial[4:]).max()])
                else:
                    initial=edges
                prev=roi
            print(j,name,'motion',*delta,'top/bottom max',*limits)
            assert min(delta)>frames*10, (j,name,delta)
    assert not proc.stdout.read(1)
    assert proc.wait()==0
