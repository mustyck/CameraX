/* Efektler: ten dokuları, saç/kıl katmanları ve aksesuarlar */
export const OVAL=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const EYE_L=[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246],EYE_R=[362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398];
const LIPS=[61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185],MOUTH=[78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191];
const BROW_L=[70,63,105,66,107,55,65,52,53,46],BROW_R=[300,293,334,296,336,285,295,282,283,276];
const TAU=Math.PI*2;
/* ayna görüntüde sağ-sol noktaları yer değiştirir: efektlerde küçük numara hep ekranın solu */
const PAIRS=[[50,280],[172,397],[234,454],[54,284],[81,311],[178,402],[105,334],[61,291],[159,386],[145,374],[127,356],[117,346],[205,425]];
const SWAP=new Map(PAIRS.flatMap(([a,b])=>[[a,b],[b,a]]));
export const side=(P,i)=>P[33].x>P[263].x?SWAP.get(i)??i:i;
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});

/* ---------- ten dokusu (referans yüz üzerinde, bir kez çizilir) ---------- */
function painter(uv){
 const S=512,P=i=>{const q=uv[side(uv,i)];return{x:q.x*S,y:q.y*S}},R=dist(P(234),P(454)),tint=canvas(S),paint=canvas(S),t=tint.getContext('2d'),p=paint.getContext('2d'),rnd=seeded(7);
 const trace=(g,ids)=>{g.beginPath();ids.forEach((i,k)=>{const q=P(i);k?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)});g.closePath()};
 const api={t,p,P,R,rnd,
  skin(color,alpha=1){t.globalAlpha=alpha;t.fillStyle=color;t.fillRect(0,0,S,S);t.globalAlpha=1},
  blob(g,c,rx,ry,color,alpha=1){g.save();g.translate(c.x,c.y);g.scale(rx*R,ry*R);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,color);gr.addColorStop(.55,color+'b0');gr.addColorStop(1,color+'00');g.globalAlpha=alpha;g.fillStyle=gr;g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore()},
  area(g,ids,color,alpha=1,blur=0){g.save();g.globalAlpha=alpha;g.filter=`blur(${blur*R}px)`;g.fillStyle=color;trace(g,ids);g.fill();g.restore()},
  line(g,pts,color,width,alpha=1,blur=0){g.save();g.globalAlpha=alpha;g.filter=`blur(${blur*R}px)`;g.strokeStyle=color;g.lineWidth=width*R;g.lineCap=g.lineJoin='round';g.beginPath();pts.forEach((q,k)=>k?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y));g.stroke();g.restore()},
  speckle(g,color,count,size,alpha){g.fillStyle=color;for(let i=0;i<count;i++){g.globalAlpha=alpha*rnd();g.beginPath();g.arc(rnd()*S,rnd()*S,size*R*(.3+rnd()),0,TAU);g.fill()}g.globalAlpha=1},
  veins(color,from,angle,len,width,alpha){let q=P(from);const go=(q,a,l,w,depth)=>{const pts=[q];for(let i=0;i<6;i++){a+=(rnd()-.5)*.9;q={x:q.x+Math.cos(a)*l*R/6,y:q.y+Math.sin(a)*l*R/6};pts.push(q);if(depth&&rnd()<.35)go(q,a+(rnd()<.5?-1:1),l*.5,w*.6,depth-1)}api.line(p,pts,color,w,alpha,.002)};go(q,angle,len,width,2)},
  scar(a,b){const n=10,pts=[];for(let i=0;i<=n;i++){const q=mix(a,b,i/n);pts.push({x:q.x+(rnd()-.5)*R*.02,y:q.y+(rnd()-.5)*R*.02})}
   api.line(p,pts,'#8d2f2f',.045,.7,.008);api.line(p,pts,'#3a0a0d',.016,1);const d=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2;
   for(let i=1;i<n;i+=2){const c=pts[i],v={x:Math.cos(d)*R*.035,y:Math.sin(d)*R*.035};api.line(p,[{x:c.x-v.x,y:c.y-v.y},{x:c.x+v.x,y:c.y+v.y}],'#1c120d',.008,.9)}},
  brows(color,w){for(const b of [BROW_L,BROW_R]){const top=b.slice(0,5).map(P);api.line(p,top,color,w,.75,.012);for(let i=0;i<120;i++){const k=rnd()*3.999,q=mix(top[k|0],top[(k|0)+1],k%1),y=q.y+(rnd()-.3)*R*w;api.line(p,[{x:q.x,y},{x:q.x+(rnd()-.5)*R*.05,y:y-rnd()*R*.05}],color,.005,.8)}}},
  /* gözler ve ağız içi boyanmaz */
  done(){for(const g of [t,p]){g.save();g.globalCompositeOperation='destination-out';g.filter=`blur(${R*.008}px)`;for(const ids of [EYE_L,EYE_R,MOUTH]){trace(g,ids);g.fill()}g.restore()}return{tint,paint}}};
 return api;
}
const SKINS={
 vampir(k){k.skin('#c9cfe4');for(const i of [159,386])k.blob(k.p,k.P(i),.17,.13,'#4a1a3a',.55);
  for(const i of [50,280])k.blob(k.p,mix(k.P(i),k.P(172),i===50?.25:0),.13,.2,'#3d3656',.38);
  k.veins('#4b4f86',127,.5,.3,.008,.6);k.veins('#4b4f86',356,2.6,.3,.008,.6);k.veins('#5b3a70',145,1.7,.17,.005,.7);k.veins('#5b3a70',374,1.45,.17,.005,.7);
  k.area(k.p,LIPS,'#5c0512',.9,.006);k.brows('#150c10',.035);
  const c=k.P(17);k.line(k.p,[k.P(91),{x:k.P(91).x,y:c.y+k.R*.08},{x:k.P(91).x+k.R*.01,y:c.y+k.R*.19}],'#7a000c',.024,.92,.003)},
 zombi(k){k.skin('#93a878');k.speckle(k.t,'#4d5b33',260,.035,.8);k.speckle(k.p,'#3a2a20',500,.006,.8);
  for(const i of [159,386])k.blob(k.p,k.P(i),.2,.17,'#20101a',.85);for(const i of [50,280,151])k.blob(k.p,k.P(i),.16,.2,'#4c5436',.55);
  k.blob(k.p,k.P(280),.09,.07,'#5a0d0d',.9);k.blob(k.p,k.P(280),.04,.035,'#1e0303',1);
  k.area(k.p,LIPS,'#3b2b36',.8,.008);k.veins('#2f3a2a',10,1.9,.35,.01,.75);k.veins('#2f3a2a',172,-.6,.3,.008,.7);k.veins('#3b2b4a',454,3.3,.3,.008,.7);
  k.scar(k.P(67),k.P(336));k.scar(k.P(50),k.P(176));k.line(k.p,[k.P(308),mix(k.P(308),k.P(152),.45),mix(k.P(308),k.P(152),.75)],'#560606',.028,.85,.004)},
 kurt(k){k.skin('#a9754a');for(const i of [159,386])k.blob(k.p,k.P(i),.17,.12,'#1d0f07',.7);
  const c=k.P(4);for(let i=0;i<5200;i++){const id=OVAL[(k.rnd()*36)|0],q=mix(c,k.P(id),.28+Math.pow(k.rnd(),.5)*.78),a=Math.atan2(q.y-c.y,q.x-c.x)+(k.rnd()-.5)*.6,l=k.R*(.018+k.rnd()*.035);
   k.line(k.p,[q,{x:q.x+Math.cos(a)*l,y:q.y+Math.sin(a)*l}],['#2a170c','#4d2f19','#7a532f','#a8835a'][(k.rnd()*4)|0],.0045,.8)}
  k.blob(k.p,k.P(4),.12,.09,'#120a08',1);k.line(k.p,[k.P(1),k.P(0)],'#120a08',.012,.9);k.area(k.p,LIPS,'#2b130f',.85,.008);k.brows('#1a0e07',.07)},
 kopek(k){k.blob(k.t,k.P(159),.24,.22,'#8a5a2c',1);k.blob(k.t,k.P(152),.3,.2,'#c9a57e',.7);k.blob(k.p,k.P(4),.13,.1,'#1a100c',1);k.blob(k.p,{x:k.P(4).x-k.R*.035,y:k.P(4).y-k.R*.035},.035,.02,'#ffffff',.6);
  k.line(k.p,[k.P(1),k.P(0)],'#1a100c',.012,.8);for(const i of [39,269,92,322,206,426])k.blob(k.p,k.P(i),.012,.012,'#2a1a12',1)},
 kedi(k){k.skin('#d9b48a',.45);for(const [i,a] of [[10,1.57],[67,1.2],[297,1.95]])for(let n=0;n<2;n++){const q=k.P(i);k.line(k.p,[{x:q.x+n*k.R*.05,y:q.y},{x:q.x+Math.cos(a)*k.R*.17+n*k.R*.05,y:q.y+Math.sin(a)*k.R*.17}],'#4a2c18',.022,.7,.008)}
  k.blob(k.p,k.P(4),.07,.055,'#d4627c',1);k.line(k.p,[k.P(1),k.P(0)],'#3a1c14',.01,.8);
  for(const [a,dir] of [[50,-1],[280,1]]){const q=mix(k.P(a),k.P(4),.35);for(const d of [-.06,0,.06])k.line(k.p,[{x:q.x,y:q.y+d*k.R*.5},{x:q.x+dir*k.R*.3,y:q.y+d*k.R},{x:q.x+dir*k.R*.55,y:q.y+d*k.R*2}],'#fdfaf2',.005,.95)}},
 magara(k){cave(k,false)},
 magarakadin(k){cave(k,true)}
};
function cave(k,w){k.skin(w?'#bb8660':'#a97350',.85);k.speckle(k.p,'#3a2414',w?350:700,.009,.8);
 for(const i of (w?[50,377]:[151,280,148,50]))k.blob(k.p,k.P(i),.13,.09,'#4a2f1a',.55);
 if(w){for(const [a,b] of [[117,205],[346,425]])for(let n=0;n<2;n++){const s=n*k.R*.055;k.line(k.p,[{x:k.P(a).x,y:k.P(a).y+s},{x:k.P(b).x,y:k.P(b).y+s}],n?'#e8dcc0':'#a3301c',.028,.85,.004)}k.brows('#24140a',.035)}
 else{k.brows('#1c0f07',.085);k.line(k.p,[k.P(55),k.P(8),k.P(285)],'#1c0f07',.03,.8,.008);k.blob(k.t,k.P(152),.42,.3,'#4a3226',.8)}
}
const texCache=new Map();
export function skinFor(name,ref){
 if(!SKINS[name])return null;const key=name+ref.id;
 if(!texCache.has(key)){const k=painter(ref.uv);SKINS[name](k);texCache.set(key,k.done())}
 return texCache.get(key);
}

