// Local flight coordinates. The first crystal always leads straight ahead.
// Each following triple is [forward beats, lateral beats, vertical beats].
// A beat scales with cruise speed. Signed angles are measured from the
// current flight path in degrees, positive entering from the left.
const profiles={
  taipei:{
    path:[[1,.18,.19],[2,.36,.37]],                                 // rising rooftops
    waves:[['flock',89],['crows',-87],['plane',102]],wing:[1,.15]},
  shanghai:{
    path:[[1,.28,.07],[2,-.21,.13]],                                // river S
    waves:[['plane',-115],['flock',64],['plane',122],['crows',-72]],wing:[-1,.4]},
  tokyo:{
    path:[[1,-.26,.23],[1,.26,-.16]],                                // upper and lower track
    waves:[['crows',-61],['crows',68],['flock',-105],['plane',92]],wing:[1,-.46]},
  hollywood:{
    path:[[1,-.22,-.21],[2,-.56,-.27]],                             // turn down the hillside
    waves:[['plane',154],['flock',-108],['crows',134]],wing:[-1,-.29]},
  dunes:{
    path:[[1,.04,.28],[2,.07,-.04]],follow:.8,                       // crest then dip
    waves:[['crows',72],['flock',79],['crows',-116]],wing:[1,.48]},
  grove:{
    path:[[1,-.3,.12],[2,-.06,.24]],follow:.54,                     // bank around the canopy
    waves:[['crows',-115],['crows',99],['flock',58]],wing:[-1,.18]},
  cascade:{
    path:[[1,.04,.34],[2,-.06,.68]],follow:.45,                     // climb the falls
    waves:[['flock',46],['crows',-132],['flock',-57]],wing:[1,.65]},
  frost:{
    path:[[1.36,.22,-.32],[2.7,.5,-.65]],                            // long glacier descent
    waves:[['plane',-139],['flock',135],['plane',71]],wing:[-1,-.6]},
  canyon:{
    path:[[1,.23,-.045],[2,.57,.04]],follow:.8,                     // turn at the canyon wall
    waves:[['crows',148],['flock',-157],['crows',-129]],wing:[1,-.22]},
  isles:{
    path:[[1.15,-.24,.32],[2.3,.02,.025]],follow:.5,                // hop a headland
    waves:[['flock',-105],['plane',82],['flock',125]],wing:[-1,.51]},
  shore:{
    path:[[1,-.33,-.04],[2,-.74,-.09]],follow:.25,                  // lateral sweep
    waves:[['flock',55],['flock',61],['crows',-84],['plane',-116]],wing:[-1,-.13]}
};
export function formation({map,zone}){
  return profiles[map==='wild'?zone||'dunes':map]||profiles.taipei;
}
