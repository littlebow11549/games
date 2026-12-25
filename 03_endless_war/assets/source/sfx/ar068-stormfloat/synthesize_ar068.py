"""Original AR-068 environmental SFX; deterministic synthesis; no external samples.
Run: python synthesize_ar068.py [output_directory]
Dependencies: numpy, scipy. Optional ffmpeg for integrated loudness verification.
"""
from pathlib import Path
import sys, json, math, wave, hashlib, zipfile, subprocess, re
import numpy as np
from scipy import signal
RATE=48000
OUT=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).resolve().parent
OUT.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(20261225068)

def time(n):return np.arange(n,dtype=np.float64)/RATE
def nsec(s):return int(round(s*RATE))
def unit(x):
    x=np.asarray(x,dtype=float);return x/(np.sqrt(np.mean(x*x))+1e-9)
def noise(n,lo,hi,order=3):
    a=rng.standard_normal(n)
    if lo<=0:
        sos=signal.butter(order,hi,fs=RATE,btype='lowpass',output='sos')
    elif hi>=RATE/2-1:
        sos=signal.butter(order,lo,fs=RATE,btype='highpass',output='sos')
    else:
        sos=signal.butter(order,[lo,hi],fs=RATE,btype='bandpass',output='sos')
    return unit(signal.sosfiltfilt(sos,a))
def env(t,start,attack,decay):
    u=t-start
    y=np.where(u>=0,(1-np.exp(-np.maximum(u,0)/max(attack,1e-5)))*np.exp(-np.maximum(u,0)/decay),0)
    return y/(np.max(y)+1e-9)
def smooth(s):
    s=np.clip(s,0,1)
    return s*s*(3-2*s)
