// Vectors in a 640 x 360 view. Curves are generated again after posing, never warped bitmaps.
export {seed,clamp,sq,sheet} from '../plate45/paint.js';
export const tau=Math.PI*2, mix=(x,y,t)=>x+(y-x)*t, sin=Math.sin,cos=Math.cos;
export const sat=x=>Math.max(0,Math.min(1,x));
export function smooth(x,a=0,b=1){const t=sat((x-a)/(b-a));return t*t*(3-2*t)}
export const out=t=>1-(1-sat(t))**3;
export const path=pts=>'M'+pts.map(p=>p.join(' ')).join('L');
export const ink='#171123';
export function pen(g){
 const mat=c=>typeof c==='string'&&/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(c)?'#'+c:c;
 function grad(a,c){c.forEach((k,i)=>a.addColorStop(Array.isArray(k)?k[0]:i/(c.length-1),mat(Array.isArray(k)?k[1]:k)));return a}
 const F=(x,y,u,v,...cols)=>grad(g.createLinearGradient(x,y,u,v),cols);
 function P(s,fill,k,w=1){
  const p=typeof s==='string'?new Path2D(s):s;
  if(fill){g.fillStyle=mat(fill);g.fill(p)}
  if(k&&w>0){g.strokeStyle=mat(k);g.lineWidth=w;g.stroke(p)}
  return p
 }
 function E(x,y,r,h,f,k,w=1,a=0){if(r<=0||h<=0)return;let p=new Path2D();p.ellipse(x,y,r,h,a,0,tau);return P(p,f,k,w)}
 const L=(s,k,w=1)=>P(s,null,k,w);
 const box=(x,y,w,h,k)=>{g.fillStyle=mat(k);g.fillRect(x,y,w,h)};
 function glow(x,y,w,h,col,a=0){
  if(w<=0||h<=0)return;
  g.save();g.translate(x,y);g.rotate(a);g.scale(w,h);
  let c=Array.isArray(col)?col:[col,mat(col).slice(0,7)+'00'];
  box(-1,-1,2,2,grad(g.createRadialGradient(0,0,0,0,0,1),c));g.restore()
 }
 function at(x,y,s,a,fn,sy=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,sy);fn();g.restore()}
 function alpha(t,fn,mode){if(t<=0)return;g.save();g.globalAlpha*=sat(t);if(mode)g.globalCompositeOperation=mode;fn();g.restore()}
 function clip(p,fn){g.save();g.clip(typeof p==='string'?new Path2D(p):p);fn();g.restore()}
 function brush(x,y,a,b,u,v,w,c){let z=Math.atan2(v-y,u-x),h=sin(z)*w,k=cos(z)*w;P('M'+x+' '+y+'Q'+(a+h)+' '+(b-k)+' '+u+' '+v+'Q'+(a-h)+' '+(b+k)+' '+x+' '+y,c)}
 g.lineCap='round';g.lineJoin='round';
 return {g,F,P,L,E,glow,box,at,alpha,clip,brush}
}
export function usePaper(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return pen(c.getContext('2d'))}
