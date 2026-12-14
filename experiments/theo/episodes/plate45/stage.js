import * as THREE from 'three';
import {sheet,brushes,sq,seed} from './paint.js';
import * as figure from './actor.js';
import * as town from './town.js';
import {cameraFit,grade} from './match.js';
import * as hit from './hit.js';
// Camera and artwork share a drawing plane. Each vertex is placed on its ray at the depth
// given by the surface function. The archived view is therefore independent of output DPI.
const frame=[3,1.05,529,529*9/16];
const [X,Y,W,H]=frame;
const focal=H/(2*Math.tan(30.7*Math.PI/360));
export const windowRect=frame;
const ball=(x,y)=>-Math.sqrt(Math.max(0,51.25**2-sq(x-274)-sq(y-124)));
const round=(u,w)=>-Math.sqrt(Math.max(0,1-sq(u/w)))*w;
function beam(x,y){const l=156.72-.0775*y,r=211.62-.04*y;return round(x-(l+r)*.5,(r-l)*.5)}
function muscle(x,y,cx,cy,dx,dy,r){
 let t=Math.max(0,Math.min(1,((x-cx)*(dx-cx)+(y-cy)*(dy-cy))/(sq(dx-cx)+sq(dy-cy))));
 return -Math.sqrt(Math.max(0,r*r-sq(x-cx-(dx-cx)*t)-sq(y-cy-(dy-cy)*t)))
}
function model(B,form,d,paint,S,soft,locked){
 const [x0,y0,w,h]=B;
 const step=d>1000?4:1.04,xcount=Math.ceil(w/step),ycount=Math.ceil(h/step);
 const art=brushes(B,S);paint(art);
 const tex=new THREE.CanvasTexture(art.finish(soft));tex.colorSpace=THREE.SRGBColorSpace;
 tex.anisotropy=4;
 const geo=new THREE.PlaneGeometry(1,1,xcount,ycount);
 const pt=geo.attributes.position;
 for(let i=0;i<pt.count;i++){
   let x=x0+(pt.getX(i)+.5)*w,y=y0+(.5-pt.getY(i))*h;
   const z=d+(form?form(x,y):0);
   if(locked)[x,y]=cameraFit(x,y,d);
   pt.setXYZ(i,(x-X-W/2)*z/focal,(Y+H/2-y)*z/focal,-z);
 }
 pt.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();
 const mat=new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false,alphaTest:.001,toneMapped:false,forceSinglePass:true});
 return new THREE.Mesh(geo,mat)
}
export function makeShot(S,q){
 const scene=new THREE.Scene(),cam=S.camera,renderer=S.renderer;
 const full=q.has('proof');
 const aperture=full?[0,0,532,298]:frame;
 cam.fov=30.7;cam.near=10;cam.far=12000;cam.aspect=16/9;
 cam.rotation.set(0,0,0);cam.position.set(0,0,0);if(full)cam.setViewOffset(W,H,-X,-Y,532,298);
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
 scene.background=new THREE.Color('#252432');
 const layers=[];
 function layer(id,draw,bounds,d,f=null,scale=6,soft=0){
  if(!draw)return;
  const obj=model(bounds,f,d,draw,scale,soft,!q.has("unfit"));
  obj.name=id;obj.renderOrder=layers.length+1;
  if(id==='pocket arm')obj.renderOrder=8.6;
  scene.add(obj);layers.push(obj);
 }
 layer('skyline',town.distant,[-6,-8,548,320],6400,null,4,.61);
 layer('glass',town.glass,[187,-8,355,315],3200,(x,y)=>-x*2.7+.66*y,5,.24);
 layer('shops',town.shops,[-4,135,545,176],1550,null,5,.45);
 layer('street',town.street,[-5,116,549,196],1230,(x,y)=>-Math.max(0,y-282)*7,5,.26);
 layer('steel',hit.post,[124,-4,96,310],574,beam,7,.14);
 layer('impact',hit.stone,[104,137,135,166],537,null,7,.12);
 layer('pocket arm',figure.farArm,[285,179,73,117],585,(x,y)=>Math.min(muscle(x,y,315,200,331,247,11),muscle(x,y,331,249,299,278,10)),8);
 layer('trousers',figure.pants,[224,255,90,54],575,(x,y)=>round(x-269,33)*.58,8);
 layer('striking arm',figure.arm,[149,173,100,78],546,(x,y)=>Math.min(muscle(x,y,231,193,188,223,10),muscle(x,y,181,226,171,228,10)),8);
 layer('torso',figure.trunk,[218,155,111,131],552,(x,y)=>round(x-270,y<183?18:39-.17*(y-188))*.74,8);
 layer('head',figure.head,[214,46,124,138],524,ball,8);
 layer('chips',hit.chips,[104,142,134,144],470,null,8);

 const size=q.get('fast')?1920:3840;
 renderer.setSize(size,size*9/16,false);
 function view(yaw=0,rise=0,mode='all'){
  cam.position.set(yaw,rise,0);cam.lookAt(0,0,-535);cam.updateMatrixWorld(true);
  for(const x of layers)x.visible=mode==='all'||mode===x.name||(mode==='cast'&&x.renderOrder>6&&x.renderOrder<12)||(mode==='city'&&x.renderOrder<=4);
  renderer.setRenderTarget(null);renderer.render(scene,cam);
 }
 function print(ctx,grain=true){
  const w=ctx.canvas.width,h=ctx.canvas.height;
  ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.filter='blur('+(w/1920*.54)+'px)';ctx.drawImage(S.glc,0,0,w,h);ctx.restore();
  if(!grain)return;
  const r=seed(91357);const pix=ctx.getImageData(0,0,w,h),a=pix.data;
  if(!q.has('nolight')&&!q.has('unfit')&&!q.get('layer')&&!q.has('x')&&!q.has('y'))grade(a,w,h,aperture);
  for(let i=0;i<a.length;i+=4){
    const l=(r()+r()+r()-1.5)*3.25;
    a[i]+=l;a[i+1]+=l;a[i+2]+=l;
  }
  ctx.putImageData(pix,0,0);
 }
 return {layers,scene,view,print,frame};
}
