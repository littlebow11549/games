const sharp=require('sharp'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const src=process.argv[2]||__dirname,dest=process.argv[3];if(!dest)throw Error('node build-tiles.cjs <source-dir> <new-output-dir>');
fs.mkdirSync(dest,{recursive:true});
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const seam=(buf,n)=>{let sx=0,sy=0,mx=0,my=0;for(let i=0;i<n;i++)for(let k=0;k<3;k++){const x=Math.abs(buf[(i*n)*3+k]-buf[(i*n+n-1)*3+k]),y=Math.abs(buf[i*3+k]-buf[((n-1)*n+i)*3+k]);sx+=x;sy+=y;mx=Math.max(mx,x);my=Math.max(my,y);}return{horizontalMean:sx/n/3,verticalMean:sy/n/3,horizontalMax:mx,verticalMax:my};};
(async()=>{const rows=[];for(const [file,key] of [['AR107_tower_indigo_stone_original.png','ar107-indigo'],['AR107_mine_basalt_original.png','ar107-schist'],['AR107_forge_castiron_original.png','ar107-iron']]){
const f=path.join(src,file),n=1024,band=74;const meta=await sharp(f).metadata();let buf=Buffer.from(await sharp(f).resize(n,n,{fit:'fill',kernel:'lanczos3'}).removeAlpha().raw().toBuffer());
const before=seam(buf,n);const lim=(d)=>{let x=d/band;return .5*(1-(x*x*(3-2*x)));};
for(let y=0;y<n;y++)for(let i=0;i<band;i++){let w=lim(i);for(let c=0;c<3;c++){let a=(y*n+i)*3+c,b=(y*n+n-1-i)*3+c,aa=buf[a],bb=buf[b];buf[a]=Math.round(aa*(1-w)+bb*w);buf[b]=Math.round(bb*(1-w)+aa*w);}}
for(let x=0;x<n;x++)for(let i=0;i<band;i++){let w=lim(i);for(let c=0;c<3;c++){let a=(i*n+x)*3+c,b=((n-1-i)*n+x)*3+c,aa=buf[a],bb=buf[b];buf[a]=Math.round(aa*(1-w)+bb*w);buf[b]=Math.round(bb*(1-w)+aa*w);}}
const out=path.join(dest,key+'.webp');await sharp(buf,{raw:{width:n,height:n,channels:3}}).webp({lossless:true,effort:6}).toFile(out);
let decoded=Buffer.from(await sharp(out).raw().toBuffer());const after=seam(decoded,n);if(!decoded.equals(buf)||after.horizontalMax||after.verticalMax)throw Error('lossless/seam check failed');
rows.push({source:file,sourceDimensions:[meta.width,meta.height],sourceBytes:fs.statSync(f).size,sourceSHA256:sha(f),runtime:key+'.webp',runtimeDimensions:[n,n],runtimeBytes:fs.statSync(out).size,runtimeSHA256:sha(out),edgeBlendBand:band,before,after,losslessDecodedEquality:true});
}
fs.writeFileSync(path.join(dest,'AR107_material_tile_qa.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify(rows,null,2));
})().catch(e=>{console.error(e);process.exitCode=1});