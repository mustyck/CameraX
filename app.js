const $=id=>document.getElementById(id);
const video=$('video'),cv=$('view'),ctx=cv.getContext('2d');
let facing='user',stream=null,landmarker=null,faces=[],effect='kopek',lastT=-1,loaded=false;
const say=t=>$('msg').textContent=t;

/* ---- yardımcı çizimler ---- */
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function path(fill,draw,stroke,lw){ctx.beginPath();draw();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw;ctx.stroke()}}
const oval=(x,y,rx,ry,fill,rot=0,stroke,lw)=>path(fill,()=>ctx.ellipse(x,y,rx,ry,rot,0,7),stroke,lw);
function heart(x,y,s,c){path(c,()=>{ctx.moveTo(x,y+s*.35);ctx.bezierCurveTo(x-s,y-s*.3,x-s*.4,y-s,x,y-s*.4);ctx.bezierCurveTo(x+s*.4,y-s,x+s,y-s*.3,x,y+s*.35)})}
function star(x,y,r,c){path(c,()=>{for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=i%2?r*.45:r;ctx.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))}ctx.closePath()})}
/* yüze göre döndürülmüş koordinatta çizer: (0,0)=nokta, birim=yüz genişliği */
function at(f,p,draw){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(f.angle);draw(f.w);ctx.restore()}
const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
function polygon(pts,fill,mode='source-over'){ctx.save();ctx.globalCompositeOperation=mode;path(fill,()=>{pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath()});ctx.restore()}
/* ağız açıkken: üstte iki sivri diş, istenirse altta da */
function fangs(f,lower){
  const tooth=(p,h,bw)=>at(f,p,w=>path('#fffdf2',()=>{ctx.moveTo(-w*bw,0);ctx.lineTo(w*bw,0);ctx.quadraticCurveTo(w*bw*.3,w*h*.6,0,w*h);ctx.quadraticCurveTo(-w*bw*.3,w*h*.6,-w*bw,0)},'#8a7f6a',w*.005));
  const h=Math.min(.17,.05+f.open*.55),L=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
  for(const c of [f.mouthA,f.mouthB]){tooth(L(f.upperIn,c,.4),h,.035);if(lower)tooth(L(f.lowerLip,c,.66),-h*.7,.03)}
}
/* bir bölgeyi büyüt */
function magnify(c,r,k){ctx.save();ctx.beginPath();ctx.arc(c.x,c.y,r,0,7);ctx.clip();ctx.drawImage(cv,c.x-r/k,c.y-r/k,2*r/k,2*r/k,c.x-r,c.y-r,2*r,2*r);ctx.restore()}

