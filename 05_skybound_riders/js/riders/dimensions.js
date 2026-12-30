// AR-122 calibrated in the native coordinates of each unscaled master.
// Metres = (−rawX, rawY, forwardAxis−rawZ) * unit − (0, .982, 0).
// One isotropic scale and one rigid transform. All individual adjustments
// below are joint locations. The meshes are not stretched to the old rig.
export const anatomy={
  //                         eye       shoulder-y  wrist-x    z centre   eye-z
  blade:{unit:1.90,eye:.881, arm:.791,wrist:.398,front:.021,face:.067,stance:.049},
  angel:{unit:1.85,eye:.895, arm:.773,wrist:.397,front:.049,face:.105,stance:.056},
  pilot:{unit:1.965,eye:.858,arm:.744,wrist:.407,front:-.018,face:.050,stance:.067},
  psy:  {unit:1.87,eye:.889, arm:.769,wrist:.404,front:-.006,face:.063,stance:.077},
  armor:{unit:2.00,eye:.863, arm:.766,wrist:.398,front:-.003,face:.053,stance:.078}
};
export function measure(id){
  const p=anatomy[id];
  return {...p,shoulder:p.wrist*p.unit-.593,axisY:p.arm*p.unit-.982,
    headY:p.eye*p.unit-.982-.095,headZ:(p.front-p.face)*p.unit+.086};
}
