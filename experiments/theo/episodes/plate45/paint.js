// Brushwork in a shared 532 x 298 layout. All paths and lights are specified in scene units.
export const clamp=t=>Math.max(0,Math.min(1,t));
export const sq=t=>t*t;
export const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
export const sheet=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
export function brushes(bounds,S){
 const [x0,y0,w,h]=bounds,cv=sheet(w*S,h*S),g=cv.getContext('2d');
 g.scale(S,S);g.translate(-x0,-y0);g.lineCap='round';g.lineJoin='round';
 const css=a=>typeof a==='string' && !a.startsWith('#')?'#'+a:a;
 const ramp=(q,c)=>{c.forEach((v,i)=>{let [t,k]=Array.isArray(v)?v:[i/(c.length-1),v];q.addColorStop(t,css(k))});return q};
 const lin=(x,y,u,v,...c)=>ramp(g.createLinearGradient(x,y,u,v),c);
 function paint(t,f,k,s=1){
  const p=typeof t==='string'?new Path2D(t):t;
  if(f){g.fillStyle=css(f);g.fill(p)}
  if(k){g.strokeStyle=css(k);g.lineWidth=s;g.stroke(p)}
  return p;
 }
 const line=(t,k,s)=>paint(t,null,k,s);
 const ell=(x,y,rx,ry,f,k,s,a=0)=>{let p=new Path2D();p.ellipse(x,y,rx,ry,a,0,Math.PI*2);return paint(p,f,k,s)};
 const box=(x,y,w,h,c)=>{g.fillStyle=css(c);g.fillRect(x,y,w,h)};
 const clip=(t,f)=>{g.save();g.clip(typeof t==='string'?new Path2D(t):t);f();g.restore()};
 const group=(a,f)=>{g.save();g.globalAlpha*=a;f();g.restore()};
 const glow=(x,y,u,v,c,a=0)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(u,v);
  let p=ramp(g.createRadialGradient(0,0,0,0,0,1),Array.isArray(c)?c:[c,c.slice(0,6)+'00']);box(-1,-1,2,2,p);g.restore()};
 const blur=(r,f)=>{g.save();g.filter='blur('+(S*r)+'px)';f();g.restore()};
 const finish=(r=0)=>{if(!r)return cv;let f=sheet(cv.width,cv.height),a=f.getContext('2d');a.filter='blur('+(S*r)+'px)';a.drawImage(cv,0,0);return f};
 return {cv,g,S,lin,paint,line,box,ell,clip,glow,group,blur,finish}
}
