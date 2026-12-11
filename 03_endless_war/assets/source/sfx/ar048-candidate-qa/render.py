from pathlib import Path
from scipy import signal
from scipy.io import wavfile
import numpy as np, subprocess, re, json,csv,hashlib
SR=44100
out=Path('交付/WAV')
out.mkdir(parents=True,exist_ok=True)
spec=json.loads(Path('catalog.json').read_text())
def time(s): return np.arange(round(s*SR))/SR
def curve(t,x,y):return np.interp(t,x,y)
def nd(r,t,low,high):
    n=len(t);f=np.fft.rfftfreq(n,1/SR)
    w=(f/np.maximum(f+low,1e-10))**2/(1+(f/high)**4)
    z=np.fft.irfft(np.fft.rfft(r.standard_normal(n))*w,n);return z/(np.std(z)+1e-9)
def band(r,t,f,q):
    b,a=signal.iirpeak(f,q,fs=SR);y=signal.lfilter(b,a,r.standard_normal(len(t)));return y/(np.std(y)+1e-9)
def tick(r,t,x,h=.045,f=700):
    d=t-x;u=np.maximum(d,0)
    y=(.35*np.sin(2*np.pi*f*u)+.16*np.sin(2*np.pi*f*1.59*u)+.22*nd(r,t,310,4800))
    return y*np.exp(-u/h)*(1-np.exp(-u/.0017))*(d>=0)
def thud(r,t,x,h=.15):
    d=t-x;u=np.maximum(d,0)
    y=.65*np.sin(2*np.pi*(43*u+21*.045*(1-np.exp(-u/.045))))+.24*nd(r,t,65,760)
    return y*np.exp(-u/h)*(1-np.exp(-u/.0025))*(d>=0)
def pulse(t,x,att,fall):
    u=np.maximum(t-x,0);return (1-np.exp(-u/att))*np.exp(-u/fall)
def growl(r,t,base,shape,formants,scratch=.37):
    dur=t[-1]; y=0;phase=2*np.pi*np.cumsum(base*curve(t,[0,dur*.14,dur*.58,dur],[.80,1.13,.91,.64])*(1+.08*np.sin(2*np.pi*19*t)+.03*np.sin(2*np.pi*37*t)))/SR
    for j in range(1,19):
        f=j*base
        rweight=max(.037,sum(w*np.exp(-.5*((f-a)/b)**2) for a,b,w in formants))
        y+=rweight/j**.45*np.sin(j*phase+r.uniform(-np.pi,np.pi))
    y=(np.tanh(y*.81)+scratch*band(r,t,formants[1][0],2.4)+scratch*.63*nd(r,t,160,2700))
    am=1-.27*np.sin(2*np.pi*26*t)**2-.12*np.sin(2*np.pi*39*t)**2
    return y*am*curve(t,[v*dur for v in shape[0]],shape[1])
def stereo_amb(id,r,t):
    x=[]
    for ch in [0,1]:
        drift=.83+.13*np.sin(2*np.pi*(.2*t+ch*.27))+.07*np.cos(2*np.pi*(.35*t+ch*.11))
        if "neon" in id:
            s=(.42*np.sin(2*np.pi*60*t)+.22*np.sin(2*np.pi*120*t+ch*.15)+.09*np.sin(2*np.pi*240*t)+.063*np.sin(2*np.pi*360*t))*drift+.19*nd(r,t,120,860)+.082*nd(r,t,1100,4200)*drift
        elif "rain" in id:
            s=.45*nd(r,t,220,7300)+.19*nd(r,t,80,1650)*drift
            # Circular granular rain droplets: overlaps wrap across the loop.
            for _ in range(390):
                n=r.integers(0,len(t)); f=r.uniform(850,4300);dt=r.uniform(.016,.061);u=time(dt)
                k=(np.sin(2*np.pi*(f*u*.76+.001*f*(1-np.exp(-u/.004))))+.42*np.sin(2*np.pi*(f*1.56)*u))*np.exp(-u/(dt*.21))*np.sin(np.minimum(1,u/.003)*np.pi/2)
                s[(n+np.arange(len(k)))%len(t)]+=r.uniform(.04,.25)*k
        else:
            s=.47*nd(r,t,180,5600)*drift+.14*nd(r,t,70,410)+.25*np.sin(2*np.pi*46*t+ch*.12)+.10*np.sin(2*np.pi*92*t)
        x.append(s)
    y=np.stack(x,axis=1)
    # End at the actual first sample. Remove local derivative discontinuity at the join.
    n=256; e=np.linspace(0,1,n)[:,None]
    close=y[0]+(np.arange(-n+1,1)[:,None])*(y[1]-y[0])*.02
    y[-n:]=y[-n:]*(1-e**8)+close*e**8
    y[-1]=y[0]
    return y