/* ---------- saç, sakal, kulak: tel tel bir kez çizilen katmanlar (birim: yüz genişliği) ---------- */
const sprites={};
const U=300;
function sprite(name,draw){if(!sprites[name]){const c=canvas(U*3,U*3),g=c.getContext('2d');g.translate(U*1.5,U*1.5);g.scale(U,U);g.lineCap='round';draw(g,seeded(name.length*977+13));sprites[name]=c}return sprites[name]}
function put(g,f,at,c,scale=1,flip=false){const s=f.w*scale/U;g.save();g.translate(at.x,at.y);g.rotate(f.angle);g.scale(flip?-s:s,s);g.shadowColor='#0007';g.shadowBlur=14;g.shadowOffsetY=6;g.drawImage(c,-U*1.5,-U*1.5);g.restore()}
function strand(g,x,y,dx,dy,bend,color,width){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+dx*.5-dy*bend,y+dy*.5+dx*bend,x+dx,y+dy);g.stroke()}
const HAIR=['#140b05','#2a180c','#3f2615','#5a3a22','#76522f'];
const pick=(r,a)=>a[(r()*a.length)|0];
/* başın çevresinden dökülen saç; alın açık kalır */
function hairSprite(name,long){return sprite(name,(g,r)=>{
 for(let i=0;i<(long?2600:1700);i++){const a=Math.PI*(.93+r()*1.14),x=Math.cos(a)*(.46+r()*.12),y=Math.sin(a)*(.36+r()*.14)+.02,out=x<0?-1:1,l=(long?.5:.3)+r()*(long?.55:.35);
  strand(g,x*.92,y,out*(.04+r()*.16)+(r()-.5)*.14,l*(.35+.65*Math.abs(x)*1.6),out*(r()-.3)*.5,pick(r,HAIR),.004+r()*.007)}
 for(let i=0;i<700;i++){const x=(r()-.5)*.92,y=-.4+x*x*.7-r()*.1,out=x<0?-1:1;strand(g,x,y,out*(.08+r()*.18),(r()-.5)*.2+.06,out*-.35,pick(r,HAIR),.004+r()*.006)}
})}
const beard=()=>sprite('beard',(g,r)=>{for(let i=0;i<2600;i++){const a=r()*Math.PI,rad=Math.sqrt(r()),x=Math.cos(a)*.47*(.55+.45*rad),y=Math.sin(a)*.34*rad-.2+Math.pow(Math.abs(x),2)*-.35;
 strand(g,x,y,(r()-.5)*.09+x*.12,.05+r()*.15,(r()-.5)*.8,pick(r,HAIR),.0035+r()*.005)}
 for(let i=0;i<260;i++){const x=(r()-.5)*.4,y=-.3+Math.abs(x)*.16;strand(g,x,y,x*.45,.03+r()*.05,0,pick(r,HAIR),.006)}});
