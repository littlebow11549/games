// Generate an offline review copy. Only fixture data enters the mockup.
import {readFile, writeFile} from 'node:fs/promises';
import {DUNGEONS} from '../../js/dungeons.js';
import {mainCampaignStatus,SUBLEVELS_PER_CIRCUIT} from '../../js/main-route.js';

const destination = process.argv[2];
if (!destination) throw new Error('Please provide an output HTML path');

function preview(difficulty, cleared) {
  const levels = count => ({clears:Array.from({length:count}, (_,i)=>i+1)});
  const runs = {normal:levels(SUBLEVELS_PER_CIRCUIT), hard:levels(cleared)};
  if (difficulty === 'nightmare') {
    runs.hell=levels(SUBLEVELS_PER_CIRCUIT);
    runs.nightmare=levels(SUBLEVELS_PER_CIRCUIT);
  }
  const status=mainCampaignStatus({mainDifficulty:difficulty,mainCampaign:{runs}});
  return {
    complete:status.worldCompleted,
    active:status.active,
    modes:status.modes.filter(mode=>mode.unlocked).map(({id,label,cleared,total,parts})=>({
      id,label,cleared,total,parts:parts.map(({name,cleared,total})=>({name,cleared,total}))
    }))
  };
}
const fixtures = [preview('hard',176),preview('nightmare',SUBLEVELS_PER_CIRCUIT)];
const load = (name, encoding) => readFile(new URL(name,import.meta.url),encoding);
const districts = DUNGEONS.map(({bossName,hint})=>({bossName,hint}));
const html = (await load('map.html','utf8')).replace('__DISTRICTS__',JSON.stringify(districts));
const art = await load('../../assets/source/pic/world-map/three-realms.png','base64');
await writeFile(destination,html.replace('__CAMPAIGNS__',JSON.stringify(fixtures)).replace('__ART__',art));