def fx(id,r,t,v):
    l=t[-1]; ph=r.uniform(.90,1.13); rush=nd(r,t,190,3900)
    if 'vent_burst' in id:
        return .38*tick(r,t,0,.060,380*ph)+.22*thud(r,t,.038,.18)+nd(r,t,510,8350)*pulse(t,.075,.035,.48+.10*v)+.21*band(r,t,820*ph,3)*pulse(t,.1,.09,.34)
    if 'door_open' in id:
        motor=curve(t,[0,.1,.24,.65,1.00,1.30],[0,0,.9,.84,.64,0])
        step=2*np.pi*np.cumsum(curve(t,[0,.1,.25,1.2,1.5],[72,72,129,88,59]))/SR
        return .38*tick(r,t,0,.13,530*ph)+.24*tick(r,t,.085,.082,875*ph)+motor*(.37*nd(r,t,210,3100)+.30*np.sin(step)+.09*np.sin(step*2.01))+.53*tick(r,t,1.13,.10,270*ph)+.28*thud(r,t,1.14,.067)
    if 'e02_' in id or 'hatch' in id:
        wet=nd(r,t,170,2100); s=.28*wet*pulse(t,0,.008,.35)
        for i in range(4 if 'hatch' in id else 5):
            k=.014+i*.045+r.uniform(0,.023);u=np.maximum(t-k,0)
            frm=r.uniform(180,420)*ph; g=2*np.pi*(frm*u+frm*.008*(1-np.exp(-u/.015)))
            s+=(.24*np.sin(g)+.13*np.sin(2.12*g)+.09*wet)*pulse(t,k,.004,.039+v*.005)
        if 'e02_' in id:s+=.62*nd(r,t,840,8400)*pulse(t,.17,.008,.23)
        else:s+=.55*tick(r,t,.25,.045,310*ph)+.18*wet*pulse(t,.255,.045,.10)
        return s
    if 'e05_' in id:
        g=2*np.pi*np.cumsum(curve(t,[0,.05,.16,.29,.43,l],[450,630,1150,770,570,300])*ph)/SR
        return (.22*np.sin(g)+.11*np.sin(2.11*g)+.27*band(r,t,2100,3))*pulse(t,0,.008,.19)*(1-.36*np.sin(2*np.pi*23*t)**2)+.57*rush*pulse(t,.28,.037,.18)
    if 'e07_' in id:
        g=2*np.pi*np.cumsum(curve(t,[0,.10,.25,.38,.40,l],[170,220,600,1700,2700,320]))/SR
        ramp=curve(t,[0,.025,.15,.38,.405,l],[0,.02,.22,.53,0,0])
        return .65*tick(r,t,0,.039,1180*ph)+ramp*np.sin(g)+pulse(t,.385,.0018,.095)*(.78*nd(r,t,400,7900)+.55*np.sin(g))+.22*thud(r,t,.405,.085)
    if 'e01_' in id:
        return .62*growl(r,t,89*ph,([0,.045,.26,.5,1],[0,1,.78,.07,0]),[(232,117,.46),(660,260,.69),(1240,510,.58)])+.32*rush*pulse(t,.31,.039,.19)+sum(.48*thud(r,t,k,.043) for k in [.34,.47,.58,.68])
    if 'e06_' in id or 'roar_low' in id:
        s=growl(r,t,(62 if 'e06_' in id else 58)*ph,([0,.03,.26,.40,.65,.84,1],[0,.82,1,.71,.93,.29,0]),[(155,92,.73),(465,190,.74),(970,320,.59)],.44)
        return s+(.54*thud(r,t,.62,.067) if 'e06_' in id else .25*thud(r,t,.08,.19))
    if 'zy_roar' in id:
        s=growl(r,t,104*ph,([0,.04,.10,.22,.4,.57,1],[0,.72,.97,.75,1,.64,0]),[(248,94,.31),(760,150,1.0),(1570,350,.60)],.51)
        return s+.30*rush*pulse(t,.54,.047,.15)
    if 'grunt' in id:
        return .72*growl(r,t,82*ph,([0,.045,.14,.36,.56,1],[0,1,.89,.41,.12,0]),[(185,100,.33),(540,160,.81),(1140,300,.63)],.41)+.47*rush*pulse(t,.06,.014,.12)
    if 'hurt' in id:
        return .67*growl(r,t,124*ph,([0,.05,.15,.38,.64,1],[0,.96,1,.59,.14,0]),[(239,114,.42),(820,211,.88),(1430,316,.77)],.43)+.43*thud(r,t,.01,.08)
    if id.endswith('_die'):
        s=growl(r,t,75*ph,([0,.012,.08,.27,.54,.70,.85,1],[0,.96,1,.83,.33,.16,.04,0]),[(177,105,.46),(470,205,.93),(1170,380,.38)],.36)
        return .86*s+.72*thud(r,t,1.83,.37)+.43*nd(r,t,85,1050)*pulse(t,1.8,.016,.30)+sum(.36*tick(r,t,k,.06,f*ph) for k,f in [(1.95,1280),(2.10,1800),(2.29,960)])
    raise ValueError(id)
