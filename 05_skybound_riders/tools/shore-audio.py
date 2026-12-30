"""Prepare the two original water recordings. Python 3, NumPy + SciPy."""
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfiltfilt
from scipy.ndimage import uniform_filter1d

root=Path(__file__).resolve().parents[1]/'assets'
for effect in ('03_spray','04_splash'):
    file='skybound_riders_sfx'+effect+'.wav'
    rate,stereo=wavfile.read(root/'source'/'sfx'/file)
    assert rate==48000 and stereo.shape[1]==2 and stereo.dtype==np.int16
    x=stereo.astype('float64')/32768
    x=sosfiltfilt(butter(2,62 if effect.startswith('03') else 35,btype='highpass',fs=rate,output='sos'),x,axis=0)
    if effect.startswith('03'):
        # Smooth the rising and falling swell, then overlap-add it at a
        # fractional offset. A continuous slice spans the loop boundary.
        rms=np.sqrt(np.maximum(1e-10,uniform_filter1d((x*x).mean(axis=1),size=rate//5)))
        x*=np.clip((.016/rms)**.7,.36,2.5)[:,None]
        reverse=x[::-1,::-1].copy()
        # Rolling brings both ends into the middle of the bed. Window the
        # splice before shifting, separately from the main loop crossfade.
        fade=np.sin(np.linspace(0,np.pi*.5,round(.036*rate)))[:,None]**2
        reverse[:len(fade)]*=fade
        reverse[-len(fade):]*=fade[::-1]
        other=np.roll(reverse,round(1.98*rate),axis=0)
        x+=other*.54
        n=round(.68*rate)
        phase=np.linspace(0,np.pi*.5,n)[:,None]
        x=np.vstack((x[-n:]*np.cos(phase)+x[:n]*np.sin(phase),x[n:-n]))
        x=np.roll(x,-round(.77*rate),axis=0)
        x*=min(.86/np.max(np.abs(x)),.052/np.sqrt((x*x).mean()))
    else:
        x=x[:round(rate*1.8)]
        x[-4800:]*=np.linspace(1,0,4800)[:,None]
        x*=.87/np.max(np.abs(x))
    wavfile.write(root/'runtime'/'audio'/'sfx'/file,rate,np.rint(x*32767).astype('int16'))
    print(file,len(x)/rate,'sec',round(10*np.log10((x*x).mean()),1),'dB RMS')