const EFFECTS={
 yok:{icon:'🚫',name:'Efektsiz',draw(){}},
 vampir:{icon:'🧛',name:'Vampir (ağzını aç)',hint:'Ağzını aç 🧛',draw(f){
   polygon(f.oval,'#cfd6f2','multiply');
   for(const e of [f.eyeA,f.eyeB])at(f,e,w=>{ctx.globalCompositeOperation='multiply';oval(0,0,w*.055,w*.04,'#ff3030')});
   at(f,f.top,w=>path('#141018',()=>{ctx.moveTo(-w*.48,w*.06);ctx.quadraticCurveTo(-w*.42,-w*.3,0,-w*.24);ctx.quadraticCurveTo(w*.42,-w*.3,w*.48,w*.06);ctx.quadraticCurveTo(w*.25,-w*.12,0,w*.14);ctx.quadraticCurveTo(-w*.25,-w*.12,-w*.48,w*.06)}));
   if(f.open<.06)return;
   fangs(f,false);
   at(f,f.mouthB,w=>path('#b3001b',()=>{ctx.moveTo(-w*.07,w*.01);ctx.quadraticCurveTo(-w*.03,w*.09,-w*.055,w*.17);ctx.arc(-w*.055,w*.17,w*.018,0,Math.PI);ctx.quadraticCurveTo(-w*.085,w*.08,-w*.1,w*.02)}));
 }},
 kurt:{icon:'🐺',name:'Kurt adam (ağzını aç)',hint:'Ağzını aç, kurt adama dönüş 🐺',draw(f){
   if(f.open<.06)return;
   polygon(f.oval,'#c99a6b','multiply');
   /* yüz çevresinde tüyler */
   const c=f.nose;
   f.oval.forEach((p,i)=>{const q=f.oval[(i+1)%f.oval.length];for(const k of [0,.5]){const x=p.x+(q.x-p.x)*k,y=p.y+(q.y-p.y)*k,dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,l=f.w*(.13+.06*((i*7+k*4)%3)/2),t=f.w*.055;
     path(k?'#6b4a2f':'#4a3020',()=>{ctx.moveTo(x-uy*t,y+ux*t);ctx.lineTo(x+ux*l,y+uy*l+l*.25);ctx.lineTo(x+uy*t,y-ux*t);ctx.lineTo(x-ux*t*.6,y-uy*t*.6)})}});
   for(const s of [-1,1])at(f,f.top,w=>{path('#4a3020',()=>{ctx.moveTo(s*w*.18,-w*.05);ctx.lineTo(s*w*.56,-w*.55);ctx.lineTo(s*w*.54,w*.14)});path('#a0705a',()=>{ctx.moveTo(s*w*.27,-w*.06);ctx.lineTo(s*w*.5,-w*.4);ctx.lineTo(s*w*.49,w*.03)})});
   for(const e of [f.eyeA,f.eyeB])at(f,e,w=>{oval(0,0,w*.065,w*.04,'#facc15cc');oval(0,0,w*.012,w*.035,'#111')});
   for(const s of [-1,1])at(f,f.eyes,w=>path('#3a2416',()=>{ctx.moveTo(s*w*.06,-w*.08);ctx.quadraticCurveTo(s*w*.25,-w*.24,s*w*.45,-w*.19);ctx.quadraticCurveTo(s*w*.25,-w*.13,s*w*.06,-w*.08)}));
   at(f,f.nose,w=>oval(0,0,w*.11,w*.075,'#1c1210'));
   fangs(f,true);
 }},
 zombi:{icon:'🧟',name:'Zombi',draw(f){
   polygon(f.oval,'#9fcf8a','multiply');
   for(const e of [f.eyeA,f.eyeB])at(f,e,w=>{ctx.globalCompositeOperation='multiply';oval(0,w*.02,w*.14,w*.11,'#8a6f8f');ctx.globalCompositeOperation='source-over';oval(0,0,w*.06,w*.038,'#e8f0c8d0');oval(0,0,w*.012,w*.012,'#222')});
   const scar=(p,dx,dy)=>at(f,p,w=>{path(null,()=>{ctx.moveTo(-w*dx,-w*dy);ctx.lineTo(w*dx,w*dy)},'#5b1a1a',w*.018);for(let i=-2;i<=2;i++){const x=w*dx*i/2.5,y=w*dy*i/2.5,n=Math.hypot(dx,dy),nx=-dy/n*w*.035,ny=dx/n*w*.035;path(null,()=>{ctx.moveTo(x-nx,y-ny);ctx.lineTo(x+nx,y+ny)},'#1f1410',w*.01)}});
   const between=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});
   scar(between(f.top,f.eyeA,.4),.14,.05);scar(between(f.oval[9],f.mouthB,.45),.06,.12);
   if(f.open>.06)at(f,f.mouthA,w=>path('#7f0d0d',()=>{ctx.moveTo(w*.02,w*.01);ctx.quadraticCurveTo(w*.08,w*.1,w*.04,w*.16);ctx.quadraticCurveTo(-w*.01,w*.09,-w*.02,0)}));
 }},
 kopek:{icon:'🐶',name:'Köpek',draw(f){
   for(const s of [-1,1])at(f,f.top,w=>{oval(s*w*.46,w*.02,w*.17,w*.34,'#8b5a2b',-s*.55);oval(s*w*.45,w*.06,w*.09,w*.22,'#c98f63',-s*.55)});
   at(f,f.nose,w=>{oval(0,0,w*.13,w*.095,'#2b1b14');oval(-w*.035,-w*.035,w*.035,w*.02,'#ffffff88')});
   if(f.open>.08)at(f,f.lowerLip,w=>{oval(0,w*.13,w*.11,w*.17,'#f06a86');path(null,()=>{ctx.moveTo(0,w*.02);ctx.lineTo(0,w*.22)},'#c94564',w*.012)});
 }},
 kedi:{icon:'🐱',name:'Kedi',draw(f){
   for(const s of [-1,1]){at(f,f.top,w=>{path('#4b4b55',()=>{ctx.moveTo(s*w*.14,-w*.06);ctx.lineTo(s*w*.48,-w*.5);ctx.lineTo(s*w*.54,w*.12)});path('#f4a6b8',()=>{ctx.moveTo(s*w*.23,-w*.08);ctx.lineTo(s*w*.45,-w*.38);ctx.lineTo(s*w*.48,w*.02)})});
     at(f,f.nose,w=>{for(const d of [-.08,0,.08])path(null,()=>{ctx.moveTo(s*w*.14,w*(.05+d*.4));ctx.lineTo(s*w*.55,w*(.02+d*1.4))},'#fff',w*.012)})}
   at(f,f.nose,w=>path('#f4768f',()=>{ctx.moveTo(-w*.07,-w*.03);ctx.lineTo(w*.07,-w*.03);ctx.lineTo(0,w*.05)}));
 }},
 gozluk:{icon:'😎',name:'Güneş gözlüğü',draw(f){
   at(f,f.eyes,w=>{for(const s of [-1,1]){path('#0b0b10e6',()=>ctx.roundRect(s*w*.22-w*.18,-w*.11,w*.36,w*.25,w*.08),'#f8c14a',w*.022);path(null,()=>{ctx.moveTo(s*w*.22-w*.1,-w*.06);ctx.lineTo(s*w*.22-w*.02,-w*.07)},'#ffffffaa',w*.02)}
     path(null,()=>{ctx.moveTo(-w*.04,-w*.04);ctx.quadraticCurveTo(0,-w*.08,w*.04,-w*.04);for(const s of [-1,1]){ctx.moveTo(s*w*.4,-w*.05);ctx.lineTo(s*w*.52,-w*.08)}},'#f8c14a',w*.022)});
 }},
 tac:{icon:'👑',name:'Taç',draw(f){
   at(f,f.top,w=>{const y=-w*.08;path('#ffd23f',()=>{ctx.moveTo(-w*.36,y);ctx.lineTo(-w*.42,y-w*.38);ctx.lineTo(-w*.18,y-w*.18);ctx.lineTo(0,y-w*.46);ctx.lineTo(w*.18,y-w*.18);ctx.lineTo(w*.42,y-w*.38);ctx.lineTo(w*.36,y);ctx.closePath()},'#b7791f',w*.018);
     [['#e11d48',0],['#2563eb',-.22],['#16a34a',.22]].forEach(([c,x])=>oval(w*x,y-w*.08,w*.04,w*.05,c))});
 }},
 cicek:{icon:'🌸',name:'Çiçek tacı',draw(f){
   at(f,f.top,w=>{const col=['#f472b6','#fde047','#c084fc','#fb7185','#ffffff','#f472b6','#fde047'];col.forEach((c,i)=>{const x=(i-3)*w*.16,y=(i-3)**2*w*.018-w*.04;oval(x-w*.07,y+w*.05,w*.08,w*.035,'#22c55e',-.5);for(let k=0;k<5;k++){const a=k*1.2566;oval(x+Math.cos(a)*w*.055,y+Math.sin(a)*w*.055,w*.05,w*.05,c)}oval(x,y,w*.033,w*.033,'#f59e0b')})});
 }},
 kalp:{icon:'😍',name:'Kalp göz',draw(f,t){
   for(const e of [f.eyeA,f.eyeB])at(f,e,w=>heart(0,w*.04,w*.17*(1+.1*Math.sin(t/150)),'#ef234a'));
   for(let i=0;i<6;i++){const p=(t/1800+i/6)%1;at(f,f.top,w=>{ctx.globalAlpha=1-p;heart(Math.sin(i*2.4)*w*.6,w*.1-p*w*.9,w*.08,'#ff6b8a')})}
 }},
 biyik:{icon:'🥸',name:'Bıyık',draw(f){
   at(f,f.lip,w=>{for(const s of [-1,1])path('#2a1a10',()=>{ctx.moveTo(0,-w*.05);ctx.bezierCurveTo(s*w*.14,-w*.12,s*w*.22,w*.08,s*w*.38,-w*.06);ctx.bezierCurveTo(s*w*.3,w*.14,s*w*.1,w*.08,0,w*.01)})});
   at(f,f.eyes,w=>{for(const s of [-1,1])oval(s*w*.22,0,w*.16,w*.14,null,0,'#2a1a10',w*.025);path(null,()=>{ctx.moveTo(-w*.06,0);ctx.lineTo(w*.06,0)},'#2a1a10',w*.025)});
 }},
 goz:{icon:'👀',name:'Kocaman göz',draw(f){magnify(f.eyeA,f.w*.17,1.7);magnify(f.eyeB,f.w*.17,1.7)}},
 gokkusagi:{icon:'🌈',name:'Gökkuşağı (ağzını aç)',hint:'Ağzını aç 🌈',draw(f,t){
   if(f.open<.08)return;
   at(f,f.lowerLip,w=>{const c=['#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#8b5cf6'],bw=w*.07;ctx.globalAlpha=.9;c.forEach((col,i)=>{const x=(i-2.5)*bw;path(col,()=>{ctx.moveTo(x-bw*.5,-w*.04);ctx.lineTo(x+bw*.5,-w*.04);ctx.lineTo((i-2)*bw*2.2,w*1.6);ctx.lineTo((i-3)*bw*2.2,w*1.6)})});ctx.globalAlpha=1;for(let i=0;i<6;i++){const p=(t/900+i/6)%1;star(Math.sin(i*3)*w*.3*(.4+p),p*w*1.5,w*.05,'#fff')}});
 }},
 yildiz:{icon:'✨',name:'Yıldızlar',draw(f,t){
   for(let i=0;i<8;i++){const a=t/900+i*Math.PI/4;at(f,f.top,w=>star(Math.cos(a)*w*.62,Math.sin(a)*w*.18-w*.12,w*(.06+.02*Math.sin(t/200+i)),'#fde047'))}
 }}
};

