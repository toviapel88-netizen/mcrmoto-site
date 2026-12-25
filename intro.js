// The opening screen: a dark wall, the crest and the letters put themselves together out of small blocks.
// The words and crest are ordinary page content; this only draws them being built, then hands over.
(()=>{
const box=document.querySelector('.opening'),root=document.documentElement;
const glow=[.90,.60,.24];
const meta=document.querySelector('meta[name=theme-color]'),paper=meta.content;
const bar=()=>{const past=scrollY>innerHeight-40;meta.content=past?paper:'#080605';box.classList.toggle('past',scrollY>innerHeight+80)};
addEventListener('scroll',bar,{passive:true});bar();
// "Get the app" lands on the page below this one, where the sign-up box is.
const jump=()=>{if(location.hash==='#launch')scrollTo(0,box.offsetHeight)};
addEventListener('hashchange',jump);addEventListener('load',jump);
document.addEventListener('click',e=>{if(e.target.closest('a[href="#launch"]')&&location.hash==='#launch'){e.preventDefault();jump()}});

const canvas=box.querySelector('canvas'),gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
if(!gl)return;
let seen=false;try{seen=sessionStorage.getItem('built')==='1'&&!location.search.includes('replay')}catch{}
const play=root.classList.contains('m')&&!seen&&!location.hash&&scrollY<50;
if(play)box.classList.add('building');

const VS=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;
layout(location=2) in vec4 at;layout(location=3) in vec4 from;layout(location=4) in vec4 spin;layout(location=5) in vec3 time;layout(location=6) in vec3 tint;
uniform vec2 S;uniform float T;uniform float wall;
out vec3 N;out vec2 uv,q;out vec2 sz;out vec3 C;out float land,age;out vec3 P;
mat3 rot(vec3 a,float g){float c=cos(g),s=sin(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
void main(){
 float t=clamp((T-time.x)/time.y,0.,1.),k=1.-t;
 float e=t<.35?2.6*t*t:1.-pow(k,3.)*2.482;           // lifts off gently, settles gently
 e=clamp(e,0.,1.);float r=1.-e;
 land=smoothstep(.90,1.,t);age=T-time.x-time.y;
 mat3 R=rot(normalize(spin.xyz),spin.w*r+(1.-wall)*sin(T*.7+time.z*40.)*.35*r);
 float grow=wall>.5?1.:smoothstep(0.,1.1,T-time.z*.7);
 float deep=(wall>.5?22.:min(at.z,at.w)*.9)*(1.-land);
 vec3 l=R*(vec3(p.xy*at.zw,(p.z-.5)*deep)*grow);N=R*n;
 vec3 d=from.xyz*r;float w=from.w*r;d.xy=mat2(cos(w),sin(w),-sin(w),cos(w))*d.xy;
 d+=vec3(sin(T*.6+time.z*50.),cos(T*.5+time.z*70.),0.)*14.*r*(1.-wall);
 vec3 g=vec3(at.xy,wall>.5?-3.:0.)+d;g.xy+=l.xy;g.z+=l.z;
 P=g;uv=(at.xy+p.xy*at.zw)/S;q=p.xy+.5;sz=at.zw;C=tint;
 float D=1500.,c=max(.05,(D-g.z)/D);
 gl_Position=vec4((g.x/S.x*2.-1.),(1.-g.y/S.y*2.),-g.z/4000.*c,c);
}`;
const FS=`#version 300 es
precision highp float;
in vec3 N;in vec2 uv,q,sz;in vec3 C;in float land,age;in vec3 P;out vec4 o;
uniform sampler2D art,stone;uniform vec2 S,mid;uniform vec3 glow,lamp;uniform float T,wall,show,shine;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
void main(){
 vec3 n=normalize(N);float face=step(.9,abs(q.x-.5)<.5&&abs(q.y-.5)<.5?1.:0.);
 vec3 L=normalize(vec3(lamp.xy-P.xy,lamp.z-P.z));L.z=max(L.z,.15);L=normalize(L);
 float dif=max(dot(n,L),0.),sp=pow(max(dot(n,normalize(L+vec3(0,0,1))),0.),18.);
 vec2 ed=min(q,1.-q)*sz;float edge=min(ed.x,ed.y);
 if(wall>.5){
  float dist=length((P.xy-mid)/vec2(S.x*.5,S.y*.62)),near=exp(-dist*dist*1.6),wake=smoothstep(0.,1.5,T);
  if(wall>1.5){o=vec4(vec3(.012,.010,.009)+glow*vec3(.55,.42,.30)*near*.55*wake+(h(gl_FragCoord.xy)-.5)/200.,1);return;}  // the light behind the wall
  vec3 s=texture(stone,uv).rgb;
  vec3 c=s*(.55+.6*dif+near*.55)+glow*near*.012+glow*sp*.13*(1.-land);
  float rim=1.-smoothstep(.3,1.6,edge);c+=rim*step(q.y,.5)*(vec3(.018)+glow*.07*near)-rim*step(.5,q.y)*.01;
  if(abs(n.z)<.5)c=vec3(.035,.030,.026)*(.4+dif)+glow*near*.05;
  o=vec4(max(c,0.)+(h(gl_FragCoord.xy)-.5)/255.*1.5,1);return;
 }
 vec4 a=texture(art,uv);vec3 metal=C*(.42+.85*dif)+vec3(1.,.82,.5)*sp*.55*(.25+C.r);
 float front=step(.5,abs(n.z));
 float set=smoothstep(0.,.55,age);
 vec3 pic=mix(C,a.a>.001?a.rgb/a.a:C,a.a);
 vec3 f=mix(metal*.65+pic*.45,pic,land);
 float seam=1.-smoothstep(.4,1.5,edge);f*=1.-seam*.55*(1.-set);
 float band=shine-(uv.x*S.x+uv.y*S.y*.5)/S.x;f+=f*exp(-band*band*70.)*.38;
 float al=mix(1.,a.a,land)*show;if(al<.012)discard;
 o=vec4(f*al,al);
}`;
const make=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
let prog;
try{prog=gl.createProgram();gl.attachShader(prog,make(gl.VERTEX_SHADER,VS));gl.attachShader(prog,make(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog))}
catch(e){console.warn('intro:',e.message);box.classList.remove('building');return}
gl.useProgram(prog);// Black marble with gold veins, painted once. Each slab carries its own part, so the veins join up as the wall closes.
const RS=`#version 300 es
precision highp float;out vec4 o;uniform vec2 S;uniform float px;uniform vec4 calm;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float v(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*v(p);p=mat2(.8,.6,-.6,.8)*p*2.03+7.1;a*=.5;}return s;}
float vein(vec2 p,float w){float d=abs(fb(p)-.5);return 1.-smoothstep(0.,w,d);}
void main(){
 vec2 p=vec2(gl_FragCoord.x,S.y*px-gl_FragCoord.y)/px/620.;if(S.x<700.)p.y+=S.y/620.*.66;p=mat2(.86,.5,-.5,.86)*p*vec2(1.,.62)+vec2(3.7,1.9);
 vec2 k=vec2(fb(p*1.3+2.),fb(p*1.3+9.4));vec2 w=p+(k-.5)*1.5;
 float cloud=fb(w*2.2+4.),part=smoothstep(.44,.66,fb(p*1.15+21.));
 vec3 c=mix(vec3(.012,.011,.011),vec3(.050,.047,.046),smoothstep(.35,.8,cloud));
 float main_=vein(w*1.05,.010)*part,soft=vein(w*1.05,.055)*part,thin=vein(w*2.6+5.,.010)*smoothstep(.46,.7,fb(p*1.9+40.)),grey=vein(w*1.8+13.,.022);
 vec3 gold=mix(vec3(.55,.34,.12),vec3(.95,.70,.33),fb(w*9.));
 // Quiet behind the words and crest, rich toward the edges.
 vec2 m=(gl_FragCoord.xy/px-calm.xy)/calm.zw;float far=mix(.07,1.,smoothstep(.75,1.55,length(m)));
 c+=vec3(.045,.043,.042)*grey*.55*(.4+.6*far)+gold*far*(soft*.045+thin*.26+main_*.66*(.45+.9*fb(w*5.)));
 o=vec4(c,1);
}`;
const U=n=>gl.getUniformLocation(prog,n);
const u=Object.fromEntries(['S','T','wall','mid','glow','lamp','show','shine','art','stone'].map(n=>[n,U(n)]));

// One cube, reused for every block.
const cube=[];for(const [ax,s] of [[2,1],[0,1],[0,-1],[1,1],[1,-1]]){const n=[0,0,0];n[ax]=s;const a=(ax+1)%3,b=(ax+2)%3;
  for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const v=[0,0,0];v[ax]=s/2;v[a]=i/2;v[b]=j/2;cube.push(...v,...n)}}
const cb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cube),gl.STATIC_DRAW);
const FL=18;
const group=()=>{const vao=gl.createVertexArray(),buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,cb);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);let o=0;[4,4,4,3,3].forEach((n,i)=>{gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,n,gl.FLOAT,false,FL*4,o*4);gl.vertexAttribDivisor(2+i,1);o+=n});
  return {vao,buf,n:0}};
const slabs=group(),bricks=group(),back=group(),tex=gl.createTexture(),stone=gl.createTexture(),fbo=gl.createFramebuffer();
const paint=gl.createProgram();
const smooth=()=>[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(([k,v])=>gl.texParameteri(gl.TEXTURE_2D,k,v));
try{gl.attachShader(paint,make(gl.VERTEX_SHADER,`#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`));gl.attachShader(paint,make(gl.FRAGMENT_SHADER,RS));gl.linkProgram(paint)}
catch(e){console.warn('intro:',e.message);box.classList.remove('building');box.classList.add('plain');return}
const marble=(w,h,px)=>{
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,stone);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);smooth();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,stone,0);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.useProgram(paint);gl.uniform2f(gl.getUniformLocation(paint,'S'),W,H);gl.uniform1f(gl.getUniformLocation(paint,'px'),px);
  gl.uniform4f(gl.getUniformLocation(paint,'calm'),W/2,H*(W<700?.46:.47),Math.max(crest.offsetWidth*.72,W*.17),H*(W<700?.37:.46));
  gl.bindVertexArray(back.vao);gl.drawArrays(gl.TRIANGLES,0,3);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.useProgram(prog);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.uniform1i(u.art,0);gl.uniform1i(u.stone,1)};
