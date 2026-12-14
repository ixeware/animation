// A single illustration. This adapter uses the project's stage, camera and offscreen WebGL canvas.
import {makeShot} from './stage.js';
export async function build(S,timing,q){
 const shot=makeShot(S,q);
 globalThis.study=shot;
 const overlay=g=>{shot.view(+(q.get('x')||0),+(q.get('y')||0),q.get('layer')||'all');shot.print(g,!q.get('flat'))};
 return {duration:1,cues:[],shots:[{n:1,name:'plate',line:'still',t0:0,t1:1}],frame:()=>({blank:true,overlay})}
}
