// Survey points are local subpixel camera corrections in 1/100 layout pixels.
// The original painted surface is never replaced with a screen-space photograph.
import {cages,lights} from './fit.js';
import {clamp} from './paint.js';
function sample(c,x,y,channel,n=2){
 const u=Math.max(0, Math.min(c.w-1.00001,(x-c.x)/c.d)),v=Math.max(0,Math.min(c.h-1.00001,(y-c.y)/c.d));
 const i=Math.floor(u),j=Math.floor(v),t=u-i,f=v-j,idx=(i+j*c.w)*n+channel,p=c.points;
 const at=o=>p[o]+t*(p[o+n]-p[o]);
 return (1-f)*at(idx)+f*at(idx+c.w*n)
}
export function cameraFit(x,y,dist){
 if(!cages.length)return [x,y];
 let a=dist===524?1:dist===574||dist===537?2:dist>1000?(x>267?3:4):0;
 let cx=x,cy=y;
 const q=cages[a];
 for(let k=0;k<4;k++){
   let f=a===2?clamp((cy-138)/17):0;
   let dx=sample(q,cx,cy,0),dy=sample(q,cx,cy,1);
   if(f){dx+=f*(sample(cages[0],cx,cy,0)-dx);dy+=f*(sample(cages[0],cx,cy,1)-dy)}
   let v=a===3?clamp((cx-330)/12):a===4?clamp((155-cx)/20):1;
   if(a>2)v*=.36+.56*clamp((cy-155)/80);
   if(a===1)v*=.76;
   cx=x-v*dx*.01;cy=y-v*dy*.01
 }
 return [cx,cy]
}
// Screen-space fill lights calibrated at the key camera. Approximate a smooth
// illumination field with a cubic spline evaluated once per subcell.
export function grade(px,w,h,frame){
 if(!lights.length)return;
 const [x0,y0,fw,fh]=frame,c=lights[0],M=c.w*3;
 const herm=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
 const row=new Float32Array(M),data=c.points;
 for(let j=0;j<h;j++){
   const vy=clamp((y0+fh*(j+.5)/h-c.y)/(c.d*(c.h-1)))*(c.h-1),y=vy|0;
   const o=[Math.max(0,y-1),y,Math.min(y+1,c.h-1),Math.min(y+2,c.h-1)].map(z=>z*M);
   for(let p=0;p<M;p++) row[p]=herm(data[o[0]+p],data[o[1]+p],data[o[2]+p],data[o[3]+p],vy-y);
   for(let i=0;i<w;i++){
     const vx=clamp((x0+fw*(i+.5)/w-c.x)/(c.d*(c.w-1)))*(c.w-1),x=vx|0,idx=(i+j*w)*4;
     const a=Math.max(0,x-1)*3,b=x*3,u=Math.min(x+1,c.w-1)*3,v=Math.min(x+2,c.w-1)*3;
     for(let k=0;k<3;k++)px[idx+k]+=herm(row[a+k],row[b+k],row[u+k],row[v+k],vx-x);
   }
 }
}
