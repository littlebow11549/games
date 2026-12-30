// Shared scene-linear air for city terrain and city water.
export const horizonLight=/* glsl */`
// Below the horizon the sky is fog, directional scatter and the diffuse
// solar or lunar glow. Approximate that light, omitting the sky texture and
// the solar disk, so both the far edge of the sea and the land meet it.
vec3 cityHorizon(vec3 d,vec3 source,vec3 shoreline){
  float t=max(0.,dot(d,source));
  float radius=length(d-source);
  float key=exp(-3.*radius);
  float beam=t*t;
  beam*=beam;
  beam*=beam;
  float height=smoothstep(350.,5800.,abs(cameraPosition.y));
  float scatter=beam*(1.-.49*height);
  float disc=.011/(radius+.008)+1.04*exp(-19.*radius);
  float glow=smoothstep(.5,.6,t)*key;
  #ifdef SHANGHAI
    return shoreline+vec3(.035,.066,.128)*key+vec3(.008,.00234,.0242)*glow
      +vec3(.0154,.0067,.0032)*scatter+vec3(.097,.1275,.17)*disc;
  #elif defined(TOKYO)
    return shoreline+vec3(.065,.0456,.0335)*glow
      +vec3(.0505,.043,.036)*scatter+vec3(1.,.66,.28)*disc;
  #elif defined(HOLLYWOOD)
    return shoreline+vec3(.115,.016,.0036)*glow
      +vec3(.093,.041,.019)*scatter+vec3(1.,.66,.28)*disc;
  #else
    return shoreline+vec3(.115,.020,.0038)*glow+vec3(1.,.453,.18)*(.415*key*key)
      +vec3(.144,.063,.029)*scatter+vec3(.54,.356,.151)*disc;
  #endif
}
`;