const ear=(name,pts,outer,inner,fur)=>sprite(name,(g,r)=>{
 const path=(k)=>{g.beginPath();g.moveTo(pts[0][0]*k,pts[0][1]*k);g.quadraticCurveTo(pts[1][0]*k,pts[1][1]*k,pts[2][0]*k,pts[2][1]*k);g.quadraticCurveTo(pts[3][0]*k,pts[3][1]*k,pts[0][0]*k,pts[0][1]*k)};
 const fill=(k,c)=>{const gr=g.createLinearGradient(-.3,-.3,.3,.3);gr.addColorStop(0,c[0]);gr.addColorStop(1,c[1]);g.fillStyle=gr;path(k);g.fill()};
 fill(1,outer);fill(.66,inner);
 g.save();path(1.06);g.clip();for(let i=0;i<fur;i++){const x=(r()-.5)*.9,y=(r()-.5)*.9;strand(g,x,y,x*.14+(r()-.5)*.04,y*.14+.03,0,pick(r,[...outer,'#00000066','#ffffff33']),.004)}g.restore();
});
const bone=()=>sprite('bone',g=>{const gr=g.createLinearGradient(0,-.05,0,.05);gr.addColorStop(0,'#fffaf0');gr.addColorStop(1,'#b8a887');g.fillStyle=gr;g.fillRect(-.19,-.03,.38,.06);for(const x of [-.2,.2])for(const y of [-.038,.038]){g.beginPath();g.arc(x,y,.048,0,TAU);g.fill()}});

