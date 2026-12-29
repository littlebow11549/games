import * as T from 'three';
const $=id=>document.getElementById(id);
const names={high:'優先複查',review:'建議複查',external:'另看實戰',ok:'未超門檻'};
export function skeleton(mesh,on){
  const bones=new T.SkeletonHelper(mesh);
  bones.material.depthTest=false;bones.material.depthWrite=false;
  bones.material.transparent=true;bones.renderOrder=900;
  const colors=bones.geometry.attributes.color;
  for(let i=0;i<colors.count;i++)colors.setXYZ(i,1,i%2?.9:.28,i%2?.28:.09);
  bones.visible=on;bones.frustumCulled=false;
  return bones;
}
export async function diagnostics(heroes){
  const fetchFile=async file=>{const response=await fetch('./'+file);if(!response.ok)throw Error(file);return response};
  const [{summary:s,rows,method},heroStats,beastStats]=await Promise.all([
    fetchFile('rig.json').then(r=>r.json()),fetchFile('skin.json').then(r=>r.json()),
    fetchFile('beasts.jsonl').then(r=>r.text()).then(t=>t.trim().split('\n').map(line=>JSON.parse(line)))
  ]);
  $('rigSummary').textContent='原始模型篩查 · '+s.rigs+' 份骨架，'+s.high+' 份優先複查，'+s.review+' 份建議複查，'+s.external+' 份另看實戰';
  $('rigMethod').textContent=method+' 點模型名稱即可檢查動作。金色線條表示骨骼位置。';
  const path=(file,clip)=>{
    const query=new URLSearchParams({bones:'1',file});
    if(clip)query.set('clip',clip);
    return '?'+query;
  };
  function test(file){
    const id=heroes.find(h=>h.model+'.glb'===file)?.id;
    const r=heroStats.find(d=>d.id===id);
    if(r?.changed)return '重新分配 '+r.changed+' 個頂點的權重。取樣 '+r.frames+' 幀，網格邊最大拉長 '+r.before+' → '+r.after+' 公分。';
    if(file.includes('zhulong'))return '日夜切換後恢復睜眼。此處播放模型原片，日夜切換需在試玩版觀察。';
    const key=file.match(/^tripo4\/(mini|pao)/)?.[1];
    if(key){
      const d=beastStats.find(x=>x.far===file.includes('-far'));
      return '關節權重修正。取樣網格邊最長達原長 '+d[key+'false'].max.toFixed(2)+' → '+d[key+'true'].max.toFixed(2)+' 倍，仍有拉伸。';
    }
    return '';
  }
  for(const r of rows){
    const el=document.createElement('a');
    const clip=r.risk==='high'?r.detail.split(' ')[0]:null;
    el.href=path(r.file,clip);el.dataset.risk=r.risk;
    const label=document.createElement('strong'),meta=document.createElement('small'),note=document.createElement('span');
    label.textContent=r.name+' ↗';meta.textContent=names[r.risk]+' · '+r.bones+' 骨 · '+(r.clips+r.extra)+' 片段';
    note.textContent=test(r.file)||r.detail;
    el.append(label,meta,note);$('rigList').append(el);
  }
  return file=>{
    const r=rows.find(o=>o.file===file);if(!r)return;
    $('rigHead').textContent=r.name+'　/　'+r.bones+' 根骨骼 · '+r.weighted+' 根有權重';
    $('rigDetails').textContent=test(file);
    $('rigOriginal').textContent='原始檔 · '+names[r.risk]+'　'+r.detail;
  };
}
