/* WebGL: 1) görüntüyü biçimlendirme (burun, yüz uzatma, kellik) 2) yüz ağına doku giydirme */
const MAXW=8;
const VS=`attribute vec2 p;attribute vec2 s;attribute vec2 t;attribute float a;varying vec2 vs,vt;varying float va;
void main(){vs=s;vt=t;va=a;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`;
const BG=`precision mediump float;varying vec2 vs;uniform sampler2D vid,mask;uniform vec2 size;uniform int n;
uniform vec4 wa[${MAXW}];uniform vec4 wb[${MAXW}];uniform float bald;uniform vec4 head;uniform vec2 axis,skinAt;
float hair(vec2 u){return texture2D(mask,u).r;}
void main(){
 vec2 q=vs*size;
 for(int i=0;i<${MAXW};i++){ if(i>=n)break; vec2 c=wa[i].xy;float r=wa[i].z;vec2 d=q-c;float x=length(d)/r;
  if(x<1.){ if(wa[i].w<.5){float f=1.-x;q=c+d*(1.-wb[i].x*f*f);} else {float f=1.-x*x;q-=wb[i].xy*f*f;} } }
 vec2 u=q/size;vec3 col=texture2D(vid,u).rgb;
 if(bald>.5){
  float h=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)h+=hair(u+vec2(float(i),float(j))*.006);h/=9.;
  vec2 d=q-head.xy;vec2 side=vec2(-axis.y,axis.x);vec2 e=vec2(dot(d,axis)/head.z,dot(d,side)/head.w);float dome=length(e);
  if(e.x<-.1&&abs(e.y)<.72)h=0.; /* kaş ve yüz bölgesine dokunma */
  if(h>.02){
   vec3 bg=col;vec2 dir=normalize(d+vec2(.001));float found=0.;
   for(int k=1;k<=24;k++){vec2 v=(q+dir*float(k)*head.z*.07)/size;if(found<.5&&hair(v)<.05){bg=texture2D(vid,clamp((q+dir*(float(k)+1.5)*head.z*.07)/size,0.,1.)).rgb;found=1.;}}
   vec3 skin=vec3(0.);for(int k=-2;k<=2;k++)skin+=texture2D(vid,(skinAt+side*float(k)*head.w*.09)/size).rgb;skin/=5.;
   float grain=fract(sin(dot(floor(e*140.),vec2(12.9,78.2)))*43758.5);
   float light=1.03-.33*dome*dome+.16*exp(-9.*((e.x-.45)*(e.x-.45)+(e.y+.25)*(e.y+.25)))+(grain-.5)*.05;
   float inside=(1.-smoothstep(.93,1.04,dome))*step(-.25,e.x);
   col=mix(col,mix(bg,skin*light,inside),smoothstep(.02,.45,h));
  }
 }
 gl_FragColor=vec4(col,1.);
}`;
const FACE=`precision mediump float;varying vec2 vs,vt;varying float va;uniform sampler2D vid,tint,paint;
void main(){
 vec3 b=texture2D(vid,vs).rgb;vec4 c=texture2D(tint,vt),p=texture2D(paint,vt);
 float l=dot(b,vec3(.3,.59,.11));
 vec3 r=clamp(c.rgb*(l*1.45+.08),0.,1.);r=mix(r,c.rgb,.08);
 vec3 o=mix(b,r,c.a*va);o=mix(o,p.rgb*(.45+l*.85),p.a*va);
 gl_FragColor=vec4(o,1.);
}`;
export function createGL(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{preserveDrawingBuffer:true,premultipliedAlpha:false});
 if(!gl)return null;
 function prog(fs){const p=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(p,s)}
  ['p','s','t','a'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);return p}
 const bg=prog(BG),face=prog(FACE),buf=gl.createBuffer(),idx=gl.createBuffer();
 const tex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);return t};
 const vid=tex(),mask=tex(),cache=new WeakMap();
 const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t)};
 const upload=(unit,t,src)=>{bind(unit,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src)};
 const texOf=(unit,cv)=>{let t=cache.get(cv);if(!t){t=tex();cache.set(cv,t);upload(unit,t,cv)}else bind(unit,t);return t};
 function draw(data,indices){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
  [[0,2,0],[1,2,8],[2,2,16],[3,1,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o)});
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)}
 const quad=new Float32Array([0,0,0,0,0,0,1, 1,0,1,0,0,0,1, 0,1,0,1,0,0,1, 1,1,1,1,0,0,1]),qi=new Uint16Array([0,1,2,2,1,3]);
 const U=(p,n)=>gl.getUniformLocation(p,n);
 return{canvas,
  /* görüntüyü çiz; warps: {x,y,r,type,k,vx,vy}; kel: {mask,mw,mh,head,axis,skin} */
  background(video,W,H,warps,bald){
   if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
   gl.viewport(0,0,W,H);upload(0,vid,video);
   gl.useProgram(bg);gl.uniform1i(U(bg,'vid'),0);gl.uniform1i(U(bg,'mask'),1);bind(1,mask);
   gl.uniform2f(U(bg,'size'),W,H);gl.uniform1i(U(bg,'n'),Math.min(MAXW,warps.length));
   const a=new Float32Array(MAXW*4),b=new Float32Array(MAXW*4);
   warps.slice(0,MAXW).forEach((w,i)=>{a.set([w.x,w.y,w.r,w.type],i*4);b.set(w.type?[w.vx,w.vy,0,0]:[w.k,0,0,0],i*4)});
   gl.uniform4fv(U(bg,'wa'),a);gl.uniform4fv(U(bg,'wb'),b);
   gl.uniform1f(U(bg,'bald'),bald?1:0);
   if(bald){gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);bind(1,mask);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,bald.mw,bald.mh,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bald.mask);
    gl.uniform4f(U(bg,'head'),...bald.head);gl.uniform2f(U(bg,'axis'),...bald.axis);gl.uniform2f(U(bg,'skinAt'),...bald.skin)}
   draw(quad,qi);
  },
  /* pos: ekrandaki (biçimlenmiş) noktalar, src: ham görüntüdeki noktalar, uv: dokudaki noktalar (0..1) */
  face(pos,src,uv,alpha,indices,W,H,tintCv,paintCv){
   const d=new Float32Array(pos.length*7);
   for(let i=0;i<pos.length;i++)d.set([pos[i].x/W,pos[i].y/H,src[i].x/W,src[i].y/H,uv[i].x,uv[i].y,alpha[i]],i*7);
   gl.useProgram(face);texOf(2,tintCv);texOf(3,paintCv);bind(0,vid);
   gl.uniform1i(U(face,'vid'),0);gl.uniform1i(U(face,'tint'),2);gl.uniform1i(U(face,'paint'),3);
   draw(d,indices);
  }};
}
