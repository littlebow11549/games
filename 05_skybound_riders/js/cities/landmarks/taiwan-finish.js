// Reuse the city materials' mipmapped noise channel. All samples are in
// landmark-local metres so tile joints stay registered as the camera banks.
// UVs for glazed facades are already measured in windows and left intact.
export function detailSurface(mesh){
  const {position,normal,tint,uv}=mesh.geometry.attributes;
  const m=mesh.material;
  if(!m.isShaderMaterial)return;
  for(let i=0;i<position.count;i++){
    if(tint.getW(i)<0)continue;
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const nx=normal.getX(i),ny=normal.getY(i),nz=normal.getZ(i);
    const u=Math.abs(nx)>Math.abs(nz)?z:x,v=Math.abs(nx)>Math.abs(nz)?x:z;
    uv.setXY(i,u,ny>.64?v:y);
  }
  // Apply before tone mapping, colour-space conversion and distance fog.
  const hook='#include <tonemapping_fragment>';
  m.fragmentShader=m.fragmentShader.replace(hook,/* glsl */`
    if (mode>=0.) {
      float plaster=texture2D(panes,panel*vec2(.003,.006)).a;
      float grit=texture2D(panes,panel*.024).a;
      vec2 wall=abs(fract(panel*vec2(.45,1.2)+.012*plaster)-.5);
      float joint=min(wall.x,wall.y);
      float closeUp=1.-smoothstep(.2,.92,fwidth(panel.x)+fwidth(panel.y));
      float relief=(.91+.14*plaster+.11*grit);
      if(n.y>.52 && n.y<.999 && (vTint.b>vTint.r*1.23 || vTint.r>vTint.g*1.9)){
        // Broad glazed clay pans with raised vertical channels and course joints.
        vec2 phase=panel*vec2(2.45,1.75);
        float fluting=cos(6.2831853*phase.x);
        float enamel=pow(max(0.,fluting),5.);
        float seam=1.-smoothstep(.0,.084,abs(fract(phase.y)-.5));
        relief*=1.+(.20*fluting-.26*seam+.3*enamel)*closeUp;
        gl_FragColor.rgb+=mix(zenith,keyLight,.47)*(.026+.077*enamel*closeUp);
      } else if(abs(n.y)<.18){
        relief*=1.-.23*(1.-smoothstep(0.,.04,joint))*closeUp;
      }
      gl_FragColor.rgb*=relief;
    }
    ${hook}
  `);
}

// Engraved local names use position-only strokes in a 10 by 10 em grid.
// No system Chinese font, remote typeface, sprite or extra draw per plaque.
const strokes={
  自:'4032 1219 128289 1484 1686 1888',
  由:'1219 128289 1585 1888 5058',
  廣:'4051 91212709 2393 4245 7275 3595 4648 46959838 3787 6568 4839 7899',
  場:'0222 1018 0826 4144 41818444 4282 3595 5537 46969889 6649 8769',
  中:'1217 128287 1686 5059',
  正:'1181 5058 5484 2428 0898',
  紀:'301224 42150435 3445 2429 1709 3748 51818555588897',
  念:'5013 5093 3363 258567 1809 37397987 4647 8798',
  堂:'1122 5053 9172 15039295 34747636 175797 5049 0999',
  臺:'1191 5052 1282 23737424 06059596 3676 473898 5759 0999',
  北:'0323 3039 0726 60688997 6482',
  車:'1191 2327 238387 2585 2787 0898 5059',
  站:'1021 0343 1427 3427 0847 6065 6292 5559 55858959',
  圓:'0109 01919909 23737424 2527 25757727 2656 2818 2738 6778',
  山:'0308 0898 9398 5058',
  大:'0393 50533709 5399',
  飯:'2012 2042 1219 12323616 1434 1937 3749 92515639 54846759 6599',
  店:'4051 91212509 5356 5484 3639 36868939'
};
export function inscription(a,name,x,y,z,size,paint,f=1){
  const unit=size/10;
  for(let i=0;i<name.length;i++){
    const left=x+(i*12-(name.length*12-3)*.5)*unit*f;
    for(const line of strokes[name[i]].split(' ')){
      for(let j=2;j<line.length;j+=2){
        const x0=left+line[j-2]*unit*f,y0=y+(9-line[j-1])*unit;
        const x1=left+line[j]*unit*f,y1=y+(9-line[j+1])*unit;
        const dx=x1-x0,dy=y1-y0,r=Math.hypot(dx,dy);
        if(r<.001)continue;
        const u=dy*unit*.42*f/r,v=-dx*unit*.42*f/r;
        a.quad([x0+u,y0+v,z],[x1+u,y1+v,z],[x1-u,y1-v,z],[x0-u,y0-v,z],paint,.33);
      }
    }
  }
}
