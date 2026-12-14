import {tau,seed,sin,cos,mix,sat,smooth,out,path} from './art.js';
export function star(A,x,y,r,ang=0,col='fff5ff'){
 A.at(x,y,r,ang,()=>A.P('M-1 0Q-.06 .027 0 .86Q.053 .027 1 0Q.054 -.025 0 -.87Q-.05 -.025 -1 0Z',col))
}
export function ring(A,x,y,r,tall,angle,f,col='ffefff',w=1,skip=.8){
 const {g,at,L}=A;
 at(x,y,1,angle,()=>{
  for(let i=0;i<4;i++){
   const p=new Path2D(),u=i*tau/4+f*.14;
   p.ellipse(0,0,Math.max(.1,r),Math.max(.1,tall),0,u,u+skip*(.9+sin(i+f*.146)*.4));L(p,col,w*(i%2?.52:1))
  }
 })
}
export function speed(A,x,y,n,size,f,amt=1,colour='e0d6ff'){
 const {P,alpha}=A,r=seed(Math.floor(f/2)*653+72);
 for(let i=0;i<n;i++){
  let u=r()*tau,x1=cos(u),y1=sin(u),z=size+r()*330,m=z+25+r()*265,w=.07+.59*r()**3;
  alpha((.22+r()*.56)*amt,()=>P('M'+[x+x1*z,y+y1*z]+'L'+[x+x1*m+y1*w,y+y1*m-x1*w]+'L'+[x+x1*m-y1*w,y+y1*m+x1*w]+'Z',colour))
 }
}
export function pulse(A,x,y,s,f,kind=0,density=1){
 if(s<.25)return;
 const {F,E,L,P,glow:G,g,at,alpha,brush:B}=A,d=seed(822+Math.floor(f*.5));
 const p=kind===1?['ff234a','ed1741','ff8686','ffc7bb']:kind===2?['104bec','2865ff','57d2ff','c4fdff']:['7413ff','9027ff','d276ff','f1baff'];
 const sz=s*(1+sin(f*1.32)*.023);
 alpha(.84,()=>G(x,y,sz*4.7,sz*4.7,[p[0]+'eb',p[0]+'49',p[1]+'00']),'screen');
 G(x,y,sz*2.44,sz*2.44,[p[1]+'e9',p[0]+'ab',p[0]+'00']);
 at(x,y,sz/40,0,()=>{
  let u=sin(f*.54);
  E(0,0,41.2,41.2,p[0],'f3c4ff',1.11);
  E(0,0,39,39,F(-31,-25,16,35,p[0],p[2],p[1]));
  G(-3,-2,50,51,['fff6ff','f3d6ff',p[2]+'67',p[0]+'00']);
  for(let j=0;j<4;j++)at(0,0,1,f*.122+j*tau*.25,()=>{
   P('M-4 -34Q28 -42 41 -14L36 -20Q43 -8 32 12Q36 -1 31 -5L32 1Q30 -24 -4 -34Z',j%2?p[0]+'b1':'fff2ffad')
  });
  E(-2,-2,24+u,24+u,'fff5ff');G(-3,-1,36,36,['ffffff','fffaff','f4bfff00']);
  for(let j=0;j<6*density;j++){
    const dir=f*.23+j*2.4,m=29+d()*10,line=[];
    for(let k=0;k<9;k++){
     let ang=dir+k*.065,l=m+k*k*.33+d()*10;
     line.push([l*cos(ang),l*sin(ang)])
    }
    L(path(line),p[1],3.42);L(path(line),'fff5ff',j%2?1.1:1.86)
  }
  ring(A,0,0,47+sin(f*.65)*2,44,.3,f,'ffd5ff',.92,1.22);
  ring(A,0,0,57,52,-.4,f*1.5,p[3],.63,.59);
  for(let j=0;j<18;j++){
   let a=f*.092+j*2.399,r=45+(j*157+f*2)%44,m=.67+sin(j+j*.2)*.48;
   if(j%4)E(cos(a)*r,sin(a)*r,m,m,p[3]);else star(A,cos(a)*r,sin(a)*r,3.2*m,f*.03)
  }
  G(-3,-5,103,1.83,'ffdfffdd',-.12);star(A,-16,-14,11+u*4,-.12);
 })
}
export function trail(A,x,y,w,len,ang,f){
 const {at,F,L,P,glow:G,brush:B,alpha}=A;
 at(x,y,1,ang,()=>{
  G(-len*.39,0,len*.82,w*3,'8925ffcc');
  for(let j=0;j<4;j++){
   let k=w*(1.36-j*.28);
   P('M0 '+(-k)+'Q'+[-len*.2,-k*.77]+' '+[-len,0]+'Q'+[-len*.31,k*.54]+' '+[0,k]+'Z',F(-len,0,0,0,'892bff00',['722affb3','bb56ffbe','f59effeb','ffeffff9'][j]));
  }
  const r=seed(1728+f);
  for(let j=0;j<40;j++){
   let i=-r()*len,b=w*(.4+r())*(j%2?1:-1);
   B(i,b,i-len*.12,b*.98,i-len*r()*.55,b*.78,.27+r()*1.6,j%3?'f7c7ffc7':'bc6affb8')
  }
 })
}
export function shock(A,x,y,r,f,ang=0,flat=.58,col='fff4ff'){
 const {alpha,at,P,glow:G}=A;
 if(r<.5)return;
 at(x,y,1,ang,()=>{
  for(let j=0;j<3;j++){
    const a=(j*2.08+sin(f+j)*.06);
    at(0,0,r/100,a,()=>P('M-86 -51C-38 -131 69 -105 95 -31Q42 -132 -86 -51Z',col+'d3'))
  }
  ring(A,0,0,r*1.043,r*1.043,0,f,col,1.04,1.35);
  ring(A,0,0,r*.9,r*.9,0,f*.44,col+'96',.74,.69)
 },flat);
}
