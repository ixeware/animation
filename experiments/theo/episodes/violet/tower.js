import {seed,tau,sin,cos,mix,sat,smooth,out,path,ink} from './art.js';
import {star,ring,speed,pulse,trail,shock} from './pulse.js';
// A projected tower in local coordinates. Cut different openings out of the front and rear
// elevations. The reveal between them is a stack of slabs and snapped glass fins.
const random=seed(8702);
const teeth=Array.from({length:90},(_,j)=>(1+random()*.106+(j%9===3?random()*.172:0)));
function profile(u,v,r,seedOffset=0){
 return teeth.map((b,j)=>{
  const a=tau*j/teeth.length,z=teeth[(j+seedOffset)%teeth.length]*r;
  return [u+z*cos(a),v+z*sin(a)]
 })
}
const lerp=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
function spire(A,X,Y,S,angle,yaw,damage,fire,f,reverse=false){
 const {at,g,L,P,E,box,clip,F,glow:G,alpha,brush:B}=A;
 const pt=(x,y,z=0)=>{
  let w=1/(1-y*.00074+z*.00156-x*yaw*.00096);
  return [(x+z*yaw)*w,(y-z*.18+x*yaw*.125)*w]
 };
 const rnd=seed(4044);
 at(X,Y,S,angle,()=>{
  const a=pt(-108,-171),b=pt(108,-171),c=pt(108,317),d=pt(-108,317);
  const paintFace=(u,v,w,z,side=false)=>{
   const dark=side?'18172a':'252236';
   const pt2=(s,t)=>lerp(lerp(u,v,s),lerp(z,w,s),t);
   const quad=(i,j,h,k)=>path([pt2(i,j),pt2(h,j),pt2(h,k),pt2(i,k)])+'Z';
   P(path([u,v,w,z])+'Z',F(u[0],u[1],v[0],w[1],side?'252337':'60506a',side?'33364c':'424862',side?'25283c':'393b55',dark),ink,1.65);
   const count=side?6:23,rows=39;
   for(let j=0;j<rows;j++){
    const y=j/rows;
    const on=rnd()<.21;
    P(quad(0,y,1,y+.019),side?'1b1e31':'20283d');
    if(j%8===1)P(quad(0,y,1,y+.004),'c5aab58b');
    for(let i=0;i<count;i++){
      let x=i/count,k=(on&&rnd()<.65||rnd()<.186);
      let col=k?['ffe2b5','b1d3ea','edb777','bfd7e3','ffe2ac'][Math.floor(rnd()*5)]:['3a4059','313d50','444962','292944'][Math.floor(rnd()*4)];
      alpha((k?.41+.48*rnd():.6)*(side?.53:1),()=>{
       P(quad(x+.08/count,y+.0017,x+.92/count,y+.017),col);
       if(k&&rnd()>.54)P(quad(x+.12/count,y+.002,x+.65/count,y+.009),'15172c90')
      })
    }
   }
   for(let i=0;i<=count;i++){
    const x=i/count,k=i===0||i===count||i%5===4;
    const l=pt2(x,0),r=pt2(x,1);
    L(path([l,r]),'17172b',k?2.82:.85);
    if(k){
     L(path([[l[0]+.66,l[1]],[r[0]+.78,r[1]]]),side?'a5816999':'afa0af',.78);
     if(i===4||i===19)L(path([l,r]),'f8be7abf',1)
    }
   }
   if(!side){
    P(quad(0,.015,1,.02),'ffddac');P(quad(0,.025,1,.028),'c8996b');
    P(quad(.05,.008,.056,1),'b3cbebce');P(quad(.948,.008,.954,1),'b3cbebce');
    alpha(.18,()=>{
     for(let j=0;j<4;j++){
       let h=j*.19;P(path([pt2(.99,h+.06),pt2(0,h+.24),pt2(0,h+.2),pt2(.99,h+.015)])+'Z','b5bad7')
     }
    })
   }
  };
  const sideX=yaw>0?108:-108;
  const radius=58.4*damage;
  if(yaw>0)paintFace(b,pt(108,-171,80),pt(108,317,80),c,true);
  else paintFace(pt(-108,-171,80),a,d,pt(-108,317,80),true);
  // Stepped penthouse, illuminated copper crown, antenna and aviation lamps.
  const q=(points,fill,k,w)=>P(path(points.map(e=>pt(...e)))+'Z',fill,k,w);
  for(let i=2;i>=0;i--){
    let h=171+i*16,w=93-i*16;
    q([[-w,-h-18],[w,-h-18],[w,-h+3],[-w,-h+3]],'2c3049',ink,1.13);
    q([[Math.sign(yaw)*w,-h-18],[Math.sign(yaw)*w,-h-18,54],[Math.sign(yaw)*w,-h,54],[Math.sign(yaw)*w,-h]],'1f2033',ink,1);
    for(let v=-w+4;v<w-5;v+=6.5)q([[v,-h-14],[v+3.25,-h-14],[v+3.25,-h-6],[v,-h-6]],i%2?'ead596':'b8b9cf');
    L(path([pt(-w,-h-17),pt(w,-h-17),pt(w,-h-17,53)]),'fcd59b',1.89)
  }
  for(let j=-2;j<3;j++){
    let x=j*20,h=276-Math.abs(j)*25;
    L(path([pt(x,-200),pt(x,-h)]),'19182b',2.04);L(path([pt(x+.5,-212),pt(x+.5,-h)]),'d6c6ba',.6);
    const [u,v]=pt(x,-h);E(u,v,1.43,1.48,'ff8d72');G(u,v,7,7,'fd654aaa')
  }
  const rim=profile(0,0,radius).map(p=>pt(...p)),back=profile(0,0,radius*.966,21).map(p=>pt(...p,80));
  g.save();
  if(damage>.01){
   const cut=new Path2D('M-570 -640H590V650H-570Z'+path(rim)+'Z');g.clip(cut,'evenodd')
  }
  paintFace(a,b,c,d);
  // Deco diamond high on the curtain wall, visible across cuts.
  q([[-16,-133],[0,-150],[16,-133],[0,-116]],'232639','f2c989',1.78);
  q([[-9,-133],[0,-143],[9,-133],[0,-123]],'d3895a','ffd69a',1.35);
  q([[0,-143],[2.1,-133],[0,-123],[-2.1,-133]],'fff3cf');
  L(path([pt(-80,-133),pt(-17,-133)]),'ffe0a8',1.23);L(path([pt(16,-133),pt(81,-133)]),'ffe0a8',1.23);
  G(0,-120,135,39,'ffc36531');
  if(fire>.01)alpha(fire,()=>G(0,0,157,148,['fff5ff','ce76ffdd','6618ee00']),'screen');
  g.restore();
  if(damage>.01){
   // The back aperture is unpainted so the actual animated skyline shows through it.
   g.save();g.clip(new Path2D(path(rim)+'Z'));
   g.clip(new Path2D('M-400 -400H400V450H-400Z'+path(back)+'Z'),'evenodd');
   box(-170,-150,360,330,'121226');
   for(let j=0;j<rim.length;j++){
    let k=(j+1)%rim.length;
    P(path([rim[j],back[j],back[k],rim[k]])+'Z',j%3?'29223c':'4b385b','18182d',.7)
   }
   for(let y=-64;y<67;y+=11){
     const slab=path([pt(-85,y),pt(82,y),pt(82,y,29),pt(-85,y,29)])+'Z';
     P(slab,'5a4b69','1d142c',1.23);L(path([pt(-81,y),pt(84,y)]),'b89ccc',.83);for(let k=0;k<13;k++){let x=k*12-72;L(path([pt(x,y),pt(x,y+10)]),'19152b',.8)}
   }
   L(path(back)+'Z','ffcca0',2.4);g.restore();
   L(path(rim)+'Z','120f26',4.64);
   for(let i=0;i<rim.length;i++){
     const [x,y]=rim[i],n=rim[(i+1)%rim.length],m=rnd();
     P(path([[x,y],n,[n[0]*(1.04+m*.14),n[1]*(1.03+m*.14)],[x*1.05,y*1.01]])+'Z',['594561','a290a9','342939','997c97'][i%4],ink,.69);
     if(i%2)L(path([[x,y],n]),m>.4?'ffa674':'f6bcff',1.7+fire*1.8);
     if(i%4===0){
      let chain=[[x,y]],d=4+Math.floor(rnd()*5),b=Math.atan2(y,x);
      for(let k=0;k<d;k++){
       const a=chain[k];let j=b+(rnd()-.56)*1.94;
       if(Math.abs(a[0])<98)chain.push([a[0]+cos(j)*7,a[1]+sin(j)*8]);else break
      }
      L(path(chain),'100f24',1.02);if(i%8===0)L(path(chain.slice(0,3)),'ffa9fe',.49)
     }
   }
   for(let i=0;i<7;i++){
    let [x,y]=rim[48+i*3];L('M'+[x,y]+'q'+[4,9,1+i*1.4,9+rnd()*11],'181425',.98)
   }
   alpha(fire,()=>{
    L(path(rim)+'Z','ba5bff',6.9);L(path(rim)+'Z','ffe0ff',2);
    for(let i=0;i<14;i++){const [x,y]=rim[(i*7)%rim.length];G(x,y,41,42,'ab4eff9a')}
   },'screen')
  }
 });
}
function wreckage(A,x,y,s,elapsed,amount=1){
 const {at,L,P,E,glow:G,alpha,F,brush:B}=A,rng=seed(2224);
 // The shock ejects fragments out of the facade. Gravity acts in world space.
 for(let j=0;j<212;j++){
  const a=rng()*tau,v=1.6+7.8*rng()**2,p=rng(),b=rng(),rot=rng()-.5,h=rng();
  const t=elapsed-p*4;if(t<=0)continue;
  let depth=1/(1-Math.min(.73,(h-.25)*t*.029));
  let dx=cos(a)*(52+v*t),dy=sin(a)*(56+v*t*.87)+.084*t*t;
  let size=(.58+6.6*b**5)*s*depth;
  const X=x+dx*s*depth,Y=y+dy*s*depth;
  if(X< -40||X>680||Y< -54||Y>404)continue;
  alpha(amount*sat(t*.7),()=>{
   if(j%4===0){
    B(X,Y,X-dx*.1,Y-dy*.1,X-dx*.24,Y-dy*.24,.9*s*depth,'ffc194');E(X,Y,1.3*depth,1.1*depth,'ffedd0');G(X,Y,9,7,'ff93597f')
   }else at(X,Y,size,a+t*rot,()=>{
    if(j%7===1||j%3===0){
     P('M-2 .8L-.51 -1.32L.54 -.88L1.36 .74L.71 .56L.21 1Z',j%3?'c1bcf8bc':'526997a0','241735',.17);
     L('M-1.9 .78L-.51 -1.32L.54 -.88','ffeac7',.23);return
    }
    const face=cos(t*.22+j)*.85+.1;
    P('M-.8 -.8L.69 -1L1 .1L.65 .82L-.69 .67Z',j%3?'25243a':'554667','110e20',.2);
    P('M-.8 -.8L.69 -1L'+[.87*face,.46]+'L-.7 .56Z',j%6===1?'c0c9ef':face>0?'9a84ab':'514f6d');
    L('M-.78 -.72L.63 -.95',j%5?'e1c4ff':'ffb472',.19)
   },size*(.23+.95*Math.abs(sin(t*.15+j))))
  })
 }
}
function dust(A,x,y,s,t,side=1){
 const {at,F,P,E,alpha,glow:G,brush:B}=A,d=seed(753);
 for(let i=0;i<26;i++){
  let a=i*2.4,b=d(),h=d(),q=t-h*5,r=s*(12+b*21)*out(q/10),speed=.7+3.4*d();
  if(q<=0)continue;
  const X=x+cos(a)*(44+out(q/35)*speed*29)*s+side*q*.6,Y=y+sin(a)*(46+out(q/36)*speed*27)*s-s*.935*q;
  alpha(.92*(1-smooth(q,5,19+b*27)),()=>at(X,Y,r,a*.15+q*.022,()=>{
    let p='M-.94 .25Q-1.26 -.31 -.76 -.4Q-.63 -.97 -.17 -.81Q.2 -1.36 .56 -.7Q1.04 -.63 .84 -.23Q1.32 .17 .69 .39Q.65 .9 .18 .77Q-.18 1.24 -.56 .59Q-1.07 .64 -.94 .25Z';
    P(p,F(0,-1,.4,1,'e8cbe8','93859e','4a4764'),'39314d',.037);
    P('M-.92 .24Q-.78 .45 -.59 .06Q-.27 .46 .05 .11Q.48 .29 .55 -.08Q.81 .05 .87 -.2Q1.28 .32 .67 .35Q.63 .89 .15 .73Q-.19 1.16 -.52 .54Q-1 .59 -.92 .24Z','484160bc');
    B(-.8,-.26,-.54,-1,-.17,-.7,.12,'ffdcc7');B(-.15,-.72,.21,-1.22,.5,-.65,.14,'f8dcdf')
  }))
 }
}
function haze(A,f,t){
 const {P,L,E,F,box,glow:G,alpha,brush:B}=A;
 const r=seed(57);
 G(251-64*t,161,256,140,['fff1c5cc','ffb08975','f3918900']);
 for(let i=0;i<51;i++){
  let x=(r()*870-101)-(t*44),y=111+r()*92,w=12+r()*35;
  B(x,y,x+w,y+r()*10,x+w*2,y+4,.6+r()*2.4,'ffe6c169')
 }
 // Distant spires sit well behind the aperture and move more slowly than its rim.
 for(let j=0;j<54;j++){
  const x=j*16-45-t*42,y=187+r()*46,w=8+r()*17,h=r();
  if(x<203||x>435)continue;
  box(x,y,w,102,F(0,y,0,y+51,'615870ce','50567300'));box(x+1,y,w*.3,94,F(0,y,0,y+51,'b68a87bd','b4818300'));
  for(let row=0;row<8;row++)for(let col=0;col<3;col++)if(sin(row*19+col*j)>.73)box(x+3+col*3.9,y+4+row*3,1.65,1.45,'ffce91b4');
  if(h<.31)L('M'+[x+w*.5,y]+'v-14','6a576f',.75)
 }
 G(254,202,432,79,'ffb9895c')
}
export function skyline(city){
 function chase(f,t,A){
  const {P,L,glow:G,alpha,brush:B}=A;
  const z=44-206*(.55*t+.45*t*t),s=50/(268+z);
  const roll=.157-.281*t;
  city.image(A,6-12*t,97+13*t,z,-.029-.051*t,-.125+.156*t,roll,65-t*13,.29);
  const cx=344+20*t,cy=146+36*t;
  spire(A,cx,cy,s,roll,.27,0,.46*t,f);
  const x=166+161*out(t),y=261-108*out(t)+33*t;
  const r=62-39*out(t);
  const angle=Math.atan2(cy-y,cx-x);
  trail(A,x,y,r*.92,545,angle,f);
  for(let j=0;j<3;j++){
    let u=(t*1.62+j*.318)%1;
    alpha(.83*(1-u),()=>shock(A,x-102*u,y+44*u,26+251*u*u,f,-.47,.85))
  }
  speed(A,cx,cy,133,42,f,.89);
  pulse(A,x,y,r,f);
  G(x,y,244,103,'9a60f96a',-.47)
 }
 function strike(f,t,A){
  const {P,L,F,E,box,at,alpha,glow:G,brush:B}=A;
  const dt=f-107,dmg=out((dt+.5)/4),fire=smooth(dt,-4,0)*(1-.49*smooth(dt,2,12));
  let shake=dt>0?sin(dt*88.7)*Math.exp(-dt*.24):0;
  let X=403-t*157+shake*19,Y=178+21*t+shake*11,s=.99+.32*t;
  city.image(A,-6+t*10,123,-38,-.09,.023,-.1+.175*t,.37*100,1.3);
  spire(A,X,Y,s,-.111+.184*t+.042*shake,.73-.11*t,dmg,fire,f);
  if(dt===0||dt===1){
   const voids=dt===0?'161125':'f8e1c7',line=dt===0?'fce6de':'19112b';
   box(0,0,640,360,voids);
   at(X,Y,1,-.13,()=>{
    P('M-430 -32L-169 -9L-46 -15L-77 -40L-6 -24L27 -104L21 -26L190 -58L73 -7L330 -2L39 11L106 63L13 26L-19 126L-26 29L-115 58L-81 19L-430 23Z',line);
    E(0,0,39+dt*20,42+dt*15,line);
    let r=seed(332);
    for(let i=0;i<96;i++){
     let a=r()*tau,z=62+r()*175;
     B(cos(a)*z*.39,sin(a)*z*.39,cos(a)*z*.64,sin(a)*z*.64,cos(a)*z,sin(a)*z,r()**4*4+.3,line)
    }
   });
   speed(A,X,Y,97,65,f,1,line);return
  }
  if(dt<0){
   const x=X+dt*58,y=Y-dt*8;
   trail(A,x,y,31,363,-.138,f);pulse(A,x,y,32+fire*10,f);speed(A,X,Y,64,80,f,.7)
  }else{
   alpha(1-smooth(dt,2,10),()=>trail(A,X+51,Y-6,44,651,-.138,f));
   G(X,Y,230,211,['f9e0ff','c36afa7f','891aff00']);
   pulse(A,X+6,Y,55*smooth(dt,10,0),f);
   shock(A,X,Y,dt*33,f,1.41,.52);
   alpha(.8,()=>shock(A,X,Y,dt*21,f,1.39,.77,'cba0ff'));
   dust(A,X,Y,s,dt,1);wreckage(A,X,Y,s,dt);
   speed(A,X,Y,96,84,f,.9)
  }
 }
 function exit(f,t,A){
  const {at,glow:G,P,alpha,L,E,F}=A,dt=f-117;
  const u=out(t),k=smooth(t),shake=sin(dt*7.83)*Math.exp(-dt*.2);
  const x=297+60*u-47*k+16*shake,y=162+53*u-7*t+8*shake,s=1.97-.91*out(t*1.26)-.19*t;
  const roll=.108-.192*k;
  city.image(A,14-34*t,151+17*t,-91-38*t,.12-.306*t,.155-.126*t,roll*.83,52+.15*u,.55,-.078);
  haze(A,f,t);
  spire(A,x,y,s,roll,-.55+.95*k,1,.96-.82*out(t*.95),f,true);
  if(dt<19){
    const u=dt/10,px=x+u*u*495,py=y-71*u;
    alpha(1-smooth(dt,7,16),()=>{
     trail(A,px,py,55+u*31,Math.max(10,px-x+8),-.17,f);pulse(A,px,py,67+dt*8.4,f);
    });
    alpha(1-smooth(dt,4,18),()=>shock(A,x,y,53+dt*18,f,1.28,.69));
    speed(A,x,y,64,97,f,1-smooth(dt,1,12))
  }
  dust(A,x,y,s,dt+5,1);wreckage(A,x,y,s,dt+3);
  const rng=seed(743);
  for(let j=0;j<29;j++){
    let a=rng()*tau,b=rng(),dy=(t*(35+155*rng())+b*38)%94,lx=x+cos(a)*s*61+(b-.5)*t*44,ly=y+sin(a)*s*59+dy*(.45+b*.8);
    if(sin(a)<0&&dy<17)continue;
    E(lx,ly,.68,1,'ffd890');G(lx,ly,6,5,'ff983d95')
  }
  alpha(1-smooth(dt,3,9),()=>G(x,y,446,307,'eb9eff76'),'screen')
 }
 return [chase,strike,exit]
}