/* ---------- aksesuar yardımcıları ---------- */
function at(g,f,p,draw){g.save();g.translate(p.x,p.y);g.rotate(f.angle);draw(f.w);g.restore()}
function shade(g,x0,y0,x1,y1,stops){const gr=g.createLinearGradient(x0,y0,x1,y1);stops.forEach((c,i)=>gr.addColorStop(i/(stops.length-1),c));return gr}
function shape(g,fill,draw){g.beginPath();draw();g.fillStyle=fill;g.fill()}
const shadow=(g,w,o=.04)=>{g.shadowColor='#0008';g.shadowBlur=w*.05;g.shadowOffsetY=w*o};
function heart(g,x,y,s){const gr=g.createRadialGradient(x-s*.25,y-s*.45,s*.05,x,y-s*.2,s);gr.addColorStop(0,'#ffb3c1');gr.addColorStop(.35,'#ff2d55');gr.addColorStop(1,'#8f0020');shape(g,gr,()=>{g.moveTo(x,y+s*.4);g.bezierCurveTo(x-s,y-s*.25,x-s*.45,y-s,x,y-s*.4);g.bezierCurveTo(x+s*.45,y-s,x+s,y-s*.25,x,y+s*.4)})}
function star(g,x,y,r){g.save();g.shadowColor='#ffd54a';g.shadowBlur=r*1.5;shape(g,'#fff6b0',()=>{for(let i=0;i<8;i++){const a=i*Math.PI/4,d=i%2?r*.28:r;g.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))}g.closePath()});g.restore()}
function eyesGlow(g,f,color){for(const e of [f.eyeA,f.eyeB])at(g,f,e,w=>{const gr=g.createRadialGradient(0,0,0,0,0,w*.05);gr.addColorStop(0,color);gr.addColorStop(.6,color+'aa');gr.addColorStop(1,color+'00');g.globalCompositeOperation='source-over';g.fillStyle=gr;g.beginPath();g.arc(0,0,w*.05,0,TAU);g.fill();shape(g,'#0a0504',()=>g.ellipse(0,0,w*.008,w*.026,0,0,TAU));shape(g,'#fff',()=>g.arc(-w*.016,-w*.014,w*.006,0,TAU))})}
/* diş: ağız aralığına göre uzar; dişin kökü karanlık, ucu parlak */
function fangs(g,f,lower){
 if(f.open<.05)return;const h=Math.min(.14,.03+f.open*.5);
 const tooth=(p,len,bw)=>at(g,f,p,w=>{const s=Math.sign(len);g.shadowColor='#3008';g.shadowBlur=w*.015;shape(g,shade(g,-w*bw,0,w*bw,w*len,['#b9a67c','#fffdf4','#e9dfc4']),()=>{g.moveTo(-w*bw,-s*w*.008);g.quadraticCurveTo(-w*bw*.8,w*len*.55,w*bw*.1,w*len);g.quadraticCurveTo(w*bw*.9,w*len*.45,w*bw,-s*w*.008)})});
 for(const k of [.3,.7])tooth(mix(f.pt(k<.5?81:311),f.upperIn,.05),h,.03);
 if(lower)for(const k of [.3,.7])tooth(f.pt(k<.5?178:402),-h*.65,.026);
}

