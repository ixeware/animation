import {ink as K,cos,sin,mix,sat,smooth,out,path} from './art.js';
const hair='#181626',thin='#2e223d';
export function face(A,turn,light,blink,smile,focus,wind,f){
 const {g,F,P,L,E,glow:G,alpha,at,clip,brush:B}=A;
 const W=wind+sin(f*.19)*.24;
 // The crescent terminator moves separately from the flat facial features.
 E(0,0,51.65,51.4,F(-51,-15,49,10,'2f1c22','191222','100f20'));
 const p=E(0,0,48.75,48.55,F(-43,-15,38,22,'eed1b7','cdc3bf','a8a8b9','abb0c1'));
 clip(p,()=>{
  G(-33,-25,62,58,'ffcb8dc2');
  P('M-52 6C-43 35 -12 42 12 32C36 22 47 -7 32 -39L66 -11V58H-54Z',F(-39,22,37,-1,'967f91','818199','787fa3'));
  P('M-54 6L-41 -2L-40 -14L-34 -9L-27 -21L-3 -26L-9 -18L8 -22L25 -27L31 -15L42 -18L47 -9L50 -27L27 -57H-40Z','63577089');
  alpha(light,()=>{
   G(54,10,81,75,['f5c3ff','bb80ffaf','9857df00']);
   P('M13 49Q44 26 44 6L40 11Q45 -3 39 -20L52 -16L54 32Z','fbb7ffbe');
   L('M43 -23Q57 6.5 34 35','fff3ff',3.6)
  });
  L('M-40 29Q-58 -1 -38 -31','ffbe75d7',3.1);
  // Cheek plaster on the near plane.
  at(-30+18*turn,14,1,.32,()=>{
   P('M-8 -3H7Q9 -3 9 -1V2Q9 4 7 4H-7Q-9 4 -9 2V-1Q-9 -3 -8 -3Z',F(-8,-2,9,3,'cb8a69','f6c699','d8a584'),'6d5054',.87);
   L('M-3 -2V3M3 -2V3','7c53576e',.54);
   for(let x of [-6,5.9])for(let y of [-.55,1.55])E(x,y,.51,.55,'a06958')
  });
  for(let i of [-1,1]){
    const x=turn*36+i*(15-5.4*turn*turn),y=-3+i*turn*2;
    const w=(1-(i>0?.41:.11)*turn*turn);
    at(x,y,w,i*.013+turn*.055,()=>{
      const b=i===1?-.28:0;
      L('M-8 '+(-14-b*1.6+focus*(-i*3))+' Q-1 '+(-16-b*1.5-smile*1.3)+' 8 '+(-14-b*1.7+focus*i*3),K,2.9);
      const open=(1-blink)*(1-.24*focus);
      if(open>.04){
       at(1.25,0,1,0,()=>{
        P('M-5.2 -1.9C-6 10.3 5.1 10.3 5.3 -2.1Z','171322');
        if(light>.07)E(2.86,-.05,1.14,1.21,'f9e1ff');
        else E(2.65,-.22,.77,.73,'e8cfb7')
       },open*1.23)
      }
      L('M-6.6 '+(-2.5*open-focus*i*1.9)+'Q-.6 '+(-2*open+blink*3.3)+' 7.4 '+(-2*open+focus*i*1.9),K,2.45);
      B(-4,7.1,-1,9,3.6,7.7,.59,'75627d8a')
    })
  }
  at(turn*37,19,1-turn*turn*.26,-.06,()=>{
    L('M-9 '+(-smile*1.3)+'Q-.1 '+(1+smile*4.3)+' 8 '+(-1-smile*3.1),K,2.31)
  });
 });
 // Separate tufts swing around their roots, with a reflected purple edge.
 let tips='M-45 5L-54 -8L-59 -4Q-58 -17 -54 -23L'+(-69-4*W)+' '+(-31+W*3)+'Q-54 -30 -50 -36L'+(-61-W*5)+' '+(-49+W*5)+'L-40 -46L'+(-43-6*W)+' '+(-62+5*W)+'L-25 -54L-21 -72Q-9 -66 -4 -59L'+(9-6*W)+' '+(-76-W*3)+'L14 -60L34 '+(-69-4*W)+'L31 -53Q43 -55 54 -54L45 -43L62 '+(-33-5*W)+'L48 -31Q53 -20 48 -17Q39 -20 31 -31L29 -23Q21 -26 16 -31Q6 -25 -8 -24L-1 -32Q-11 -28 -26 -31Q-25 -22 -34 -16L-37 -22L-40 -4Z';
 let fringe=P(tips,F(-28,-71,12,-7,'333044','201d30','171525','141224'),'100d1b',3.02);
 clip(fringe,()=>{
  P('M-61 -21L-43 -31L-47 -38L-36 -37L-35 -43L-19 -39L-26 -46L-7 -43L-2 -51L6 -46L19 -49L15 -45L36 -47L28 -52L61 -59L28 -85H-74Z','6b657a50');
  P('M-54 -36L-35 -32L-40 -39L-25 -36L-24 -42L-17 -37L-11 -41L-9 -36L6 -39L-3 -35L-23 -34L-16 -32Z','80758b58');
  B(-49,-48,-33,-44,-22,-43,1.87,'f6bf8178');B(-18,-59,-12,-53,-9,-48,1.3,'b8a2a480');
  G(-64,-44,56,41,'ef946848');
  alpha(light,()=>G(61,-17,59,45,'9855eedf'));
 });
 L('M-52 -24L-64 -30M-56 -47L-40 -44L-41 -56M-22 -68L-13 -64','ffc77eab',1.51);
 alpha(light,()=>L('M33 -51L50 -53L42 -42L57 -34L46 -32L48 -18','dda8ff',1.72))
}
// A hand in its own drawing space. Coordinates of each tip are obtained from the posed joints.
export function fingers(A,release,charge,light){
 const {g,F,P,L,E,glow:G,alpha,at,clip,brush:B}=A;
 const skin=F(3,-9,14,14,'ffe1b5','dbb6ae','a594a9');
 // curled ring and little finger
 P('M3 1Q14 -5 22 -2C34 1 26 9 24 12L20 14Q15 17 6 10Z','857791',K,1.6);
 for(let n=0;n<2;n++)at(16+n*5.6,9.5-n*2,1,n*.17,()=>{
  P('M-4 -6C-4 6 -2 7 2 6Q4 5 3 1L2 -6Z',F(-1,-4,1,6,'dcb7a4','b39899','87748f'),K,1.2);
  L('M-3 2Q0 1 2 1','533f54',.48)
 });
 // The middle finger is drawn behind the index and unfolds on release.
 at(15,-4,1,-.43-.46*charge+.83*release,()=>{
  const mid=P('M-4 -3Q3 -5 11 -4L22 -2Q28 -1 29 1Q30 4 26 5L13 4L-2 5Z',F(2,-4,1,6,'ffd6b7','b19bac','70658b'),K,1.37);
  B(11,-3,12,0,10,2,.42,'593f50');L('M13 -2L13 -.9','74565b',.42);
  P('M21 -2Q29 -1 28 1.5L23 1.5Q21 1.1 21 -2Z','e5cbbe','694f61',.37)
 });
 const whole=P('M-11 -7Q-6 -5 0 -7L10 -10Q13 -11 17 -9L23 -5L24 0L21 5L16 7L13 10Q8 12 2 9L-10 9Z',skin,K,1.66);
 clip(whole,()=>{
  P('M-15 1L-4 2L-2 0L7 4L5 2L18 -1L26 1L27 12H-15Z','746b8a');
  P('M-8 -7Q5 -6 10 -11L12 -8L7 -5L6 -6Z','ffe5c5');
  B(-2,-4,5,-5,10,-8,.44,'7b535b');B(0,-2,7,-3,12,-5,.53,'76565f')
 });
 at(14,-6,1,-.07+.28*charge-.34*release,()=>{
   const bent=charge*(1-release);
   const end=31-4*bent;
   const shape='M-3 -4Q0 -6 4 -5L13 -4Q15 -4.5 17 -4L'+(end-4)+' '+(-3+3*bent)+'q6 0 5.4 3.4q-.5 2 -4.1 2.6L15 3L11 4L0 4';
   L(shape,K,1.5);const ix=P(shape,F(0,-5,-.7,4,'ffdfbe','eccbb6','c7aab0'));
   clip(ix,()=>{
    P('M0 1L4 2L9 .1L11 1L14 .2L23 1.1L33 0V8H-2Z','8f809d');B(14,-4,13,-2,13,.6,.38,'614859');
    B(16,-4,15,-3.4,15,-2,.4,'674857');
    L('M23 -1Q23 -3 25 -3L31 -2.4L31 0L25 .3Q23 .2 23 -1','8f6b6b',.42)
   });
   alpha(light,()=>L('M-.4 -4.7L12 -4L16 -4L'+(end-3)+' '+(-2.7+3*bent),'ffe0ff',1.25));
 });
 // thumb on top, travelling through the pinch, with separate thenar crease
 at(7,-2,1,-.2-.76*charge+.98*release,()=>{
  const t='M-4 3C-2 -1 1 -3 5 -3L12 -5Q15 -7 19 -6Q25 -5 23 -1L19 2Q16 3 14 2L8 6Q5 9 1 8';
  L(t,K,1.34);const th=P(t,F(10,-5,12,6,'ffddbd','ebc8b2','b693a9'));
  clip(th,()=>P('M0 6Q9 2 11 0L13 1L21 -1L24 -4V8H0Z','867f9a'));
  P('M16 -5Q20 -6 22 -4L21 -2Q18 .2 16 -1Z','e9cbbd','98706f',.41);
  B(11,-4,10,-2,11,0,.54,'765762')
 });
 alpha(light,()=>G(30,-8,35,33,'cb80ff9a'),'screen');
 B(-7,-6,-4,-7,-1,-7,1,'fff1cc');
}
// Shoulder, elbow and wrist are independent. Each sleeve is a tapered contour along the bone.
function sleeve(A,x,y,X,Y,r,u,lite,near=false){
 const {at,F,P,L,clip,brush:B,glow:G,alpha,E}=A;
 const len=Math.hypot(X-x,Y-y);
 at(x,y,1,Math.atan2(Y-y,X-x),()=>{
  let b=len;
  const shape='M-4 '+(-r+.7)+'Q0 '+(-r-1.4)+' '+b*.38+' '+(-r*.89)+'L'+b*.5+' '+(-r*.83-1.3)+'L'+b*.63+' '+(-r*.81)+'L'+(b-1)+' '+(-u)+'Q'+(b+u*.84)+' '+(-u+1)+' '+(b+u*.67)+' 0Q'+(b+u*.7)+' '+(u*.94)+' '+b+' '+u+'L'+b*.68+' '+(u+1)+'L'+b*.65+' '+(u+2.8)+'L'+b*.31+' '+r+'Q-5 '+(r+1)+' -8 '+(r*.5)+'Q-12 0 -4 '+(-r+.7)+'Z';
  let obj=P(shape,F(1,-r,-5,r,'57536a','414157','343447','222238'),K,2.65);
  clip(obj,()=>{
   P('M-5 1Q11 5 '+b*.55+' 0L'+b*.44+' 5L'+b+' 1L'+(b+15)+' 9V20H-7Z','202039');
   L('M-6 '+(-r*.64)+'Q'+b*.34+' '+(-r*.83)+' '+(b+6)+' '+(-u*.65),'bd5125',3.31);
   L('M-2 '+(-r*.67)+'Q'+b*.34+' '+(-r*.88)+' '+(b+6)+' '+(-u*.71),'ffaf52',1.78);
   B(b*.37,r*.91,b*.51,5,b*.59,-3,1.09,'161328');B(b*.61,r,b*.64,6,b*.74,4,.87,'1a1529');
   B(-3,r-1,b*.2,r-7,b*.27,1,.76,'191729');
   L('M-7 '+(-r+1)+'Q9 '+(-r+.5)+' '+(b+.1)+' '+(-u+1),'ffba7892',1.63);
   alpha(lite,()=>G(b+2,-4,b*.89+4,33,'a15bffd7'),'screen')
  })
 })
}
export function body(A,light,lean,swish){
 const {P,F,L,E,at,clip,brush:B,alpha,glow:G}=A;
 // Far shoulder under the collar. A small rim continues around the neck.
 P('M-16 -29L-17 -4L-36 5L24 7L13 -6L13 -28Z',F(-18,-10,16,-3,'ddb598','9e8591','797899'),K,2.6);
 P('M-19 -25L18 -23L14 -3Q0 2 -18 -10Z','665d7c');
 const pants=P('M-35 91L33 89L44 158L47 189L45 201L52 251L26 254L18 188L1 126L-8 187L-16 250L-45 246L-39 187L-43 146Z',F(-45,135,41,155,'474357','242437','343248','212338'),K,2.71);
 clip(pants,()=>{
   P('M-49 123L-31 134L-6 119L-15 132L-24 185L-17 204L-1 146L20 209L10 138L25 143L5 122L40 112V86H-49Z','1c1a30');
   L('M-40 128L-35 186L-42 241M32 119L42 196L47 241','e5934d',1.9);
   B(-38,164,-28,161,-24,166,1.75,'191624');B(22,174,26,171,45,171,1.4,'191624')
 });
 let nearX=-72-3*swish;
 sleeve(A,-41,19,nearX,60,14,11,light*.05,true);
 sleeve(A,nearX,60,-42,91,12,9,light*.05);
 const torso='M-17 -7Q-27 -2 -42 2Q-53 6 -51 22L-41 40L-38 66L-41 84L-39 92L-40 101Q-7 107 34 101L37 92L35 85L39 76L37 59Q38 40 46 26L48 11Q44 4 32 1L15 -6L5 5Z';
 const jacket=P(torso,F(-55,36,49,52,'665667','444255','393849','34364a','29263e'),K,2.75);
 clip(jacket,()=>{
   P('M-46 24L-29 53L-31 39L-24 57L-16 60L-8 81L-6 79L-18 59L-35 59L-29 89H-46Z','241f32');
   P('M-49 19Q-2 30 52 17L48 38Q-2 50 -44 40Z',F(-38,14,38,28,'ffb14f','ff9329','ed7925','d56229'),'291825',1.2);
   P('M-42 20L-29 30L-30 25L-21 36L-23 33L-14 42L-8 46H-48Z','b2512aa6');
   L('M-41 22Q2 31 48 19','ffe2a773',1.12);
   P('M47 8L30 23L35 19L25 57L31 51L26 77L14 85L29 83L37 100H54Z','19163279');
   B(-33,12,-29,25,-17,35,1.53,'291d2a');B(-28,26,-27,31,-20,35,.84,'ffcc89ad');
   B(38,40,35,47,23,51,1,'242233');
   B(-25,50,-14,57,-9,66,1.61,'17162a');B(-30,56,-24,55,-15,59,.91,'292233');
   B(23,72,19,81,7,82,1.25,'1a192d');B(17,83,29,86,37,80,1.41,'191627');
   L('M-40 89Q-3 96 38 90M-40 94Q1 100 35 93','151326',1.14);
   P('M3 1Q7 36 4 66L7 107L11 107L8 67Q11 35 8 4Z','1e1b31');
   L('M6.3 2Q10 40 6.8 65L9 103','968d98',.76);
   L('M-40 66L-21 84L-23 87L-42 70M35 63L22 78','181829',2.3);
   P('M18 10L27 9L24 11L28 10L19 15L21 12L16 13Z','e8e5dc');
   alpha(light,()=>G(50,6,65,97,'9958ecc2'),'screen');
   G(-45,8,24,54,'ffb7655c')
 });
 P('M-27 -14L-7 -8L5 2L18 -10L26 -10L25 3L8 14L3 14L-25 3Z',F(-22,1,24,-8,'51475b','2f2b42','171829','4f465a'),K,2.29);
 L('M-24 -10L-9 -5L3 5L2 12M11 3L23 -5','958799',.89);
 P('M4 9L8 8L10 17L6 19L4 17Z','ccc0b4',K,1.15);
 L('M-37 5L-25 1M-41 44L-36 65L-39 72','ffb36a9e',1.58);
 P('M-48 84L-36 73L-27 81L-34 91Z','877988',K,1.5);
 P('M-44 68L-30 80L-37 89L-51 76Z',F(-49,69,-38,84,'514855','242337'),K,2.1);
 L('M-47 74L-38 81M-48 77L-39 84','161429',.6)
}
export function cast(A,q){
 const {at,F,P,L,alpha,glow:G}=A;
 const {f,turn,light,smile,blink,focus,wind,lean,lift,push,throwing,open,charge}=q;
 const shoulder=[37+lean*8,15+3*wind];
 let ex=mix(54,65,lift)+37*push,ey=mix(64,52,lift)-38*push;
 let wx=mix(47,87,lift)+75*push,wy=mix(97,1,lift)-4*push;
 const angle=mix(.78,-.73,lift)+.68*push-.09*wind;
 const size=.64+.095*lift+.06*push;
 const b=2.2*sin(.18*f);
 // Draw the pocket side last to hide the jacket seam. The other arm swings past the torso.
 sleeve(A,...shoulder,ex,ey,14.8,10.9,light*.63);
 at(lean*3,0,1,lean*.06,()=>body(A,light,lean,wind));
 at(lean*5,-60+b,1,-.085+focus*.138+wind*.076,()=>face(A,turn,light,blink,smile,focus,wind,f));
 sleeve(A,ex,ey,wx,wy,11.44,8.2,light);
 at(wx,wy,size,angle,()=>{
  fingers(A,open,charge,light);
  P('M-19 -12L-4 -11L-5 11L-18 12Z',F(-6,-12,-14,10,'63516a','3f3d57','232037'),K,2.42);
  L('M-15 -8L-16 9M-11 -8L-12 8M-8 -8L-9 8','1e1b32',.99);
  alpha(light,()=>L('M-18 -11L-6 -10L-6 -4','ecb4ff',1.72))
 });
 const dx=size*(50+push*6),dy=-(8+4*charge)*size;
 return [wx+dx*cos(angle)-dy*sin(angle),wy+dy*cos(angle)+dx*sin(angle)]
}