/* yüz noktalarını ekran koordinatına çevirir */
export function faceInfo(lm,W,H,mirror){
  const P=i=>({x:(mirror?1-lm[i].x:lm[i].x)*W,y:lm[i].y*H});
  let a=mid(P(33),P(133)),b=mid(P(263),P(362));if(a.x>b.x)[a,b]=[b,a];
  const w=dist(P(234),P(454));
  let m=P(78),n=P(308);if(m.x>n.x)[m,n]=[n,m];
  return{w,oval:OVAL.map(P),mouthA:m,mouthB:n,upperIn:P(13),angle:Math.atan2(b.y-a.y,b.x-a.x),eyeA:a,eyeB:b,eyes:mid(a,b),top:P(10),nose:P(1),lip:mid(P(164),P(0)),lowerLip:P(14),open:dist(P(13),P(14))/w};
}

function frame(t){
  requestAnimationFrame(frame);
  if(video.readyState<2||!video.videoWidth)return;
  const W=video.videoWidth,H=video.videoHeight,mirror=facing==='user';
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  if(landmarker&&video.currentTime!==lastT){lastT=video.currentTime;try{faces=landmarker.detectForVideo(video,performance.now()).faceLandmarks||[]}catch(e){}}
  ctx.save();if(mirror){ctx.translate(W,0);ctx.scale(-1,1)}ctx.drawImage(video,0,0,W,H);ctx.restore();
  for(const lm of faces){const f=faceInfo(lm,W,H,mirror);if(loaded&&EFFECTS[effect].hint)say(f.open>.06?'':EFFECTS[effect].hint);ctx.save();EFFECTS[effect].draw(f,t);ctx.restore()}
}

