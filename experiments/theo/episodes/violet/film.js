import {Vector3} from 'three';
import {pen,seed,sheet,tau,cos,sin,mix,sat,smooth,out,path,ink} from './art.js';
import {town} from './city.js';
import {fingers,face,body,cast} from './theo.js';
import {star,ring,speed,pulse,trail,shock} from './pulse.js';
import {skyline} from './tower.js';
const cut=[0,23,41,59,82,101,117,150];
const shots=['charge','pinch','glance','release','chase','bore','daylight'].map((name,i)=>({name,n:i+1,id:name,t0:cut[i]/30,t1:cut[i+1]/30}));
export async function build(S){
 const city=town({...S,check:S.check}),roof={keyDir:new Vector3(-1,1,0).normalize()},suite=skyline(city);
 const raw=sheet(1920,1080),g=raw.getContext('2d',{alpha:false,willReadFrequently:true}),A=pen(g),cv=sheet(1920,1080),end=cv.getContext('2d',{alpha:false,willReadFrequently:true});
 const {at,F,P,L,E,glow:G,box,alpha,brush:B}=A;
 const dust=sheet(512,512),d=dust.getContext('2d'),pixels=d.createImageData(512,512),r=seed(31415);
 for(let i=0;i<pixels.data.length;i+=4){let v=r()*205+25;pixels.data.set([v,v,v,255],i)}
 d.putImageData(pixels,0,0);
 const pat=g.createPattern(dust,'repeat');
 function havens(t){
  at(-65*t,0,1,-.027,()=>{
   P('M-65 305L751 289V399H-68Z',F(0,290,0,375,'6e6171','37334e','25263a'),'141427',1);
   L('M-25 308L741 292','f3b98d',1.61);
   for(let j=0;j<7;j++){
    let x=j*128;
    L('M'+x+' 306l13 88M'+(x+3)+' 313l12 85','211f32',1.35)
   }
   L('M-10 331L762 312','181425',1.11)
  })
 }
 function aim(f,t){
  city.image(A,-2+t*5,122,-26*t,-.15-.042*t,.083,-.031+t*.037,43-t*5,1.13);
  havens(t);
  G(43,107,287,225,'ffc1702e');
  const lift=smooth(t,0,.79),light=smooth(t,.24,.98);
  const z=1.28+.19*t+.08*out(t);
  at(261-t*20,201+t*28,z,-.038+.05*t,()=>{
    let [x,y]=cast(A,{f,turn:.39+.13*t,light:light*.69,smile:.14+.61*t,blink:Math.exp(-(((t-.32)*21)**2)),focus:.18+.39*t,wind:.23,lean:.14,lift,push:0,open:0,charge:.72*lift});
    if(t>.28){
     let q=smooth(t,.28,.68);
     pulse(A,x-13,y-3-q*14,6.2*q,f,1,.55);
     pulse(A,x+12,y+6,6.55*q,f,2,.55)
    }
  })
 }
 function pinch(f,t){
  city.image(A,-1-6*t,105,30,-.37+.043*t,.032,.08-t*.15,38,4.32);
  box(0,0,640,360,'10112667');
  let u=smooth(t,.05,.59),meet=smooth(t,.025,.57);
  const x=mix(387,381,t),y=mix(120,147,t)-8*sin(t*4);
  for(let k of [0,1]){G(51+253*k,183-k*69,37-8*k,36-8*k,'ffc27623');E(51+253*k,183-k*69,30-8*k,30-8*k,'fcc07915')}
  at(x-251,y+132,5.12+t*.26,-.31-.061*t,()=>{
   P('M-49 -13L-7 -12L-6 12L-45 18Z',F(-22,-13,-20,11,'635878','282337','18172a'),ink,1.8);
   P('M-60 -9L-10 -8L-14 -5L-60 -2Z','f29140');
   fingers(A,0,.7+.21*u,.19+t*.72);
   P('M-18 -11L-4 -10L-4 11L-21 13Z',F(-10,-11,-7,13,'7e6682','37334d','1d1b2a'),ink,1.46);
   L('M-15 -9L-16 11M-12 -9L-13 12M-9 -9V12M-6 -8V11','1d152c',.65)
  });
  const theta=4.11+u*2.11,dist=(1-meet)*72;
  if(meet<1){
   alpha(1-smooth(t,.27,.56),()=>{
    g.setLineDash([4,3]);L('M372 38Q435 21 453 103M449 217Q403 245 363 212','fff8e7',1.68);g.setLineDash([]);
    L('M441 92L453 103L459 88M368 225L362 211L377 211','fff4d8',2.43)
   });
   for(let j of [-1,1])pulse(A,x+cos(theta)*dist*j,y+sin(theta)*dist*j,(23+u*7)*(1-smooth(t,.47,.6)),f,j===1?1:2)
  }
  const k=smooth(t,.43,.62);
  if(k>0)pulse(A,x,y,k*(43+9*t),f);
  alpha(Math.exp(-(((t-.56)*17)**2)),()=>{
   G(x,y,410,319,'fbc4ffdf');star(A,x,y,283,-.29);speed(A,x,y,38,85,f,.7)
  })
 }
 function reaction(f,t){
  city.image(A,-5+8*t,135,7,-.08,.097,-.11+.089*t,32,3.15);
  const z=3.05+.43*t;
  at(229+t*28,180+8*t,z,-.13+.071*t,()=>{
   at(-3,60,1,.04,()=>body(A,.91,0,.2));
   face(A,.28+.09*t,.74+.11*sin(f*1.32),.59*smooth(t,0,.145)*(1-smooth(t,.144,.296)),smooth(t,.21,.7),.83,.61,f);
  });
  G(570,177,320,250,'ae46ff91');
  pulse(A,594-41*t,224-t*12,68+20*t,f,0,.88);
  for(let j=0;j<7;j++){let b=j*2.39+t*.79;star(A,487+cos(b)*124,202+sin(b)*181,1.3+j*.61,b)}
 }
 function release(f,t){
  let u=smooth(f,61,69),k=smooth(f,67,79),l=sat((f-68)/9),z=1.35-.31*k;
  const shake=f<68?0:Math.exp(-(f-68)*.22)*sin(f*13.63);
  city.image(A,5+t*6,96,-3-t*12,-.27-.194*k,.085,.031+.078*t-.043*k+shake*.064,42+10*k,.77);
  havens(t);
  let cx=191-56*k+shake*7,cy=189+8*k+shake*6;
  const force=u*1.06-.17*smooth(f,70,78);
  let bx,by;
  at(cx,cy,z,.038*shake,()=>{
   const [x,y]=cast(A,{f,turn:.86,light:1-.8*k,smile:.54,focus:.87,blink:0,wind:.24+.92*u,lean:1.45*u-.54-1.05*k,lift:1,push:force,open:smooth(f,64,68),charge:1-u});
   bx=x*z+cx;by=y*z+cy-9
  });
  const x=bx+7+538*l**1.72,y=by-37*l-19*(1-u);
  if(f===67){
    box(0,0,640,360,'140f27');
    speed(A,x,y,89,20,f,1,'d478ff');star(A,x,y,244,-.13);ring(A,x,y,70,68,.1,f,'ffd8ff',3,1.6);return
  }
  if(f>=68){
   alpha((1-k)**.83,()=>shock(A,bx-2,by,14+225*out((f-68)/13),f,1.49,.31));
   alpha(1-smooth(f,71,81),()=>trail(A,x,y,37,Math.max(1,x-bx+13),-.056,f));
   speed(A,bx,by,69,71,f,1-k)
  }
  if(f<78)pulse(A,x,y,38+u*12+12*l,f);
  alpha(Math.exp(-(((f-68)/1.6)**2)),()=>G(bx,by,410,326,'f6c6ffdc'),'screen');
  if(f>=68)for(let n=0;n<41;n++){let h=seed(556+n),t=(f-68)*(.75+h()*.9),a=h()*tau;let x=bx-3+cos(a)*t*6+t*16,y=by+sin(a)*t*7+.16*t*t;B(x,y,x+12,y+1,x+27,y+1,1.3,h()<.5?'ffcfec':'b569f9')}
 }
 function draw({f}){
  const i=cut.findIndex(b=>b>f)-1,t=(f-cut[i])/(cut[i+1]-cut[i]-1);
  // Canvas blur is partially transparent at the image perimeter. Reset both buffers on every seek.
  g.clearRect(0,0,1920,1080);end.clearRect(0,0,1920,1080);
  g.save();g.setTransform(3,0,0,3,0,0);
  if(S.check.jitter)g.translate(S.check.jitter[0]/3,S.check.jitter[1]/3);
  [aim,pinch,reaction,release,...suite][i](f,t,A);
  const vign=g.createRadialGradient(320,175,87,320,175,406);
  vign.addColorStop(0,'#0f112100');vign.addColorStop(.7,'#15102215');vign.addColorStop(1,'#0a061747');box(-1,-1,642,362,vign);g.restore();
  end.save();end.filter='blur(0.55px)';end.drawImage(raw,-1,-1,1922,1082);end.restore();
  end.save();end.globalAlpha=.05;end.globalCompositeOperation='overlay';end.fillStyle=pat;end.fillRect(0,0,1920,1080);end.restore()
 }
 // Each episode receives a fresh stage. The runner and its diagnostic passes both see our composite.
 S.glc=cv;S.render=draw;S.use(roof);
 return {duration:5,cues:[],shots,frame:(t,f=Math.round(t*30))=>({post:{f:Math.min(149,Math.max(0,f))}})}
}
