import {getRecruitMileage} from './recruit-mileage.js?v=20261221-13b3';

export function recruitMilestone(view, pool, prize) {
  const {total,progress,threshold,remaining} = getRecruitMileage(view,pool);
  return '<section class="recruit-mileage" data-mileage="'+pool+'"><div><h4>'+threshold+' 抽保底</h4><b>'+progress+' / '+threshold+
    '</b></div><progress aria-label="'+threshold+'抽保底進度" max="'+threshold+'" value="'+progress+
    '"></progress><p>再 <strong>'+remaining+' 抽</strong>必得'+prize+'。</p><small>本池累計 '+total.toLocaleString('zh-TW')+
    ' 抽 · 提早抽中仍然累積'+(pool==='featured'?' · 換目標與跨期皆保留':pool==='weapon'?' · 與角色池分開計算':' · 里程券與星石共用')+'</small></section>';
}
