import * as T from '../../vendor/three/three.module.js';
import {TAU} from '../math.js?v=r54-world';
import {flowerWind} from './meadow-bloom.js?v=r55-flight';

// At grazing height the nearest heads are actual cups, not more intersecting
// quads. Three heights and a different twist for each group of five petals.
export function poppies(shade,time){
  const p=[],color=[],index=[];
  function vertex(x,y,z,r,g,b){
    p.push(x,y,z);color.push(r,g,b);return p.length/3-1;
  }
  for(let i=0;i<3;i++){
    const a=i*2.399,co=Math.cos(a),si=Math.sin(a),w=.011;
    const cx=.171*co,cz=.217*si,h=.78+i*.126,r=.056+i*.013;
    const base=vertex(-w*si,.0,w*co,.073,.123,.012);
    vertex(w*si,.0,-w*co,.049,.086,.006);
    vertex(cx-w*si*.41,h,cz+w*co*.41,.256,.339,.086);
    vertex(cx+w*si*.41,h,cz-w*co*.41,.176,.262,.018);
    index.push(base,base+1,base+2,base+1,base+3,base+2);
    const pivot=vertex(cx,h+.023,cz,.012,.006,.013);
    for(let j=0;j<5;j++){
      const theta=j*TAU/5+a;
      const x=Math.cos(theta),z=Math.sin(theta);
      const wave=.032+.024*Math.sin(a+j*2.14);
      const tilt=.86+.31*Math.cos(theta+3.41),curl=.009*Math.sin(i+4*j);
      const k=vertex(cx+x*r*.095,h,cz+z*r*.095,.18,.002,.011);
      // Leave the lobe edge warmer and slightly translucent. The two
      // outer corners sit at different heights, folding over the vein.
      vertex(cx+(.51*x-.66*z)*r,h+wave+.019,cz+(.51*z+.66*x)*r,.89*tilt,.029,.014);
      vertex(cx+(.92*x-.37*z)*r,h+wave+.032+curl,cz+(.92*z+.37*x)*r,1.26*tilt,.048+.017*i,.02);
      vertex(cx+(.98*x+.284*z)*r,h+wave+.026-curl,cz+(.98*z-.284*x)*r,1.44*tilt,.077,.011);
      vertex(cx+(.52*x+.61*z)*r,h+wave+.006,cz+(.52*z-.61*x)*r,.79*tilt,.018,.016);
      vertex(cx+x*r*.604,h+wave*.43,cz+z*r*.604,.572*tilt,.008,.027);
      for(let v=0;v<5;v++)index.push(k+v,k+(v+1)%5,k+5);
      const q=vertex(cx+x*r*.31,h+.025,cz+z*r*.31,j%3?.042:.387,j%3?.012:.194,.006);
      index.push(pivot,q,j===4?pivot+7:q+7);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));
  g.setIndex(index);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shade.uniforms);
    shader.uniforms.pollen=time;
    shader.vertexShader=shade.header+flowerWind+'uniform float pollen;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 reach=instanceMatrix[3].xyz;
      float open=1.-smoothstep(8.5,14.6,length(reach-cameraPosition));
      float phase=pollen+reach.x*.098+reach.z*.168;
      float gust=sin(phase)+.32*sin(phase*1.86+reach.x*.57);
      vec2 windDir=vec2(.087+.082*gust,.036*cos(phase));
      vec2 axis=normalize(instanceMatrix[0].xz);
      transformed.xz+=position.y*position.y*vec2(dot(axis,windDir),dot(vec2(-axis.y,axis.x),windDir));
      transformed.y=position.y*open-.19*(1.-open);
      float rim=clamp(dot(normalize(reach-cameraPosition),woodSun),.0,1.);
      vColor.rgb*=vec3(.61,1.11,1.12)*(.85+.27*rim+.14*gust)*(1.-.73*crownOcclusion(reach.xz));
      float flank=flowerBank(reach.xz);
      if(flank>.0){
        vec4 wind=flowerWind(reach.xz);
        float height=clamp(position.y,0.,1.);
        vec2 wing=localBend(wind.xy)*height*height;
        transformed.xz=mix(transformed.xz,position.xz+wing*open,flank);
        transformed.y-=.35*flank*height*open*wind.z;
        vec4 patchColor=texture2D(blooms,petalUv(reach.xz));
        float gold=smoothstep(.66,.9,patchColor.g)*smoothstep(.49,.74,patchColor.b);
        float red=smoothstep(.025,.16,color.r-color.g);
        vec3 seed=vec3(1.,.49,.117)*vColor.r;
        vColor.rgb=mix(vColor.rgb,seed,red*flank*gold);
        float sun=reedLight(patchColor);
        float shade=.646+.489*sun+.073*wind.w;
        float blush=1.-smoothstep(.15,.593,patchColor.r);
        vColor.rgb*=mix(1.,shade,flank);
        vColor.rgb+=flank*red*color.r*(vec3(.149,.027,.012)*rim*sun+
          vec3(.083,.072,.092)*blush);
      }
    `);
  };
  return [g,mat];
}