const fill=(g,d)=>{g.n=d.length/FL;gl.bindBuffer(gl.ARRAY_BUFFER,g.buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW)};

const END=5.2,crest=box.querySelector('.crest'),R=Math.random;
let W,H,mid,lamp,T=play?0:END,art=1,over=!play;
const build=()=>{
  const b=box.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);W=b.width;H=b.height;
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);gl.viewport(0,0,canvas.width,canvas.height);
  const cr=crest.getBoundingClientRect();mid=[cr.left-b.left+cr.width/2,cr.top-b.top+cr.height*.47];
  lamp=[mid[0]-W*.12,mid[1]-H*.5,620];
  // The wall: big dark blocks laid like masonry, bottom row first.
  const rows=Math.max(5,Math.round(H/150)),h=H/rows,wide=h*1.62,s=[];
  for(let y=0;y<rows;y++)for(let x=-1;x*wide<W+wide;x++){
    const cx=(x+(y%2?.5:0)+.5)*wide,cy=(y+.5)*h,side=cx<W/2?-1:1;
    s.push(cx,cy,wide-1.2,h-1.2, side*(W*.55+R()*W*.3),(R()-.2)*H*.7,-500-R()*700,side*.3, R()-.5,1,R()-.5,side*(.9+R()*.7), (rows-1-y)*.10+R()*.25,1.45,R(), 0,0,0)}
  fill(slabs,s);fill(back,[W/2,H/2,W*2.6,H*2.6,0,0,-900,0,0,0,1,0,-9,-0+1,0,0,0,0]);
  marble(canvas.width,canvas.height,dpr);
  if(over){art=0;return}
  // A picture of the real words and crest, exactly where the page has them.
  const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const g=c.getContext('2d',{willReadFrequently:true});g.scale(dpr,dpr);
  g.drawImage(crest,cr.left-b.left,cr.top-b.top,cr.width,cr.height);
  const zones=[[cr,0]];
  box.querySelectorAll('[data-build]').forEach((el,i)=>{
    const st=getComputedStyle(el),node=el.firstChild,er=el.getBoundingClientRect();g.font=`${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    const gr=g.createLinearGradient(0,er.top-b.top,0,er.bottom-b.top);[[0,'#fbe6b0'],[.42,'#d9a94a'],[.7,'#a8741f'],[1,'#e2b863']].forEach(v=>gr.addColorStop(...v));g.fillStyle=gr;
    const up=g.measureText('M').fontBoundingBoxAscent,ra=document.createRange();
    for(let k=0;k<node.length;k++){ra.setStart(node,k);ra.setEnd(node,k+1);const q=ra.getBoundingClientRect();g.fillText(node.data[k],q.left-b.left,q.top-b.top+up)}
    zones.push([er,i+1])});
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  smooth();
  const px=g.getImageData(0,0,c.width,c.height).data,out=[];
  for(const [z,kind] of zones){
    const big=z.height>60,size=kind===0?z.width/50:big?z.height/17:z.height/7;
    const nx=Math.ceil(z.width/size),ny=Math.ceil(z.height/size),X=z.left-b.left,Y=z.top-b.top;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x0=X+i*size,y0=Y+j*size;let rr=0,gg=0,bb=0,aa=0,m=0;
      for(let v=.1;v<1;v+=.2)for(let w=.1;w<1;w+=.2){const o=((Math.min(c.height-1,(y0+v*size)*dpr|0))*c.width+Math.min(c.width-1,(x0+w*size)*dpr|0))*4,al=px[o+3]/255;rr+=px[o]*al;gg+=px[o+1]*al;bb+=px[o+2]*al;aa+=al;m++}
      if(aa<.4)continue;
      const cx=x0+size/2,cy=y0+size/2,f=1/(m*255);
      let when;
      if(kind===0){const dx=(cx-mid[0])/(z.width/2),dy=(cy-mid[1])/(z.height/2);when=.45+Math.hypot(dx,dy)*1.3+R()*.45}   // shield first, then the wings grow out of it
      else if(big)when=1.7+(i/nx)*.75+(1-j/ny)*.35+R()*.3;                                                              // M, C, R from the ground up
      else when=2.5+(kind===1?0:.15)+Math.abs(i/nx-.5)*.5+R()*.25;
      const an=R()*6.283,far=.32+R()*.62,front=R()<.4;
      out.push(cx,cy,size+.3,size+.3, mid[0]-cx+Math.cos(an)*W*far,H*.5-cy+Math.sin(an)*H*far*.95,front?120+R()*520:-250-R()*1300,(R()<.5?-1:1)*(.25+R()*.6),
        R()-.5,R()-.5,R()-.5+.01,2.5+R()*4, when,1.25+R()*.4,R(), rr*f+.012,gg*f+.01,bb*f+.008);
    }}
  fill(bricks,out);
};
const draw=()=>{
  gl.clearColor(.012,.01,.009,1);gl.clearDepth(1);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(u.S,W,H);gl.uniform1f(u.T,T);gl.uniform2f(u.mid,...mid);gl.uniform3f(u.glow,...glow);gl.uniform3f(u.lamp,...lamp);
  gl.uniform1f(u.shine,-.3+Math.max(0,T-3.75)*1.5);gl.uniform1f(u.show,art);
  gl.disable(gl.BLEND);gl.uniform1f(u.wall,2);gl.bindVertexArray(back.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,30,1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.wall,1);gl.bindVertexArray(slabs.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,30,slabs.n);
  if(!art||!bricks.n)return;
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(u.wall,0);gl.bindVertexArray(bricks.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,30,bricks.n);
};
const finish=()=>{over=true;T=END;art=0;box.classList.remove('building');box.classList.add('built');try{sessionStorage.setItem('built','1')}catch{}draw()};
let last=0;
const tick=now=>{
  if(over)return;
  const dt=Math.min(.05,(now-(last||now))/1000);last=now;T+=dt;
  if(T>3.6)box.classList.add('ready');           // line and button come in
  if(T>END-.75)box.classList.add('built');       // the real words and crest fade in on top of the blocks
  if(T>=END||scrollY>H*.8){finish();return}
  draw();requestAnimationFrame(tick);
};
box.addEventListener('focusin',()=>{if(!over)finish()});
let wait;addEventListener('resize',()=>{clearTimeout(wait);wait=setTimeout(()=>{const b=box.getBoundingClientRect();if(b.width===W&&Math.abs(b.height-H)<2)return;if(!over){finish()}build();draw()},120)});
canvas.addEventListener('webglcontextlost',()=>{over=true;box.classList.remove('building');box.classList.add('built','plain')});
const ready=Promise.all([crest.decode(),document.fonts.load('700 100px Cinzel')]);
Promise.race([ready.then(()=>true,()=>false),new Promise(r=>setTimeout(()=>r(false),4000))]).then(ok=>{
  if(!ok)over=true;
  build();
  if(over){box.classList.remove('building');T=END;draw();return}
  if(location.search.includes('replay'))window.__intro={set(t){T=t;box.classList.toggle('ready',t>3.6);box.classList.toggle('built',t>END-.75);draw()},stop(){over=true},count:()=>[slabs.n,bricks.n]};
  draw();requestAnimationFrame(tick);
});
})();