async function startCamera(){
  stream?.getTracks().forEach(x=>x.stop());
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:facing,width:{ideal:1280},height:{ideal:720}}});
    video.srcObject=stream;await video.play();return true;
  }catch(e){say('Kamera açılamadı. Kamera iznini verip sayfayı yeniden aç.');return false}
}

/* yüz tanıma: önce uygulamanın içindeki dosyalar, yoksa internet */
async function loadTracker(){
  const V='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const sources=[
    ['./vendor/vision_bundle.js','./vendor/wasm','./vendor/face_landmarker.task'],
    [V+'/vision_bundle.mjs',V+'/wasm','https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task']];
  for(const [js,wasm,model] of sources){
    try{
      const m=await import(js),files=await m.FilesetResolver.forVisionTasks(wasm);
      const opt=d=>({baseOptions:{modelAssetPath:model,delegate:d},runningMode:'VIDEO',numFaces:3});
      try{return await m.FaceLandmarker.createFromOptions(files,opt('GPU'))}
      catch(e){return await m.FaceLandmarker.createFromOptions(files,opt('CPU'))}
    }catch(e){}
  }
  return null;
}

async function savePhoto(){
  const name='efekt-'+Date.now()+'.jpg',url=$('img').src,C=window.Capacitor;
  try{
    if(C?.isNativePlatform?.()){
      const F=C.Plugins.Filesystem,data=url.split(',')[1];
      try{await F.requestPermissions()}catch(e){}
      try{await F.writeFile({path:'CameraX/'+name,data,directory:'DOCUMENTS',recursive:true});$('save').textContent='Belgeler/CameraX';}
      catch(e){const w=await F.writeFile({path:name,data,directory:'CACHE'});await C.Plugins.Share.share({url:w.uri})}
    }else{const a=document.createElement('a');a.href=url;a.download=name;a.click();$('save').textContent='Kaydedildi'}
  }catch(e){$('save').textContent='Kaydedilemedi'}
}

for(const [k,e] of Object.entries(EFFECTS)){
  const b=document.createElement('button');b.textContent=e.icon;b.title=e.name;b.setAttribute('aria-label',e.name);b.setAttribute('aria-pressed',k===effect);
  b.onclick=()=>{effect=k;for(const x of $('list').children)x.setAttribute('aria-pressed',x===b);say(e.hint||'');};
  $('list').appendChild(b);
}
$('flip').onclick=()=>{facing=facing==='user'?'environment':'user';faces=[];startCamera()};
$('shot').onclick=()=>{if(!cv.width)return;$('img').src=cv.toDataURL('image/jpeg',.92);$('save').textContent='Kaydet';$('photo').hidden=false};
$('back').onclick=()=>$('photo').hidden=true;
$('save').onclick=savePhoto;
document.addEventListener('visibilitychange',()=>{if(document.hidden)stream?.getTracks().forEach(x=>x.stop());else startCamera()});

requestAnimationFrame(frame);
(async()=>{
  if(!await startCamera())return;
  say('Yüz tanıma yükleniyor…');
  landmarker=await loadTracker();
  loaded=!!landmarker;
  say(landmarker?'':'Yüz tanıma yüklenemedi. İnternetini kontrol edip yeniden aç.');
})();
