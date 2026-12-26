"""Combine Khronos validation and the exact same file's skinning metrics."""
import json, sys
from pathlib import Path

def records(path):
    return [json.loads(s) for s in Path(path).read_text().splitlines()]

models = records(sys.argv[1])
khronos = {r['asset']:r for r in records(sys.argv[2])}
assert len(models) == len(khronos) == 8
issues=[]
summary=[]
samples=0
for m in models:
    name=m['asset']
    di=name.startswith('di')
    c=m['clips']
    k=khronos[name]
    assert k.pop('sha256') == m['sha256']
    m['khronos']=k
    def check(condition,details):
        if not condition: issues.append([name,details])
    check(k['numErrors']==0,'GLB errors')
    check(m['jaw_joints']==int(not di),'jaw joint count')
    check(m['lower_muzzle_vertices']==0 if di else c['attack']['jaw_excursion']>.001 and c['skill']['jaw_excursion']>.001,'jaw weights and motion')
    for clip,r in c.items():
        samples+=r['samples']
        check(r['motion']>.001,clip+' static')
        check(r['key_floor_min']>=-1e-5 and r['sample_floor_min']>=-.001,clip+' floor')
        check(r['max_uv_crack']<=1e-5,clip+' seam')
        if clip in ('idle','move'): check(r['seam_gap']<=1e-5,clip+' loop')
        if clip!='move': check(r['from_idle']<=1e-5,clip+' start')
        if clip not in ('move','death'): check(r['to_idle']<=1e-5,clip+' end')
    if not di: check(c['idle']['sole_max']<=1e-4,'idle sole')
    cols=[name,m['triangles'],m['bones'],m['lower_muzzle_vertices']]
    for key in ('key_floor_min','sample_floor_min','jaw_excursion','peak_stretch','peak_nonlip_stretch','worst_p99_stretch'):
        value=(min if 'floor' in key else max)(r[key] for r in c.values())
        cols.append(f'{value+0.:.6f}' if 'floor' in key else f'{value:.4f}')
    cols+=[k['numErrors'],k['numWarnings']]
    summary.append('| '+' | '.join(map(str,cols))+' |')
Path('metrics.json').write_text(json.dumps(dict(issues=issues,samples=samples,models=models),indent=2)+'\n')
print(*summary,*issues,sep='\n')
if issues: raise SystemExit(1)

before,after=Path("README.md").read_text().split('<!-- metrics -->')[::2]
total=sum(m['khronos']['numWarnings'] for m in models)
Path('README.md').write_text(before+'<!-- metrics -->\n\n'+
    f'共 {len(models)} 份 GLB，{sum(len(m["clips"]) for m in models)} 段動畫，{samples:,} 個採樣姿勢。驗證器回報 0 個錯誤與 {total} 個警告。\n\n'+
    '| 檔案 | 三角面 | 骨數 | 下顎頂點 | 關鍵幀最低 Y | 含中點最低 Y | 下顎位移 | 最大拉伸 | 嘴外最大 | P99 峰值 | 錯誤 | 警告 |\n'+
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|\n'+
    '\n'.join(summary)+'\n\n<!-- metrics -->'+after)
