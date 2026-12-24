import {createGL} from './gl.js';
import {EFFECTS,OVAL,skinFor,side} from './fx.js';
const $=id=>document.getElementById(id);
const video=$('video'),cv=$('view'),ctx=cv.getContext('2d');
const R=createGL();
let facing='user',stream=null,landmarker=null,segmenter=null,segLoading=null,vision=null,faces=[],effect='vampir',lastT=-1,tris=null,refs=[],mask=null;
let shown='';const say=t=>{if(t!==shown){shown=t;$('msg').textContent=t}};
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const RIM=new Set(OVAL);

function info(P){
 const pt=i=>P[side(P,i)];
 let a=mid(P[33],P[133]),b=mid(P[263],P[362]);if(a.x>b.x)[a,b]=[b,a];
 let m=P[78],n=P[308];if(m.x>n.x)[m,n]=[n,m];
 const w=dist(P[234],P[454]);
 return{pt,w,angle:Math.atan2(b.y-a.y,b.x-a.x),eyeA:a,eyeB:b,eyes:mid(a,b),top:P[10],nose:P[1],lip:mid(P[164],P[0]),lowerLip:P[14],upperIn:P[13],mouthA:m,mouthB:n,open:dist(P[13],P[14])/w};
}
/* dokular için referans yüz: düz bakılan ilk kare */
function reference(i,P,f){
 const front=Math.abs(dist(f.nose,P[234])/(dist(f.nose,P[234])+dist(f.nose,P[454]))-.5)<.07&&f.open<.04;
 if(refs[i]&&(refs[i].front||!front))return refs[i];
 const c=Math.cos(-f.angle),s=Math.sin(-f.angle);
 const q=P.map(p=>({x:(p.x-f.eyes.x)*c-(p.y-f.eyes.y)*s,y:(p.x-f.eyes.x)*s+(p.y-f.eyes.y)*c}));
 const xs=OVAL.map(k=>q[k].x),ys=OVAL.map(k=>q[k].y),x0=Math.min(...xs),y0=Math.min(...ys),size=Math.max(Math.max(...xs)-x0,Math.max(...ys)-y0)*1.08;
 const cx=(x0+Math.max(...xs))/2,cy=(y0+Math.max(...ys))/2;
 return refs[i]={front,id:i+'_'+performance.now(),uv:q.map(p=>({x:(p.x-cx)/size+.5,y:(p.y-cy)/size+.5}))};
}
/* ham noktanın biçimlendirmeden sonraki yeri */
function warped(p,warps){
 const back=q=>{let x=q.x,y=q.y;for(const w of warps){const dx=x-w.x,dy=y-w.y,d=Math.hypot(dx,dy)/w.r;if(d>=1)continue;if(w.type){const f=(1-d*d)**2;x-=w.vx*f;y-=w.vy*f}else{const f=1-w.k*(1-d)**2;x=w.x+dx*f;y=w.y+dy*f}}return{x,y}};
 let q={x:p.x,y:p.y};for(let i=0;i<8;i++){const s=back(q);q={x:q.x+(p.x-s.x)*.8,y:q.y+(p.y-s.y)*.8}}return q;
}
function render(t,source,W,H,mirror){
 const fx=EFFECTS[effect];
 const raw=faces.map(lm=>lm.map(p=>({x:(mirror?1-p.x:p.x)*W,y:p.y*H}))).sort((a,b)=>a[1].x-b[1].x);
 /* görüntü ayna ise önce aynalanmış kopyayı hazırla */
 pre.width!==W&&(pre.width=W);pre.height!==H&&(pre.height=H);
 pctx.save();if(mirror){pctx.translate(W,0);pctx.scale(-1,1)}pctx.drawImage(source,0,0,W,H);pctx.restore();
 const infos=raw.map(info),warps=infos.flatMap((f,i)=>fx.warp?fx.warp(f,t,i):[]);
 let bald=null;
 if(fx.bald&&mask&&infos[0]){const f=infos[0],up={x:Math.sin(f.angle),y:-Math.cos(f.angle)};
  const c={x:f.eyes.x+up.x*f.w*.22,y:f.eyes.y+up.y*f.w*.22},brow=mid(f.pt(10),f.pt(151));
  bald={mask:mirror?flip(mask):mask.data,mw:mask.w,mh:mask.h,head:[c.x,c.y,f.w*.66,f.w*.55],axis:[up.x,up.y],skin:[brow.x,brow.y+f.w*.04]}}
 R.background(pre,W,H,warps,bald);
 const out=raw.map(P=>P.map(p=>warped(p,warps)));
 if(tris)raw.forEach((P,i)=>{const name=Array.isArray(fx.skin)?fx.skin[i%2]:fx.skin;if(!name)return;
  const ref=reference(i,P,infos[i]),tex=skinFor(name,ref);if(tex)R.face(out[i],P,ref.uv,P.map((_,k)=>RIM.has(k)?0:1),tris,W,H,tex.tint,tex.paint)});
 ctx.drawImage(R.canvas,0,0);
 out.forEach((P,i)=>{if(fx.draw){ctx.save();fx.draw(ctx,info(P),t,i%2);ctx.restore()}});
 return infos;
}
const pre=document.createElement('canvas'),pctx=pre.getContext('2d');
function flip(m){const o=new Uint8Array(m.data.length);for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++)o[y*m.w+x]=m.data[y*m.w+m.w-1-x];return o}