def meter(path):
    s=subprocess.run(['ffmpeg','-hide_banner','-i',str(path),'-af','ebur128=peak=true','-f','null','-'],stderr=subprocess.PIPE,stdout=subprocess.DEVNULL,text=True,check=True).stderr.split('Summary:')[-1]
    return [float(g) for g in re.search(r'I:\s+(-?\d+\.\d+).*Peak:\s+(-?\d+\.\d+)',s,re.S).groups()]
def write(path,y):
    wavfile.write(path,SR,(np.clip(y,-.9999,.9999)*32767).round().astype(np.int16))
rows=[]; preview=[]
for i,a in enumerate(spec):
  id=a['id'];t=time(a['sec']);ambient=id.startswith('sfx_amb_')
  for v in range(a['n']):
    r=np.random.default_rng(20261211+i*2713+v*179)
    y=stereo_amb(id,r,t) if ambient else fx(id,r,t,v)
    if not ambient:
        y*=np.minimum(t/.003,1)*np.minimum((t[-1]-t)/.053,1)
    y=y/(np.max(np.abs(y))+1e-9)*.70
    path=out/f'endless_war_{id}_v{v+1:02d}.wav'
    for step in range(6):
        write(path,y)
        l,tp=meter(path)
        if abs(a['lufs']-l)<=.24 and tp<=-1:break
        if tp>-1.2:y=np.tanh(y/.84)*.84
        gain=np.clip(a['lufs']-l,-6,5)
        y=y*10**(gain/20)
        if np.max(np.abs(y))>.87:y=.86*np.tanh(y/.86)
    write(path,y);l,tp=meter(path);sr,x=wavfile.read(path)
    assert sr==SR and len(x)==len(t) and abs(a['lufs']-l)<=2 and tp<=-1,(id,l,tp)
    if ambient:
        seam=int(np.max(np.abs(x[0].astype('int32')-x[-1].astype('int32'))));assert seam==0
    else:seam=''
    rows.append([id,v+1,'Original deterministic DSP',path.name,a['sec'],len(x),x.shape[1] if x.ndim>1 else 1,a['lufs'],l,tp,seam,hashlib.sha256(path.read_bytes()).hexdigest()])
    if v==0:preview.append((id,x))
with open('交付/AR048-技術量測.csv','w',newline='') as f:
    w=csv.writer(f);w.writerow(['id','variant','provenance','file','seconds','samples','channels','target_LUFS','measured_LUFS','true_peak_dBTP','loop_edge_delta_LSB','SHA256']);w.writerows(rows)
stereo=[];ts=[];i=0
for id,x in preview:
    isamb=id.startswith('sfx_amb_'); q=x/32768
    if not isamb:q=np.stack([q,q],axis=1)
    if isamb:q=np.concatenate([q[-SR*2:],q[:SR*3]])*10**(10/20)
    fade=853;q=q.copy();q[:fade]*=np.linspace(0,1,fade)[:,None];q[-fade:]*=np.linspace(1,0,fade)[:,None]
    ts.append([id,round(i/SR,3),round(len(q)/SR,3)])
    gap=np.zeros((round(.42*SR),2));stereo.extend([q,gap]);i+=len(q)+len(gap)
write(Path('preview.wav'),np.concatenate(stereo))
with open('交付/試聽順序.csv','w',newline='') as f:
    w=csv.writer(f);w.writerow(['id','start_sec','length_sec']);w.writerows(ts)
print(len(rows),'QA PASS')