/* ---------- biçim bozmalar ---------- */
const dir=(f,x,y,k)=>{const c=Math.cos(f.angle),s=Math.sin(f.angle);return{vx:(x*c-y*s)*f.w*k,vy:(x*s+y*c)*f.w*k}};
const push=(f,p,r,x,y)=>({type:1,x:p.x,y:p.y,r:f.w*r,...dir(f,x,y,1)});
const swell=(f,p,r,k)=>({type:0,x:p.x,y:p.y,r:f.w*r,k});

/* warp: biçim; draw: görüntünün üstüne çizim; skin: ten dokusu adı */
export const EFFECTS={
 yok:{icon:'🚫',name:'Efektsiz'},
 vampir:{icon:'🧛',name:'Vampir',skin:'vampir',hint:'Ağzını aç 🧛',warp:f=>[push(f,f.pt(50),.22,.03,.02),push(f,f.pt(280),.22,-.03,.02)],
  draw(g,f){eyesGlow(g,f,'#e00018');
   const hair=sprite('dracula',(s,r)=>{const top=x=>-.07+x*x*.75+(Math.abs(x)<.13?(.13-Math.abs(x))*1.1:0);
    for(let i=0;i<2400;i++){const x=(r()-.5)*1.04,y=top(x)-Math.pow(r(),2)*.02;strand(s,x,y,x*.14+(x<0?-.05:.05),-.1-r()*.19+x*x*.3,x<0?.25:-.25,pick(r,['#07050a','#110d16','#1d1826','#2c2638']),.006+r()*.006)}});
   put(g,f,f.top,hair);fangs(g,f,false)}},
 kurt:{icon:'🐺',name:'Kurt adam',skin:'kurt',hint:'Ağzını aç 🐺',warp:f=>[push(f,f.nose,.3,0,.06),swell(f,f.pt(152),.4,.12)],
  draw(g,f){
   const e=ear('wolfear',[[-.14,.15],[-.2,-.2],[.1,-.3],[.2,0]],['#4a2f1c','#1f120a'],['#b98a78','#6e463a'],900);
   const fur=sprite('wolffur',(s,r)=>{for(let i=0;i<2600;i++){const a=r()*TAU,x=Math.cos(a)*(.47+r()*.07),y=Math.sin(a)*(.56+r()*.07)+.12;if(y<-.3&&Math.abs(x)<.3&&r()<.6)continue;strand(s,x,y,x*(.15+r()*.3),(y-.12)*(.1+r()*.2)+.08,(r()-.5)*.5,pick(r,['#1a0f08','#38220f','#5c3c20','#8a653f']),.004+r()*.007)}});
   put(g,f,f.eyes,fur);for(const s of [1,-1])put(g,f,mix(f.pt(s>0?54:284),f.top,.15),e,1.35,s<0);eyesGlow(g,f,'#ffc400');fangs(g,f,true)}},
 zombi:{icon:'🧟',name:'Zombi',skin:'zombi',warp:f=>[push(f,f.pt(50),.24,.045,0),push(f,f.pt(280),.24,-.045,0),push(f,f.mouthA,.18,0,.035)],
  draw(g,f){for(const e of [f.eyeA,f.eyeB])at(g,f,e,w=>{shape(g,'#d9e3b577',()=>g.ellipse(0,0,w*.055,w*.03,0,0,TAU));shape(g,'#1c1a12',()=>g.arc(0,0,w*.008,0,TAU))})}},
 magara:{icon:'🦴',name:'Mağara adamı ve kadını',hint:'İki kişi yan yana durun: solda mağara adamı, sağda mağara kadını',skin:['magara','magarakadin'],
  warp:(f,t,i)=>i?[swell(f,f.pt(61),.2,.08)]:[push(f,f.pt(105),.24,0,.05),push(f,f.pt(334),.24,0,.05),swell(f,f.nose,.22,.3),push(f,f.pt(172),.32,-.07,0),push(f,f.pt(397),.32,.07,0)],
  draw(g,f,t,i){
   if(i){put(g,f,f.top,hairSprite('womanhair',true),1.05);put(g,f,mix(f.top,f.pt(54),.75),bone(),.95);
    at(g,f,f.pt(152),w=>{shadow(g,w);for(let k=-4;k<=4;k++){const x=k*w*.11,y=w*(.3-k*k*.009);shape(g,shade(g,x,y,x,y+w*.14,['#fff8e8','#a8926c']),()=>{g.moveTo(x-w*.03,y);g.quadraticCurveTo(x,y-w*.03,x+w*.03,y);g.lineTo(x+w*.006,y+w*.14)})}})}
   else{put(g,f,f.top,hairSprite('manhair',false),1.12);put(g,f,f.pt(152),beard(),1.05);put(g,f,mix(f.top,f.eyes,-.55),bone(),1.1)}}},
 kel:{icon:'👨‍🦲',name:'Kellik',bald:true},
 burun:{icon:'🤥',name:'Uzun burun',warp:f=>[swell(f,f.nose,.2,.18)],
  draw(g,f){
   const tip=f.pt(4),bridge=f.pt(6),w=f.w;
   /* burnun yönü ve rengi yüzün kendisinden */
   const down={x:-Math.sin(f.angle),y:Math.cos(f.angle)},right={x:Math.cos(f.angle),y:Math.sin(f.angle)};
   const yaw=((tip.x-f.eyes.x)*right.x+(tip.y-f.eyes.y)*right.y)/w;
   const d=g.getImageData(Math.max(0,tip.x-4)|0,Math.max(0,tip.y-w*.08)|0,8,8).data;let c=[0,0,0];for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)c[k]+=d[i+k]/64;
   const col=(m,a=1)=>`rgba(${c.map(v=>Math.min(255,v*m)|0)},${a})`;
   const end={x:tip.x+down.x*w*.27+right.x*w*(yaw*2.6+.07),y:tip.y+down.y*w*.27+right.y*w*(yaw*2.6+.07)};
   const P=(p,x,y=0)=>({x:p.x+right.x*w*x+down.x*w*y,y:p.y+right.y*w*x+down.y*w*y});
   const root=mix(bridge,tip,.45),L=P(root,-.07),Rr=P(root,.07),EL=P(end,-.075),ER=P(end,.075),B=P(end,0,.1);
   g.shadowColor='#0007';g.shadowBlur=w*.06;g.shadowOffsetY=w*.05;
   shape(g,shade(g,P(tip,-.1).x,P(tip,-.1).y,P(tip,.1).x,P(tip,.1).y,[col(.72),col(1.04),col(1.12),col(.8)]),()=>{g.moveTo(L.x,L.y);g.quadraticCurveTo(P(tip,-.06).x,P(tip,-.06).y,EL.x,EL.y);g.quadraticCurveTo(B.x,B.y,ER.x,ER.y);g.quadraticCurveTo(P(tip,.06).x,P(tip,.06).y,Rr.x,Rr.y)});
   g.shadowColor='#0000';
   const hi=g.createRadialGradient(P(end,-.02,-.01).x,P(end,-.02,-.01).y,0,end.x,end.y,w*.08);hi.addColorStop(0,col(1.25,.9));hi.addColorStop(1,col(1,0));shape(g,hi,()=>g.arc(end.x,end.y,w*.08,0,TAU));
   for(const x of [-.035,.035]){const n=P(end,x,.038);shape(g,col(.3,.75),()=>g.ellipse(n.x,n.y,w*.017,w*.009,f.angle,0,TAU))}
  }},
 uzun:{icon:'🗿',name:'Uzun yüz',warp:f=>[push(f,f.pt(152),.72,0,.3),push(f,f.lip,.4,0,.07),push(f,f.top,.48,0,-.17),push(f,f.pt(234),.4,.045,0),push(f,f.pt(454),.4,-.045,0)]},
 goz:{icon:'👀',name:'Kocaman göz',warp:f=>[swell(f,f.eyeA,.22,.55),swell(f,f.eyeB,.22,.55)]},
 kopek:{icon:'🐶',name:'Köpek',skin:'kopek',warp:f=>[swell(f,f.nose,.22,.22),swell(f,f.eyeA,.18,.2),swell(f,f.eyeB,.18,.2)],
  draw(g,f){const e=ear('dogear',[[-.02,-.2],[-.36,-.1],[-.14,.34],[.24,.08]],['#8b5a2b','#4a2c12'],['#b98256','#6d431f'],1300);
   for(const s of [1,-1])put(g,f,mix(f.pt(s>0?54:284),f.top,.1),e,1.15,s<0);
   if(f.open>.08)at(g,f,f.lowerLip,w=>{shadow(g,w,.02);shape(g,shade(g,0,0,0,w*.3,['#a93b58','#f47a93','#ff9db0']),()=>{g.moveTo(-w*.1,0);g.bezierCurveTo(-w*.14,w*.36,w*.14,w*.36,w*.1,0)});g.shadowColor='#0000';g.strokeStyle='#a5304c';g.lineWidth=w*.009;g.beginPath();g.moveTo(0,w*.03);g.lineTo(0,w*.2);g.stroke()})}},
 kedi:{icon:'🐱',name:'Kedi',skin:'kedi',warp:f=>[swell(f,f.eyeA,.19,.3),swell(f,f.eyeB,.19,.3)],
  draw(g,f){const e=ear('catear',[[-.17,.12],[-.14,-.16],[.0,-.28],[.2,.06]],['#a9774a','#5b3b22'],['#f5b5c0','#b96d7c'],1100);
   for(const s of [1,-1])put(g,f,mix(f.pt(s>0?54:284),f.top,.2),e,1.15,s<0)}},
 gozluk:{icon:'😎',name:'Güneş gözlüğü',draw(g,f){at(g,f,f.eyes,w=>{shadow(g,w);for(const s of [-1,1]){const x=s*w*.22;g.beginPath();g.roundRect(x-w*.18,-w*.11,w*.36,w*.25,[w*.06,w*.06,w*.12,w*.12]);g.fillStyle=shade(g,x,-w*.11,x,w*.14,['#05070cf2','#1a2440d9','#4b3a6ab0']);g.fill();g.strokeStyle=shade(g,x-w*.18,-w*.1,x+w*.18,w*.14,['#fff0b8','#a77b25','#f7d577','#8a6118']);g.lineWidth=w*.018;g.stroke();
     shape(g,'#ffffff30',()=>{g.moveTo(x-w*.11,-w*.09);g.lineTo(x-w*.02,-w*.09);g.lineTo(x-w*.12,w*.11);g.lineTo(x-w*.16,w*.07)})}
   g.strokeStyle='#c99a3a';g.lineWidth=w*.018;g.beginPath();g.moveTo(-w*.045,-w*.05);g.quadraticCurveTo(0,-w*.09,w*.045,-w*.05);for(const s of [-1,1]){g.moveTo(s*w*.4,-w*.06);g.lineTo(s*w*.53,-w*.04)}g.stroke()})}},
 tac:{icon:'👑',name:'Taç',draw(g,f){at(g,f,f.top,w=>{const y=-w*.02;shadow(g,w);const gold=shade(g,-w*.42,0,w*.42,0,['#7a5310','#fff2a8','#d9a321','#fff6c0','#9a6b12']);
   shape(g,gold,()=>{g.moveTo(-w*.38,y);g.lineTo(-w*.44,y-w*.38);g.lineTo(-w*.2,y-w*.2);g.lineTo(0,y-w*.48);g.lineTo(w*.2,y-w*.2);g.lineTo(w*.44,y-w*.38);g.lineTo(w*.38,y);g.quadraticCurveTo(0,y+w*.09,-w*.38,y)});g.shadowColor='#0000';
   for(const [c,x,yy] of [['#d0103a',0,-.07],['#1d4ed8',-.22,-.08],['#0f8a4a',.22,-.08]]){const gr=g.createRadialGradient(w*x-w*.015,y+w*yy-w*.02,0,w*x,y+w*yy,w*.06);gr.addColorStop(0,'#fff');gr.addColorStop(.3,c);gr.addColorStop(1,'#14000a');shape(g,gr,()=>g.ellipse(w*x,y+w*yy,w*.045,w*.055,0,0,TAU))}
   for(const [x,yy] of [[-.44,-.38],[0,-.48],[.44,-.38]])shape(g,gold,()=>g.arc(w*x,y+w*yy,w*.033,0,TAU))})}},
 cicek:{icon:'🌸',name:'Çiçek tacı',draw(g,f){at(g,f,f.top,w=>{const col=['#e8518f','#f4c430','#a86bd8','#f25c78','#fff4ee','#e8518f','#f4c430'];col.forEach((c,i)=>{const x=(i-3)*w*.165,y=(i-3)**2*w*.019;shadow(g,w,.02);
    for(const [dx,a] of [[-.09,-.6],[.09,.6]])shape(g,shade(g,x,y,x+dx*w,y+w*.07,['#3f9b46','#155724']),()=>g.ellipse(x+dx*w,y+w*.04,w*.085,w*.035,a,0,TAU));
    for(let k=0;k<6;k++){const a=k*TAU/6+i,px=x+Math.cos(a)*w*.055,py=y+Math.sin(a)*w*.055,gr=g.createRadialGradient(x,y,0,px,py,w*.07);gr.addColorStop(0,'#5a1030');gr.addColorStop(.45,c);gr.addColorStop(1,'#ffffffdd');shape(g,gr,()=>g.ellipse(px,py,w*.062,w*.042,a,0,TAU))}
    shape(g,'#d98a0b',()=>g.arc(x,y,w*.03,0,TAU))})})}},
 kalp:{icon:'😍',name:'Kalp göz',draw(g,f,t){for(const e of [f.eyeA,f.eyeB])at(g,f,e,w=>{shadow(g,w,.02);heart(g,0,w*.04,w*.17*(1+.1*Math.sin(t/150)))});
   for(let i=0;i<6;i++){const p=(t/1800+i/6)%1;at(g,f,f.top,w=>{g.globalAlpha=1-p;heart(g,Math.sin(i*2.4)*w*.6,w*.1-p*w*.9,w*.08)})}}},
 biyik:{icon:'🥸',name:'Bıyık',draw(g,f){
   put(g,f,f.lip,sprite('tache',(s,r)=>{for(let i=0;i<1100;i++){const k=r()*2-1,a=Math.abs(k),x=k*.36,y=-.015+Math.sin(a*2.6)*.035-Math.max(0,a-.65)*.2+(r()-.5)*.075*(1-a*.75);strand(s,x,y,(k<0?-1:1)*(.025+r()*.05),.012+r()*.03-a*.03,(r()-.5)*.6,pick(r,HAIR),.004+r()*.004)}}));
   at(g,f,f.eyes,w=>{shadow(g,w,.02);g.strokeStyle=shade(g,-w*.4,-w*.1,w*.4,w*.1,['#5a3418','#1d0f06','#6b421f']);g.lineWidth=w*.028;for(const s of [-1,1]){g.beginPath();g.ellipse(s*w*.22,0,w*.16,w*.14,0,0,TAU);g.fillStyle='#bfe3ff22';g.fill();g.stroke()}g.beginPath();g.moveTo(-w*.06,-w*.02);g.quadraticCurveTo(0,-w*.06,w*.06,-w*.02);g.stroke()})}},
 gokkusagi:{icon:'🌈',name:'Gökkuşağı',hint:'Ağzını aç 🌈',draw(g,f,t){if(f.open<.08)return;at(g,f,f.lowerLip,w=>{const c=['#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#8b5cf6'],bw=w*.07;g.globalAlpha=.85;g.filter=`blur(${w*.008}px)`;c.forEach((col,i)=>{const x=(i-2.5)*bw;shape(g,shade(g,0,0,0,w*1.6,[col,col,col+'00']),()=>{g.moveTo(x-bw*.55,-w*.04);g.lineTo(x+bw*.55,-w*.04);g.lineTo((i-2)*bw*2.2,w*1.6);g.lineTo((i-3)*bw*2.2,w*1.6)})});g.filter='none';g.globalAlpha=1;for(let i=0;i<6;i++){const p=(t/900+i/6)%1;star(g,Math.sin(i*3)*w*.3*(.4+p),p*w*1.5,w*.05)}})}},
 yildiz:{icon:'✨',name:'Yıldızlar',draw(g,f,t){for(let i=0;i<8;i++){const a=t/900+i*Math.PI/4;at(g,f,f.top,w=>star(g,Math.cos(a)*w*.62,Math.sin(a)*w*.18-w*.12,w*(.07+.02*Math.sin(t/200+i))))}}}
};