function frame(t){
 requestAnimationFrame(frame);
 if(video.readyState<2||!video.videoWidth||!R)return;
 const k=Math.min(1,1280/Math.max(video.videoWidth,video.videoHeight)),W=Math.round(video.videoWidth*k),H=Math.round(video.videoHeight*k);
 if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;refs=[]}
 const fx=EFFECTS[effect];
 if(landmarker&&video.currentTime!==lastT){lastT=video.currentTime;
  try{faces=landmarker.detectForVideo(video,performance.now()).faceLandmarks||[]}catch(e){}
  if(fx.bald&&segmenter){try{segmenter.segmentForVideo(video,performance.now(),r=>{const m=r.categoryMask,a=m.getAsUint8Array(),d=new Uint8Array(a.length);for(let i=0;i<a.length;i++)d[i]=a[i]===1?255:0;mask={data:d,w:m.width,h:m.height}})}catch(e){}}
 }
 const infos=render(t,video,W,H,facing==='user');
 if(landmarker){
  if(fx.bald&&!segmenter)say('Kellik efekti hazırlanıyor…');
  else if(effect==='magara')say(infos.length<2?fx.hint:'');
  else say(fx.hint&&!(infos[0]?.open>.06)?fx.hint:'');
 }
}

async function startCamera(){
 stream?.getTracks().forEach(x=>x.stop());
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}}});
  video.srcObject=stream;await video.play();return true;
 }catch(e){say('Kamera açılamadı. Kamera iznini verip sayfayı yeniden aç.');return false}
}

/* yapay zekâ modelleri: önce uygulamanın içindeki dosyalar, yoksa internet */
const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14',MODELS='https://storage.googleapis.com/mediapipe-models/';
async function create(Task,local,remote,extra){
 for(const [js,wasm,model] of [['./vendor/vision_bundle.js','./vendor/wasm','./vendor/'+local],[CDN+'/vision_bundle.mjs',CDN+'/wasm',MODELS+remote]]){
  try{
   const m=await import(js),files=await m.FilesetResolver.forVisionTasks(wasm);
   const opt=d=>({baseOptions:{modelAssetPath:model,delegate:d},runningMode:'VIDEO',...extra});
   vision=m;
   try{return await m[Task].createFromOptions(files,opt('GPU'))}catch(e){return await m[Task].createFromOptions(files,opt('CPU'))}
  }catch(e){}
 }
 return null;
}
function loadSegmenter(){
 segLoading||=create('ImageSegmenter','selfie_multiclass.tflite','image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite',{outputCategoryMask:true,outputConfidenceMasks:false})
  .then(s=>{segmenter=s;if(!s){segLoading=null;say('Kellik efekti yüklenemedi.')}});
}
/* kütüphanenin yüz ağı kenarlarından üçgenler */
function triangles(edges){const o=[];for(let i=0;i+2<edges.length;i+=3){const v=[...new Set([edges[i],edges[i+1],edges[i+2]].flatMap(e=>[e.start,e.end]))];if(v.length===3)o.push(...v)}return new Uint16Array(o)}

async function savePhoto(){
 const name='camerax-'+Date.now()+'.jpg',url=$('img').src,C=window.Capacitor;
 try{
  if(C?.isNativePlatform?.()){
   const F=C.Plugins.Filesystem,data=url.split(',')[1];
   try{await F.requestPermissions()}catch(e){}
   try{await F.writeFile({path:'CameraX/'+name,data,directory:'DOCUMENTS',recursive:true});$('save').textContent='Belgeler/CameraX'}
   catch(e){const w=await F.writeFile({path:name,data,directory:'CACHE'});await C.Plugins.Share.share({url:w.uri})}
  }else{const a=document.createElement('a');a.href=url;a.download=name;a.click();$('save').textContent='Kaydedildi'}
 }catch(e){$('save').textContent='Kaydedilemedi'}
}

for(const [k,e] of Object.entries(EFFECTS)){
 const b=document.createElement('button');b.textContent=e.icon;b.title=e.name;b.setAttribute('aria-label',e.name);b.setAttribute('aria-pressed',k===effect);
 b.onclick=()=>{effect=k;for(const x of $('list').children)x.setAttribute('aria-pressed',x===b);say(e.hint||'');if(e.bald)loadSegmenter()};
 $('list').appendChild(b);
}
$('flip').onclick=()=>{facing=facing==='user'?'environment':'user';faces=[];refs=[];mask=null;startCamera()};
$('shot').onclick=()=>{if(!cv.width)return;$('img').src=cv.toDataURL('image/jpeg',.92);$('save').textContent='Kaydet';$('photo').hidden=false};
$('back').onclick=()=>$('photo').hidden=true;
$('save').onclick=savePhoto;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stream?.getTracks().forEach(x=>x.stop());else startCamera()});
requestAnimationFrame(frame);
(async()=>{
 if(!R){say('Bu cihaz efektleri desteklemiyor.');return}
 if(!await startCamera())return;
 say('Yüz tanıma yükleniyor…');
 landmarker=await create('FaceLandmarker','face_landmarker.task','face_landmarker/face_landmarker/float16/1/face_landmarker.task',{numFaces:2});
 if(landmarker)tris=triangles(vision.FaceLandmarker.FACE_LANDMARKS_TESSELATION);
 say(landmarker?EFFECTS[effect].hint||'':'Yüz tanıma yüklenemedi. İnternetini kontrol edip yeniden aç.');
})();