def fade(x,ins=.008,outs=.10):
    x=x.copy();n=len(x);k=min(n//2,nsec(ins));j=min(n//2,nsec(outs))
    if k>1:x[:k]*=np.sin(np.linspace(0,np.pi/2,k))**2
    if j>1:x[-j:]*=np.cos(np.linspace(0,np.pi/2,j))**2
    return x
def bump(t,c,w):
    return np.exp(-0.5*((t-c)/w)**2)
def dc(x):
    return signal.sosfiltfilt(signal.butter(2,18,fs=RATE,btype='highpass',output='sos'),x)
def wav(p,x):
    # 16-bit little-endian PCM is compatible with Web Audio across mobile devices.
    y=np.clip(np.rint(x*32767),-32767,32767).astype('<i2')
    with wave.open(str(p),'wb') as f:
        f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(y.tobytes())
    return y.astype(float)/32768
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def db(v):return 20*np.log10(max(1e-12,float(v)))

# 1: near thunder. Uneven explosive lightning channel, not a single synthetic sine.
def near_thunder():
    t=time(nsec(2.8));n=len(t)
    snap=np.zeros(n);rattle=np.zeros(n);rolling=np.zeros(n)
    # distributed branches of the same lightning transient, irregular crack times
    for k,(at,vol,dt) in enumerate([(0.012,1,.035),(.035,.58,.018),(.075,.49,.025),(.139,.38,.042),(.227,.23,.055),(.31,.20,.07),(.48,.10,.08)]):
        snap+=vol*noise(n,380+30*k,8200-430*k)*env(t,at,.0007+.0005*k,dt)
        rattle+=(vol*.58)*noise(n,85,650)*env(t,at,.009,dt*2.5)
    lows=noise(n,25,118);mids=noise(n,82,365);grit=noise(n,240,1050)
    for at,vol,a,d in [(.07,.78,.07,.54),(.25,.66,.12,.42),(.55,.56,.15,.48),(.84,.32,.13,.51),(1.18,.36,.12,.43),(1.62,.22,.15,.37),(1.93,.13,.12,.31)]:
        rolling+=vol*(.74*lows+.32*mids)*env(t,at,a,d)
    # Irregular storm-cloud reverberation scatters short upper-mid transients.
    cloud=.24*grit*env(t,.12,.11,.65)*(1+.19*noise(n,1,8))
    return {'lightning_crack':.62*snap,'branching_rattle':.34*rattle,'deep_rolling_thunder':.72*rolling,'cloud_reverberation':cloud},-2.8,.004,.28

# 2: far thunder. Soft onset, long muddy branches, sharply suppressed high spectrum.
def far_thunder():
    t=time(nsec(2.8));n=len(t)
    base=noise(n,22,96);body=noise(n,65,265);top=noise(n,150,510)
    low=np.zeros(n);mid=np.zeros(n)
    for at,amp,a,d in [(.025,.43,.20,.72),(.31,.69,.19,.60),(.72,.49,.21,.52),(1.14,.27,.16,.46),(1.52,.18,.19,.35)]:
        low+=amp*base*env(t,at,a,d)
        mid+=amp*body*env(t,at+.04,a*1.17,d*1.04)
    tail=.09*top*env(t,.18,.22,.80)*(1+.17*noise(n,.8,6))
    return {'remote_low_roll':.76*low,'muffled_body':.30*mid,'scattered_distant_tail':tail},-9.8,.06,.35

# 3: fast electric-rail vehicle passing in mono.
# Source-frequency time resampled through physical Doppler curve, plus distance-weighted air and rail.
def train_pass():
    t=time(nsec(3));n=len(t);u=time(nsec(4.2));nn=len(u)
    # approximately 160 km/h and observer 11m laterally from track: +14% to -12% Doppler.
    speed=44.4;closest=1.42;dist=np.sqrt(11**2+(speed*(t-closest))**2)
    radial=speed*speed*(t-closest)/dist
    doppler=343/(343+radial)
    source_phase=np.cumsum(doppler)/RATE
    # Inharmonic traction-drive hum and motor whine, kept behind wheel noise.
    source_base=unit(.55*noise(nn,33,165)+.35*noise(nn,120,550)+.15*noise(nn,420,1050))
    amps=[(.065,91),(.052,181),(.024,272),(.020,397),(.013,692),(.010,1065)]
    motor=np.zeros(nn)
    slow=.012*np.sin(2*np.pi*2.5*u)+.007*np.sin(2*np.pi*6.2*u)
    for a,f in amps:
        ph=2*np.pi*f*np.cumsum((1+slow))/RATE+rng.uniform(0,2*np.pi)
        motor+=a*np.sin(ph)
    wheel=noise(nn,120,1000)*.37+noise(nn,360,2600)*.14
    rolling_mod=.67+.18*np.sin(2*np.pi*16.8*u+.4)+.11*np.sin(2*np.pi*27.5*u)
    wheel*=rolling_mod
    joints=np.zeros(nn)
    at=.075
    while at<4.18:
        strength=rng.uniform(.55,1)
        # staggered double clacks from two axle groups, broad resonant metallic impulse
        for offset,amt in [(0,1),(.021,.47)]:
            tt=u-at-offset
            j=np.maximum(tt,0)
            e=(tt>=0)*(1-np.exp(-j/.0007))*np.exp(-j/rng.uniform(.022,.045))
            click=(.53*noise(nn,400,3250)+.20*np.sin(2*np.pi*rng.uniform(420,740)*j)+.15*noise(nn,85,300))
            joints+=strength*amt*e*click
        at+=rng.uniform(.095,.155)
    scale=(11/dist)**.85
    pass_envelope=scale*smooth(t/.13)*smooth((3-t)/.24)
    # Doppler all emitted components using one propagation time mapping.
    def resample(x):return np.interp(source_phase,u,x)
    main=.69*resample(source_base)*pass_envelope
    harmonics=2.0*resample(motor)*pass_envelope
    rattle=.72*resample(wheel+joints*.43)*pass_envelope
    # Turbulence is stronger at closest approach and disperses quickly.
    air=(.47*noise(n,110,1300)+.29*noise(n,850,4750))*pass_envelope**1.65
    # Lower high-air content while vehicle is far away.
    air*=.72+.28*bump(t,closest,.35)
    return {'traction_and_rolling_body':main,'doppler_motor_hum':harmonics,'axle_and_rail_clatter':rattle,'air_displacement':air},-4.5,.035,.16

# 4: repeating electromechanical railroad gate signal, no musical phrase.
# Circularly fold strikes over exact 1.5s period; previous-cycle ringing carries seamlessly into next cycle.
def signal_bell():
    n=nsec(1.5);m=nsec(4.5);t=time(m)
    ring=np.zeros(m)
    # Inharmonic cast-metal shell resonances, with overtones decaying quicker than the body.
    modes=[(431,.12,.56),(861,.75,.37),(1101,.28,.24),(1278,.18,.28),(1732,.30,.22),(2290,.17,.14),(2821,.14,.105),(3991,.055,.065)]
    for f,a,d in modes:
        ring+=a*np.sin(2*np.pi*f*t+rng.uniform(0,.20))*(1-np.exp(-t/.0016))*np.exp(-t/d)
    click=.23*noise(m,760,4900)*(1-np.exp(-t/.00045))*np.exp(-t/.013)
    armature=.12*noise(m,145,1150)*env(t,.016,.002,.039)
    ring=fade(ring,.001,.10);click=fade(click,.001,.10);armature=fade(armature,.001,.10)
    def fold(x,shift):
        y=np.zeros(n);np.add.at(y,(np.arange(len(x))+int(shift*RATE))%n,x)
        return y
    # A two-strike periodic warning. The same physical bell is struck twice per 1.5s.
    strikes=[(.055,1),(.805,.84)]
    reson=np.zeros(n);mechanical=np.zeros(n)
    for at,s in strikes:
        reson+=s*fold(ring,at);mechanical+=s*fold(click+armature,at)
    # No endpoint fade: a circular, continuous periodic waveform.
    reson-=np.mean(reson);mechanical-=np.mean(mechanical)
    return {'cast_bell_modes':reson,'electromechanical_strikes':mechanical},-7.2,0,0

# 5: storm gust, wind moving rapidly around a high stone walkway.
def strong_gust():
    t=time(nsec(1.5));n=len(t)
    volume=(.70*bump(t,.52,.27)+.44*bump(t,.80,.20)+.12*bump(t,1.08,.22))
    volume*=smooth(t/.105)*smooth((1.5-t)/.29)
    flutter=1+.17*noise(n,2,13)
    body=(.59*noise(n,75,630)+.20*noise(n,26,120))*volume*flutter
    air=.30*noise(n,550,4900)*volume*(.75+.24*bump(t,.61,.19))*(1+.11*noise(n,4,20))
    eddy=(.11*noise(n,185,295)+.08*noise(n,310,470)+.035*noise(n,780,1300))*volume*(1+.19*noise(n,2,9))
    return {'heavy_airflow':body,'rushing_high_air':air,'stone_edge_turbulence':eddy},-6.0,.025,.15

jobs=[('sfx_env_thunder_near',near_thunder),('sfx_env_thunder_far',far_thunder),('sfx_env_train_pass',train_pass),('sfx_env_train_bell',signal_bell),('sfx_env_gust',strong_gust)]
masters={};stems={};metrics={}
for name,builder in jobs:
    layers,peakdb,attack,release=builder()
    circular=name.endswith('bell')
    # Same processing and gain on all stems maintains exact dry-sum routing.
    fixed={k:(np.asarray(v)-np.mean(v) if circular else fade(dc(v),attack,release)) for k,v in layers.items()}
    summed=np.sum(list(fixed.values()),axis=0)
    if circular:
        # Choose a near-zero phase around the period boundary so starting the loop from silence also avoids a click.
        search=np.arange(1,nsec(.012));cost=np.abs(summed[search])+np.abs(summed[search-1])+.25*np.abs(summed[search]-summed[search-1])
        offset=int(search[np.argmin(cost)])
        fixed={k:np.roll(v,-offset) for k,v in fixed.items()}
        summed=np.roll(summed,-offset)
    # Transparent peak staging with no crushing limiter. Near thunder deliberately louder than far.
    gain=10**(peakdb/20)/np.max(np.abs(summed))
    summed*=gain
    for k,v in fixed.items():stems[name+'__'+k]=(v*gain).astype(np.float32)
    p=OUT/(name+'.wav');decoded=wav(p,summed);masters[name]=decoded
    freq,ps=signal.welch(decoded,RATE,nperseg=min(4096,len(decoded)))
    pos=freq>0
    centroid=float(np.sum(freq[pos]*ps[pos])/np.sum(ps[pos]))
    peak=float(np.max(np.abs(decoded)));rms=float(np.sqrt(np.mean(decoded*decoded)))
    frame=nsec(.05)
    frame_rms=[float(np.sqrt(np.mean(decoded[i:i+frame]**2))) for i in range(0,len(decoded),frame)]
    ent={'file':p.name,'sha256':sha(p),'bytes':p.stat().st_size,'sample_rate_hz':RATE,'channels':1,'pcm_bits':16,
      'samples':len(decoded),'duration_sec':len(decoded)/RATE,'peak_dbfs':round(db(peak),3),'rms_dbfs':round(db(rms),3),
      'dc_mean':float(np.mean(decoded)),'clip_samples':int(np.sum(np.abs(decoded)>=.9999)),
      'power_weighted_centroid_hz':round(centroid,1),'first_sample':float(decoded[0]),'last_sample':float(decoded[-1]),
      'max_50ms_rms_dbfs':round(db(max(frame_rms)),3),'last_50ms_rms_dbfs':round(db(frame_rms[-1]),3),
      'layers':list(fixed),'loop':circular,'seed':20261225068}
    if circular:
        diff=np.diff(decoded);seam=float(decoded[0]-decoded[-1])
        ent.update(loop_start_sample=0,loop_end_sample_exclusive=len(decoded),boundary_step=seam,
            diff_99pct=float(np.quantile(np.abs(diff),.99)),boundary_step_dbfs=round(db(abs(seam)),3),
            boundary_step_le_p99=bool(abs(seam)<=np.quantile(np.abs(diff),.99)))
    try:
        result=subprocess.run(['ffmpeg','-hide_banner','-i',str(p),'-af','loudnorm=I=-23:TP=-1.0:LRA=7:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
        match=re.findall(r'\{[\s\S]*?\}',result.stderr)
        d=json.loads(match[-1]);ent['input_integrated_lufs']=float(d['input_i']);ent['input_true_peak_dbtp']=float(d['input_tp'])
    except Exception as e:ent['loudnorm_note']='not available: '+str(e)
    with wave.open(str(p),'rb') as w:assert (w.getframerate(),w.getnchannels(),w.getsampwidth(),w.getnframes())==(RATE,1,2,len(decoded))
    assert ent['clip_samples']==0 and len(decoded)>0
    if circular:assert ent['boundary_step_le_p99']
    else:assert decoded[0]==0 and decoded[-1]==0
    metrics[name]=ent;print(name,ent,flush=True)
np.savez_compressed(OUT/'source_layers_float32.npz',**stems)
# Combined audition, with the bell cycled three times at native boundary. No voice/music and no normalization between cues.
sil=np.zeros(nsec(.52))
preview=np.concatenate([masters[jobs[0][0]],sil,masters[jobs[1][0]],sil,masters[jobs[2][0]],sil,np.tile(masters[jobs[3][0]],3),sil,masters[jobs[4][0]]])
wav(OUT/'AR068_環境音_依序試聽.wav',preview)
# Exact marker times for review.
start=0;timeline=[]
for k,(name,_) in enumerate(jobs):
    d=len(masters[name])/RATE*(3 if name.endswith('bell') else 1)
    timeline.append({'name':name,'start_sec':round(start,3),'end_sec':round(start+d,3)})
    start+=d+(.52 if k<4 else 0)
data={'task':'AR-068','engine':'Python NumPy/SciPy original deterministic procedural synthesis','seed':20261225068,
      'usage_rights':'No external samples, recordings, music, voices, or paid services; generated from independent noise and resonant synthesis for the user project.',
      'notes':'48kHz mono PCM16, original nonloop masters fade to zero, bell circular overlap and exact sample loop. No runtime integration/deployment or physical speaker audition.',
      'assets':metrics,'audition_timeline':timeline,'stems_file':'source_layers_float32.npz'}
(OUT/'validation_manifest.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
print('PREVIEW',timeline,flush=True)
