// AR-103 • jade galleries. Meshes belong to their original room's Kit.
// Stamp only the terrace margin. The playable spans retain the phase shader.
export function threshold(c,r) {
  const dark=r.id==='shadowpath';
  c.save();
  for (const [x,y,a,length] of [[0,0,0,r.w],[r.w,0,Math.PI/2,r.h],[r.w,r.h,Math.PI,r.w],[0,r.h,-Math.PI/2,r.h]]) {
    c.save();c.translate(x,y);c.rotate(a);
    const grad=c.createLinearGradient(0,0,0,1.17);
    grad.addColorStop(0,'#090a1fcd');grad.addColorStop(1,'#15163100');c.fillStyle=grad;c.fillRect(0,0,length,1.17);
    c.fillStyle=dark?'#101527':'#234646';c.fillRect(.42,.35,length-.84,.31);
    for(const [d,t,col] of [[.31,.082,'#513315'],[.33,.032,'#ffeaad'],[.63,.095,'#46271c'],[.65,.05,'#d7ac64'],[.79,.024,'#be863a']]){
      c.fillStyle=col;c.fillRect(d,d,length-2*d,t);
    }
    c.strokeStyle=dark?'#9a8965':'#ffdd8d'; c.lineWidth=.031;
    for(let i=1;i<length-.8;i+=.54){
      c.beginPath();c.moveTo(i-.22,.61);c.lineTo(i,.4);c.lineTo(i+.22,.61);c.closePath();c.stroke();
    }
    c.restore();
  }
  // Deep incisions expose gilt under the obsidian in the moon gallery.
  if(dark) for (const [x,y,a] of [[r.w*.57,4,-.76],[r.w*.61,4.39,-.88],[r.w*.51,4.68,-.92]]){
    c.save();c.translate(x,y);c.rotate(a);
    const cut=new Path2D('M-1 0 L-.3 -.075 L-.1 -.045 L.37 -.082 L1 0 L.36 .01 L.21 .058 L-.24 .047 Z');
    c.lineWidth=.026;c.strokeStyle='#d3ab75';c.fillStyle='#130d1a';c.fill(cut);c.stroke(cut);
    c.fillStyle='#8e5127';c.scale(.81,.46);c.fill(cut);c.restore();
  }
  c.restore();
}

export function capital(kit,x,h,z) {
  // Stepped capitals, jade drops and recessed bronze brackets.
  kit.lathe('alabaster',0xe4dfd8,x,h-.34,z,[[.265,-.59],[.41,-.46],[.34,-.41],[.44,-.29],[.36,-.16],[.48,-.09]],10);
  kit.box('jasper',0x353533,x,h-.23,z,.92,.14,.92);
  kit.box('gold',0xf5ce81,x,h-.14,z,.97,.065,.97);
  kit.box('alabaster',0xe3d0be,x,h-.035,z,.83,.146,.83);
  kit.drum('gold',0xd5a560,x,.04,z,.34,.54,.45,8);
  for (const side of [-1,1]){
    kit.beam('gold',0xd9bc72,[x,h-.96,z],[x+side*.61,h-.34,z],.087);
    kit.drum('gold',0xeebe74,x+side*.35,h-.51,z+.36,.024,.032,.52,5);
    kit.drum('turquoise',0x76fff1,x+side*.35,h-.82,z+.36,.04,.085,.19,6);
    kit.drum('gold',0xffeba0,x+side*.35,h-1,z+.36,.075,.004,.2,5);
  }
}

// The lit and unlit halves of the ring read separately even at phone scale.
export const patina=`
  float bronze=abs(refl.y*.71+refl.x*.39+.18);
  float giltLine=exp(-abs(bronze-.62)*19.)+exp(-abs(bronze-.16)*38.);
  outgoingLight=outgoingLight*vec3(.32,.27,.20)*(.62+.38*grain)
    +vec3(1.,.79,.39)*(giltLine*.91+pow(shine,3.)*1.8+.021);
`;
export const terraceLight=`
  vec3 stone=base*mix(vec3(.98,.96,1.),vec3(.66,.68,.86),dusk);
  float slopeX=viewRay.x+.132-(viewRay.z-.55)*.32+(fine.g-.5)*.02;
  float reflection=exp(-abs(slopeX)*45.)*smoothstep(.45,.77,viewRay.z);
  float mask=getShadowMask();
  float cutEdge=clamp((dFdx(heightMap)+dFdy(heightMap))*1.5,-.21,.32);
  outgoingLight=mix(stone,outgoingLight,.23)*(.83+.16*stria+cutEdge);
  outgoingLight+=vec3(.91,.87,.98)*reflection*(.36+.55*stria)*mix(.089,.32,dusk);
  outgoingLight+=vec3(.98,.78,.33)*gilded*(.035+sparkle*.32);
  outgoingLight*=mix(vec3(.33,.37,.51),vec3(1.),mask);
`;
export const prism=`
  float fold=abs(plane.y+.27-.29*abs(plane.x)+shard*.32);
  float rimIce=exp(-fold*54.)+.55*exp(-abs(fold-.09)*71.);
  float lower=smoothstep(-.26,-.065,jewel.y);
  vec3 glass=mix(vec3(.002,.095,.125),vec3(.03,.84,.92),clamp(.63*facet+.38*value,0.,1.));
  glass=mix(glass,glass*vec3(.7,.64,1.4),dusk*.77);
  outgoingLight=mix(outgoingLight,glass,.46)*(.46+.42*lower+.16*step(.05,shard));
  outgoingLight+=vec3(.66,1.,1.)*(.96*rimIce+bevel*.47+.32*fracture+.093*lace);
`;

// Protect the party leader's silhouette only where a suspended object
// is closer to the camera. Keep depth writing, shadows and other pixels.
export function sightline(material, hero) {
  const apply=material.onBeforeCompile, key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+'-sightline';
  material.onBeforeCompile=s=>{
    apply(s);
    s.uniforms.leader=hero;
    s.fragmentShader='uniform vec2 leader;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lead=(viewMatrix*vec4(leader.x,1.,leader.y,1.)).xyz;
      if (lead.z < -vViewPosition.z) {
        vec2 delta=lead.xy-vViewPosition.xy*(lead.z/vViewPosition.z);
        float radius=length(delta*vec2(1.,.64));
        float coverage=.18+.82*smoothstep(.76,1.23,radius);
        float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        if(stipple>coverage)discard;
      }
      #include <opaque_fragment>`);
  };
}
