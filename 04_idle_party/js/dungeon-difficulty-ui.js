import {DIFFICULTIES} from './combat-difficulty.js?v=20261215-main100-dungeon5a';

export function dungeonDifficultyPicker(selected) {
  return '<label class="dungeon-difficulty">難度 <select data-dungeon-difficulty aria-label="副本難度">'+
    DIFFICULTIES.map(({id,label})=>'<option value="'+id+'"'+(selected===id?' selected':'')+'>'+label+'</option>').join('')+
    '</select></label>';
}
