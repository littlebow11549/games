"""Seamless equal-power crossfade for the shipped PCM slipstream."""
from pathlib import Path
import wave
import math
import array

assets = Path(__file__).resolve().parents[1]/'assets'
name='skybound_riders_sfx01_wind.wav'
with wave.open(str(assets/'source/sfx'/name), 'rb') as wav:
    params = wav.getparams()
    assert params.nchannels == 2 and params.sampwidth == 2
    samples = array.array('h', wav.readframes(params.nframes))
cut = round(1.3*params.framerate)*2
out = samples[cut:-cut]
for i in range(cut):
    a=(i//2)/(cut//2-1)*math.pi*.5
    out.append(round(samples[i-cut]*math.cos(a)+samples[i]*math.sin(a)))
assert len(out)==len(samples)-cut
with wave.open(str(assets/'runtime/audio/sfx'/name), 'wb') as wav:
    wav.setparams(params)
    wav.writeframes(out)
print(round(len(out)/2/params.framerate,3), 's', max(abs(out[i]-out[i-2]) for i in range(2)), 'join step')
