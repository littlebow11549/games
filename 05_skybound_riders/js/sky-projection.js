// Keep the panoramic lookup in world space, including water and rapids.
// Give each hemisphere its own tangent arc. A single sinusoidal projection
// stops halfway around the sky and stretches a cloud into a horizontal bar.
export const cloudCoordinates=/* glsl */`
vec2 weatherUV(float side,float along,float up,float outdoors,float drift){
  float v=clamp(up,0.,1.);
  float bank=smoothstep(.0,1.,.5-.5*along);
  float y=mix(.037+.89*v,.068+.96*v,outdoors);
  y+=bank*(.126-.037*side)+.042*side*(1.-v);
  return vec2(.5+.006*side*side+.0025*sin(drift*.035),clamp(y,.015,.998));
}
vec3 readWeather(sampler2D plate,vec2 uv,float side,float along){
  // atan2 near the selected equator, continuous through both poles.
  // 2*atan(side/(1+abs(along))) fitted on [-1,1] to <0.00012 rad.
  float t=side/(1.+abs(along));
  float r=t*t;
  float a=t*(1.999732+r*(-.660599+r*(.360282+r*(-.170267+.041671*r))));
  float other=sign(side)*3.14159265-a;
  float front=along<0.?other:a;
  float back=along<0.?a:other;
  vec2 u=uv+vec2(.272*front+.022*side,0.);
  vec2 w=uv-vec2(.259*back+.017*side,-.028*side);
  // Only the narrow side bands interpolate, hiding the two plate edges.
  float blend=smoothstep(-.185,.201,along);
  vec3 result=vec3(0.);
  if(along>-.185)result=texture2D(plate,u).rgb;
  if(along<.201)result=mix(texture2D(plate,w).rgb,result,blend);
  return result;
}
`;
