import * as T from 'three';
import {seed,tau,sin,cos,path,pen,usePaper} from './art.js';
function skyArt(){
 const a=usePaper(2304,1296),{g,box,F,glow,P,L,brush,E}=a;
 g.scale(3.6,3.6);
 box(0,0,640,360,F(0,0,0,350,'121b37','304564',[.54,'526280'],[.7,'af8795'],[.84,'f6ad81'],'575578'));
 glow(236,265,385,157,['ffc6909d','ff9e8422','f89b7d00']);
 const rand=seed(788);
 for(let i=0;i<148;i++)E(rand()*640,rand()*171,.2+rand()*.5,.4,'f8ead691');
 // Warm undersides are drawn as broken islands within a cooler mass.
 function bank(x,y,s,n){
  a.at(x,y,s,-.01,()=>{
   let pts=[[-180,4],[-151,-2],[-138,-2],[-106,-15],[-80,-12],[-71,-27],[-61,-32],[-51,-40],[-19,-43],[0,-33],[11,-32],[21,-35],[29,-45],[53,-48],[78,-62],[101,-56],[124,-45],[138,-26],[143,-15],[163,-10],[179,0],[231,7],[200,9],[141,5],[98,7],[77,4],[33,8],[12,3],[-12,5],[-77,3]];
   const top=pts.map(([x,y])=>[x,y+(rand()-.4)*7]);
   P(path(top)+'Z',F(0,-56,0,12,n?'253653':'414d6a',n?'314463':'805f77'));
   for(let i=2;i<20;i++){
    const [u,v]=top[i],[r,b]=top[i+1];
    if(rand()<.66)brush(u-2,v+2,(r+u)*.5,(b+v)*.5-1,r+1,b+1,rand()*1.6+.4,n?'b5c5db94':'ffd4aaba');
   }
   for(let i=0;i<17;i++){
    const px=rand()*248-113,py=rand()*11-8;
    brush(px-12,py-2,px+rand()*9,py-rand()*12,px+rand()*38,py+4,rand()*6+.4,n?'5165847b':'ec9b7c8a')
   }
   for(let i=0;i<6;i++){let u=-155+rand()*308,v=12+rand()*11;brush(u-13,v,u+4,v+rand()*2,u+rand()*82,v+2,.4+rand()*2,n?'acb7d274':'fdb18a9d')}
  })
 }
 bank(52,213,.7,false);bank(486,246,.75,false);bank(603,142,1.32,true);bank(5,123,.94,true);
 bank(295,192,.45,false);bank(606,190,.65,true);
 for(let i=0;i<180;i++){let x=rand()*700-30,y=rand()*240;brush(x-9,y,x,y-.6,x+38*rand(),y-.4,rand()*.9,'c5cee51e')}
 glow(294,259,38,26,'ffd092b3');E(294,261,8,8,'ffe8b9');
 return g.canvas
}
function facade(id){
 const A=usePaper(384,1152),{g,box,F,glow,alpha,L,P}=A,r=seed(417+id*33);
 const stone=['2f3146','383849','3c3e59','252a3a','392c3c','28304a','394458','202538'][id%8];
 box(0,0,384,1152,stone);
 let nx=[13,9,15,17,12,20,13,10][id%8],dx=384/nx,dy=1152/(30+id%5*3);
 const trim=id%3===0;
 for(let j=0;j<1152;j+=dy){
  let on=r()>.68;
  box(0,j,384,dy*.83,'141629a4');box(0,j-2,384,1.6,'aebddd40');
  for(let i=0;i<nx;i++){
   if(i%5===0||r()>.85)on=r()>.67;
   const x=i*dx+1.5,y=j+2,w=dx-(trim?7:4),h=dy*(trim?.64:.69);
   let b=on&&r()>.17||r()<.083;
   const tint=b?['ffe0a9','aac6ea','d09165','b0c5cd','ffdcae','ebe6d9','e5bd8a'][Math.floor(7*r())]:['2b334e','393c53','303852','354460','20253b'][Math.floor(5*r())];
   alpha(b?.41+r()*.55:.28+.45*r(),()=>{
    box(x,y,w,h,tint);box(x,y+h-2,w,1.2,'e5eff788');
    if(r()<.31)box(x,y,w,h*r(),'2720365a');
    if(r()<.2)box(x+w*.6,y,w*.31,h,'16173179');
    if(r()<.12)box(x+2,y+h*.61,w*.39,h*.41,'382f43a3')
   });
   if(b&&r()<.17)glow(x+w*.5,y+h*.5,w*2.8,h*1.48,tint+'49');
  }
 }
 for(let i=0;i<=nx;i++){
  const x=i*dx-2;
  box(x,0,1.6,1152,'0c1022af');box(x+1,0,1.1,1152,'8496b947');
  if(trim&&i%3===0){box(x-4,0,7,1152,stone);box(x-3,0,1.5,1152,'8289ae88')}
 }
 for(let i=0;i<7;i++){let x=r()*396,y=r()*1020;P('M'+x+' '+y+'l-320 311h'+(r()*64)+'l320 -320Z','a3bbef0c')}
 box(0,0,384,1152,F(0,0,145,990,'859cbb31',[.4,'9984890b'],'110d2839'));
 box(0,0,384,7,'1b172b');box(0,5,384,3,'b3afce');box(0,0,4,1152,'161327');
 box(0,0,384,1152,F(0,0,384,0,'11132c54','16193500','dbb78518'));
 if(id%3===1){box(0,19,384,4,id%2?'ffbf76':'91ecfc');box(10,0,3,1152,'ddbe9182')}
 return g.canvas
}
function texture(c){
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function town(S){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(43,16/9,.4,2100),r=seed(354);
 const bg=texture(skyArt());scene.background=bg;
 scene.fog=new T.FogExp2('#766e87',.00248);
 const geo=new T.BoxGeometry(1,1,1);
 const material=(col,map=null)=>new T.MeshBasicMaterial({color:col,map});
 const dark=material('#24223a'),roof=material('#4a495f'),gold=material('#fec484'),ice=material('#9fddfa'),signal=material('#ff644c');
 const walls=Array.from({length:12},(_,i)=>{
  const t=texture(facade(i)),g=material('#efeaff',t),k=material('#a1a2c0',t),z=material('#c6c3d5',t);
  return [k,z,roof,dark,g,k]
 });
 const cube=(x,y,z,w,h,d,m)=>{let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);scene.add(o);return o};
 for(let row=0;row<17;row++)for(let col=-6;col<=6;col++){
   if(col===0)continue;
   let x=Math.sign(col)*(63+74*(Math.abs(col)-1)+r()*10),z=70-row*77+r()*13;
   let w=39+r()*25,d=43+r()*24,h=46+105*r()+(Math.abs(col)>1?56*r():0);
   if(row<4&&Math.abs(col)===1)h=90+r()*86;
   const id=Math.floor(r()*12);
   cube(x,h/2,z,w,h,d,walls[id]);
   cube(x,h+.57,z,w+1,1.3,d+1,dark);
   if(id%3===1||r()<.07)cube(x,h+.37,z,w+1.3,.4,d+1.3,id%2?gold:ice);
   cube(x,h+2.7,z,w*.47,4.6,d*.64,roof);
   if(r()<.51){
    const high=8+r()*22;
    cube(x,h+high*.5+4,z,.46,high,.46,dark);
    cube(x,h+high+4,z,.9,.72,.9,signal)
   }
 }
 cube(0,-.7,-480,1200,.8,1550,dark);
 for(let i=-2;i<3;i++)for(let j=0;j<108;j++){
  if(i&&r()<.74)cube(i*4.5,.24,60-j*7,.42,.24,1.05,i>0?gold:signal);
  if(!i)cube(.25,.18,60-j*7,.14,.23,3.4,ice)
 }
 S.renderer.setSize(1920,1080,false);S.renderer.autoClear=true;
 function image(a,x,y,z,yaw,pitch,roll,fov,soft=.5,sky=0){
  cam.near=.4*S.check.nearK;
  if(S.check.jitter)cam.setViewOffset(1920,1080,S.check.jitter[0],S.check.jitter[1],1920,1080);else cam.clearViewOffset();
  cam.fov=fov;cam.position.set(x,y,z);cam.rotation.set(pitch,yaw,roll,'YXZ');cam.updateProjectionMatrix();
  bg.repeat.set(.81,.81);bg.offset.set(.09+yaw*.12,.085+sky);S.renderer.render(scene,cam);
  let g=a.g;g.save();g.filter='blur('+soft*3+'px)';g.drawImage(S.glc,-1,-1,642,362);g.restore();
  a.box(0,0,640,360,a.F(0,1,0,360,'0d102006','31385213','16102e59'));
  a.glow(17,77,315,276,'ffb97830');a.glow(380,222,450,100,'abbde628',-.18)
 }
 return {image,sky:bg.image,cam}
}
