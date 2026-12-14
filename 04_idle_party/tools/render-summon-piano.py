# Render the original cue. Requires Python NumPy, libfluidsynth 3 and TimGM6mb.
import ctypes as C, wave, math, random
import numpy as np
f=C.CDLL('libfluidsynth.so.3')
def bind(name, t, *args):
    g=getattr(f,name);g.restype=t;g.argtypes=args;return g
P=C.c_void_p; I=C.c_int; D=C.c_double
settings=bind('new_fluid_settings',P)()
bind('fluid_settings_setnum',I,P,C.c_char_p,D)(settings,b'synth.sample-rate',44100)
bind('fluid_settings_setnum',I,P,C.c_char_p,D)(settings,b'synth.gain',.8)
s=bind('new_fluid_synth',P,P)(settings)
bind('fluid_synth_sfload',I,P,C.c_char_p,I)(s,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)
prog=bind('fluid_synth_program_change',I,P,I,I)
note=bind('fluid_synth_noteon',I,P,I,I,I);off=bind('fluid_synth_noteoff',I,P,I,I)
cc=bind('fluid_synth_cc',I,P,I,I,I); play=bind('fluid_synth_write_float',I,P,I,P,I,I,P,I,I)
for ch,program,vol,pan in [(0,0,111,64),(1,10,33,84),(2,0,85,40)]:
    prog(s,ch,program);cc(s,ch,7,vol);cc(s,ch,10,pan)
beat=60/86; sr=44100; N=round(32*beat*sr)
chords=[[45,52,57,60,64,71],[41,48,53,57,60,64],[48,55,60,64,67,74],[43,50,55,59,62,69],[45,52,57,60,64,71],[41,48,53,57,60,67],[43,50,55,60,64,69],[43,50,55,59,62,71]]
melody=[[(.5,76,1.3),(2.0,74,.85),(3,71,.6)],[(.5,72,.9),(2,69,1.5)],[(.5,67,.7),(1.5,72,.85),(2.75,76,.95)],[(.5,74,1.1),(2.0,71,.8)],[(.5,76,.8),(1.5,79,.95),(3,76,.7)],[(.5,77,1.0),(2,76,1.55)],[(.5,74,1.0),(2,72,.85),(3,69,.68)],[(.5,71,1.4),(2.5,67,.95)]]
rng=random.Random(127);ev=[]
def add(t,k,dur,v,ch):
    st=round((t+.007*rng.random())*beat*sr);en=st+round(dur*beat*sr)
    ev.extend([(st,k,v,ch),(en,k,0,ch)])
for bar,chord in enumerate(chords):
    t=bar*4
    add(t,chord[0],1.9,65,2);add(t,chord[1],1.5,46,2)
    for i,n in enumerate([2,4,3,5,1,4]):
        add(t+.29+i*.59,chord[n],.72,49+(i%3)*3,0)
    for k,(when,p,d) in enumerate(melody[bar]):
        add(t+when,p,d,76 if k==0 else 67,0)
        if (bar,k) in [(0,0),(2,2),(4,1),(5,0),(7,0)]:add(t+when,p+12,.52,41,1)
    if bar==7: add(t+3.45,62,.46,44,0)
buf=np.zeros(((3*N),2),dtype=np.float32)
prev=0
def render(end):
    global prev
    if end>prev:
        ptr=buf.ctypes.data+prev*8
        play(s,end-prev,ptr,0,2,ptr,1,2)
    prev=end
for i,k,v,ch in sorted((i+n*N,k,v,ch) for n in range(3) for i,k,v,ch in ev if i+n*N<3*N):
    render(i)
    if v: note(s,ch,k,v)
    else: off(s,ch,k)
render(3*N)
mix=buf[N:2*N].copy()
# Carry reverb/decay across the loop seam. Use overlap between identical cycles.
l=2205
blend=np.linspace(0,1,l,dtype=np.float32)[:,None]
mix[-l:]=mix[-l:]*(1-blend)+buf[3*N-l:3*N]*blend
peak=np.max(np.abs(mix));mix=mix*(.82/max(peak,.001))
with wave.open('/tmp/sj-summon.wav','wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((mix*32767).astype('<i2').tobytes())
