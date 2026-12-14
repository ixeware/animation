import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..');
const output=path.resolve(here,'build/plate45');
fs.mkdirSync(output,{recursive:true});
const mime={'.html':'text/html','.js':'application/javascript','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 let f=path.resolve(root,'.'+new URL(req.url,'http://127.0.0.1/').pathname);
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 let type=mime[path.extname(f)];
 if(!f.startsWith(root+path.sep)||!type||!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':type});res.end(fs.readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
 const selected=process.env.CHANNEL||(process.platform==='win32'?'chrome':'bundled');
 const channel=selected==='bundled'?undefined:selected;
 browser=await chromium.launch({channel,args:['--enable-gpu','--ignore-gpu-blocklist','--force-color-profile=srgb',...(!channel?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])]});
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 page.on('pageerror',e=>console.log(e));
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 const base='http://127.0.0.1:'+server.address().port+'/experiments/theo/index.html?ep=';
 const name=process.argv[2]||'plate45';
 const url=base+name+'&'+(process.argv[3]||'');
 await page.goto(url);await page.waitForFunction(()=>window.READY,{},{timeout:90000});
 const images=await page.evaluate(()=>{
    window.renderFrame(.5,15);
    const c=document.querySelector('#c');
    const small=document.createElement('canvas');small.width=532;small.height=298;
    const g=small.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,532,298);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
    // Resolve the native frame with an isotropic Gaussian. Use the same filter for both camera setups.
    const S=1920/529, img=c.getContext('2d').getImageData(0,0,1920,1080).data;
    const dest=g.getImageData(0,0,532,298),mul=1/(2*1.52*1.52);
    for(let i=3;i<532;i++)for(let j=1;j<298;j++){
       const x=(i+.5-3)*S-.5,y=(j+.5-1.05)*S-.5;
       let r=0,v=0,b=0,w=0;
       for(let py=Math.max(0,Math.floor(y)-5);py<=Math.min(1079,y+5);py++)
        for(let px=Math.max(0,Math.floor(x)-5);px<=Math.min(1919,x+5);px++){
          const a=Math.exp(-mul*((px-x)**2+(py-y)**2)),p=4*(py*1920+px);
          r+=a*img[p];v+=a*img[p+1];b+=a*img[p+2];w+=a
        }
       const p=(j*532+i)*4;
       dest.data[p]=r/w;dest.data[p+1]=v/w;dest.data[p+2]=b/w
    }
    g.putImageData(dest,0,0);
    return [c,small].map(m=>m.toDataURL('image/png').split(',')[1])
 });
 const stem=path.join(output,path.basename(process.argv[4]||name));
 for(const [i,tag] of ['','-small'].entries())fs.writeFileSync(stem+tag+'.png',Buffer.from(images[i],'base64'));
 console.log(stem+'.png');
}finally{await browser?.close();server.close()}
