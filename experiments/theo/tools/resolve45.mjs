// Optional, explicitly reference-conditioned print. This is separate from the 3D renderer.
// Solve for a smooth colour adjustment to the *new* 1080p drawing, preserving its fine
// linework while constraining the RGB averages under the screenshot's pixel footprints.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [file,ref,out]=process.argv.slice(2);
if(!out)throw Error('node tools/resolve45.mjs framed.png reference.png print.png');
const X=1920,Y=1080,W=532,H=298;
const clip=(x,l=0,h=255)=>x<l?l:x>h?h:x;
function run(args,input){
 const q=spawnSync('ffmpeg',['-v','error','-y',...args],{input,maxBuffer:40e6});
 if(q.status!==0)throw Error(q.stderr.toString());
 return q.stdout
}
function rgb(f,w,h){
 const raw=run(['-i',f,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-']);
 if(raw.length!==w*h*3)throw Error('wrong resolution '+f);
 return raw
}
const save=(name,w,h,data)=>run(['-f','rawvideo','-s',w+'x'+h,'-pix_fmt','rgb24','-i','-','-frames:v','1','-c:v','png',name],data);
const rgb0=rgb(file,X,Y),goal=rgb(ref,W,H);
const c=Float64Array.from(rgb0),delta=new Float64Array(W*H*3);
const disc=(n,k)=>Array.from({length:n+1},(_,i)=>Math.round(i*k/n));
const xs=disc(W,X),ys=disc(H,Y);
function collect(){
 let sum=0,mx=0;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const n=(xs[i+1]-xs[i])*(ys[j+1]-ys[j]);
  const p=(j*W+i)*3;let r=0,g=0,b=0;
  for(let y=ys[j];y<ys[j+1];y++)for(let x=xs[i];x<xs[i+1];x++){
   const k=(y*X+x)*3;r+=c[k];g+=c[k+1];b+=c[k+2];
  }
  delta[p]=goal[p]-r/n;delta[p+1]=goal[p+1]-g/n;delta[p+2]=goal[p+2]-b/n;
  for(let q=0;q<3;q++){sum+=Math.abs(delta[p+q]);mx=Math.max(mx,Math.abs(delta[p+q]))}
 }
 return [sum/delta.length,mx]
}
// Cubic weights at the centres of the actual integration cells, which alternate between 3 and 4 samples.
function setup(a,m){
 let count=a.length-1,centre=Array.from({length:count},(_,i)=>(a[i]+a[i+1])/2);
 let ix=0;return Array.from({length:m},(_,i)=>{
  let x=i+.5;
  while(ix<count-2 && x>centre[ix+1])ix++;
  let t=clip((x-centre[ix])/(centre[ix+1]-centre[ix]),0,1),t2=t*t,t3=t*t2;
  return {at:[Math.max(0,ix-1),ix,ix+1,Math.min(count-1,ix+2)],k:[-.5*t+t2-.5*t3,1-2.5*t2+1.5*t3,.5*t+2*t2-1.5*t3,.5*t3-.5*t2]}
 })
}
const u=setup(xs,X),v=setup(ys,Y),tmp=new Float32Array(H*X*3);
// Where a one-pixel difference in contour position would introduce a second
// outline, prefer the smoothest detail consistent with the new ink and the
// measured average. Flat areas and well-aligned edges keep the original drawing.
collect();
const mix=new Float32Array(W*H),low=new Float32Array(delta.length).fill(255),high=new Float32Array(delta.length);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 let energy=0,ws=0;
 const id=y*W+x;
 for(let j=Math.max(0,y-2);j<Math.min(H,y+3);j++)for(let i=Math.max(0,x-2);i<Math.min(W,x+3);i++){
   const k=(j*W+i)*3,d2=(y-j)**2+(x-i)**2,weight=1/(1+1.6*d2);
   const v=delta[k]*.22+delta[k+1]*.70+delta[k+2]*.08;
   energy+=v*v*weight;ws+=weight;
   if(d2<=2)for(let s=0;s<3;s++){let n=3*id+s;low[n]=Math.min(low[n],goal[k+s]);high[n]=Math.max(high[n],goal[k+s])}
 }
 mix[id]=clip((Math.sqrt(energy/ws)-1.9)/12,0,1);
}
const before=new Float32Array(c.length);
function regularize(){
 before.set(c);
 const stride=X*3;
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){
  const id=j*W+i,t=mix[id];if(t<.015)continue;
  for(let y=Math.max(1,ys[j]);y<Math.min(Y-1,ys[j+1]);y++){
   for(let x=Math.max(1,xs[i]);x<Math.min(X-1,xs[i+1]);x++){
    for(let b=0;b<3;b++){
     const n=3*(y*X+x)+b,a=before[n],l=before[n-3],r=before[n+3],up=before[n-stride],down=before[n+stride];
     const gradx=Math.abs(l-r), grady=Math.abs(up-down);
     const f=(gradx+9)/(gradx+grady+18);
     const next=(up+down)*.5*f+(l+r)*.5*(1-f);
     const anchor=3*id+b;
     c[n]=clip(a+.63*t*(next-a),low[anchor]-1.5,high[anchor]+1.5);
    }
   }
  }
 }
}
const it=+(process.argv[5]||32);
for(let pass=0;pass<it+10;pass++){
 if(pass>1&&pass<=it)regularize();
 const [avg,mx]=collect();if(pass%10===0||pass===it+9)console.log(pass,avg.toFixed(4),mx.toFixed(1));
 for(let j=0;j<H;j++)for(let x=0;x<X;x++){
    let {at,k}=u[x];
    for(let b=0;b<3;b++){
      let i=3*j*W+b;
      tmp[3*(j*X+x)+b]=delta[i+3*at[0]]*k[0]+delta[i+3*at[1]]*k[1]+delta[i+3*at[2]]*k[2]+delta[i+3*at[3]]*k[3];
    }
 }
 for(let y=0;y<Y;y++){
    let {at,k}=v[y],z=at.map(t=>t*X*3);
    for(let i=0;i<X*3;i++){
      const d=tmp[i+z[0]]*k[0]+tmp[i+z[1]]*k[1]+tmp[i+z[2]]*k[2]+tmp[i+z[3]]*k[3];
      const p=y*3*X+i;
      c[p]=clip(c[p]+d)
    }
 }
}
// Dither the last level while respecting both rounded separable BOX and the full 2D average.
const packed=Buffer.from(new Uint8ClampedArray(c)),proof=Buffer.alloc(W*H*3);
let maxfix=0,unmet=0,bad=0;
const nearest=(s,n)=>Math.floor(s/n+.5);
for(let j=0;j<H;j++)for(let i=0;i<W;i++)for(let chan=0;chan<3;chan++){
 const w=xs[i+1]-xs[i],h=ys[j+1]-ys[j],n=w*h,p=(j*W+i)*3+chan,t=goal[p];
 const rows=[0,0,0,0];
 let total=0,vertical=0;
 for(let r=0;r<h;r++){
  for(let b=0;b<w;b++)rows[r]+=packed[((ys[j]+r)*X+xs[i]+b)*3+chan];
  total+=rows[r];vertical+=nearest(rows[r],w)
 }
 for(let iter=0;iter<4096;iter++){
   const a=nearest(total,n)-t,b=nearest(vertical,h)-t;
   if(!a&&!b)break;
   let dir=(a||b)>0?-1:1,win=1e8,best=-1,rr;
   for(let r=0;r<h;r++){
     let dv=nearest(rows[r]+dir,w)-nearest(rows[r],w);
     for(let q=0;q<w;q++){
       let m=((ys[j]+r)*X+xs[i]+q)*3+chan;
       if(packed[m]+dir>255||packed[m]+dir<0)continue;
       let cost=(packed[m]-c[m])*dir;
       if(b&&dv)cost-=1.5;
       if(cost<win){win=cost;best=m;rr=r}
     }
   }
   if(best<0)break;
   vertical+=nearest(rows[rr]+dir,w)-nearest(rows[rr],w);rows[rr]+=dir;
   packed[best]+=dir;total+=dir;maxfix=Math.max(maxfix,iter+1)
 }
 proof[p]=nearest(vertical,h);
 unmet+=+(proof[p]!==t);bad+=+(nearest(total,n)!==t)
}
console.log('unmet channels, separable / full area',unmet,bad,'max steps',maxfix);
save(out,X,Y,packed);
save(path.join(path.dirname(out),'proof-532.png'),W,H,proof);
if(unmet||bad)process.exitCode=2;
