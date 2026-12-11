import csv, re, subprocess, hashlib, pathlib
p=pathlib.Path('.')
spec=[
 ('original.wav','sfx_tell_warn_v02',1.10,-14),
 ('sfx_bz_atk_v01.wav','sfx_bz_atk_v04',.90,-18),
 ('sfx_bz_atk_v02.wav','sfx_bz_atk_v05',1.05,-18),
 ('sfx_bz_atk_v03.wav','sfx_bz_atk_v06',.20,-18),
 ('sfx_hero_dodge_v02.wav','sfx_hero_dodge_v04',.15,-18),
 ('sfx_hero_dodge_v03.wav','sfx_hero_dodge_v05',1.15,-18),
]
def run(*args):
 return subprocess.run(['ffmpeg','-hide_banner', *map(str,args)],stderr=subprocess.PIPE,stdout=subprocess.PIPE,check=True,text=True).stderr
def stats(f,t):
 l=run('-i',f,'-af',f'apad=whole_dur={t},ebur128=peak=true','-f','null','-').split('Summary:')[-1]
 return [float(x) for x in re.search(r'I:\s+(-?\d+\.\d+).*Peak:\s+(-?\d+\.\d+)',l,re.S).groups()]
def sha(f):return hashlib.sha256(pathlib.Path(f).read_bytes()).hexdigest()
rows=[]
for file,out,gain,target in spec:
 source='aud/'+file
 targetfile='wav/endless_war_'+out+'.wav'
 run('-y','-i',source,'-af',f'volume={gain}dB','-c:a','pcm_s16le',targetfile)
 a=stats(source,.410);b=stats(source,.600);c=stats(targetfile,.410);d=stats(targetfile,.600)
 assert abs(c[0]-target)<=2 and abs(d[0]-target)<=2,(out,c,d)
 assert max(c[1],d[1])<=-1,(out,c,d)
 rows.append([file,out,'WAV',gain,target,*a,*b,*c,*d,sha(source),sha(targetfile)])
 if 'tell_warn' in out:
  mp3='候選/sfx_tell_warn.mp3'
  run('-y','-i',targetfile,'-c:a','libmp3lame','-q:a','2',mp3)
  c,d=stats(mp3,.410),stats(mp3,.600)
  assert max(c[1],d[1])<=-1 and abs(c[0]-target)<=2 and abs(d[0]-target)<=2,(c,d)
  rows.append([file,'sfx_tell_warn','MP3 decode',gain,target,*a,*b,*c,*d,sha(source),sha(mp3)])
with open('AR048-measurements.csv','w',newline='') as f:
 w=csv.writer(f);w.writerow('source candidate format gain_dB target_LUFS source_410_LUFS source_410_dBTP source_600_LUFS source_600_dBTP candidate_410_LUFS candidate_410_dBTP candidate_600_LUFS candidate_600_dBTP input_SHA256 output_SHA256'.split());w.writerows(rows)
for r in rows: print(r[:13])
