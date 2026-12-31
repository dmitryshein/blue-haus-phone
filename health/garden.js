// A garden: one plant for each part of the business. Each plant grows with that part's score.
// makeGarden() returns { draw(canvas, plants, options), growth, SPECIES }. plants: [{ species, score }], left to right.
function makeGarden(onLost) {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  surface.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (onLost) onLost(); });
  const HEAD = '#version 300 es\nprecision highp float; precision highp int;';
  const VS = HEAD + `
  layout(location=0) in vec2 uv; layout(location=1) in vec4 i0; layout(location=2) in vec4 i1; layout(location=3) in vec4 i2; layout(location=4) in vec4 i3;
  layout(location=5) in vec4 i4; layout(location=6) in vec4 i5; layout(location=7) in vec4 i6; layout(location=8) in vec4 i7; layout(location=9) in vec4 i8; layout(location=10) in vec3 ix;
  uniform mat4 view, sun; uniform float time, first; uniform bool dark; uniform highp sampler2D pose;
  out vec3 P, N; out vec2 q; out vec4 S; flat out vec4 info, c0, c1, c2, more; flat out float who;
  float h1(float x){ return fract(sin(x*127.1)*43758.5453); }
  vec3 turn(vec4 r, vec3 p){ return p+2.*cross(r.xyz,cross(r.xyz,p)+r.w*p); }
  vec3 bez(vec3 a, vec3 b, vec3 c, vec3 d, float t){ float s=1.-t; return s*s*s*a+3.*s*s*t*b+3.*s*t*t*c+t*t*t*d; }
  vec3 F, T, W, Nod, Off, Rb;
  vec3 rotv(vec3 w, vec3 p){ float a=length(w); if (a<1e-5) return p; vec3 k=w/a; return p*cos(a)+cross(k,p)*sin(a)+k*dot(k,p)*(1.-cos(a)); }
  vec3 move(vec3 p){
    if (i3.w<.5) return i0.w>5.5 ? p : i3.xyz+rotv(vec3(0,0,sin(time*1.1+i3.x*2.4)*.05),p-i3.xyz);
    vec3 d;
    if (i0.w>2.5 && i0.w<3.5) { float s=clamp((p.y-F.y)/max(T.y-F.y,.01),0.,1.); vec3 top=rotv(W*.6667,T-F); d=rotv(W*(s-s*s/3.),p-F); d=top+rotv(Nod*smoothstep(.55,1.,s),d-top); }   // the stem
    else if (ix.z>.9985) d=rotv(W*.6667,T-F)+rotv(Nod,rotv(W,p-T));                                                                                                                      // the flower, held by the top of the stem
    else { float s=ix.z; d=rotv(W*(s-s*s/3.),i3.xyz-F)+rotv(W*(2.*s-s*s),p-i3.xyz); }                                                                                                       // leaves, held partway up
    return F+Off+rotv(Rb,d);
  }
  vec3 shape(vec2 w){
    float u=w.x, v=w.y, kind=i0.w, seed=i2.z, open=i2.w, prof=i5.w;
    float a=i1.x+ix.x*.5, b=i1.y+ix.x*.85, L=i1.z, W=i1.w; if (abs(b)<1e-3) b=1e-3;
    if (kind>5.5) return vec3(i3.x+u*i1.z,0.,i3.z+(v*2.-1.)*i1.w);
    if (kind>2.5 && kind<3.5) {
      vec3 ax=turn(i4,vec3(0,1,0)), p0=i3.xyz, p3=i1.xyz; float h=length(p0-p3);
      vec3 p1=p0-ax*h*.34, p2=p3+vec3(0,h*.42,0)+vec3(i2.x,0,i2.y);
      vec3 c=bez(p0,p1,p2,p3,v), d=normalize(bez(p0,p1,p2,p3,v+.01)-c), s=normalize(cross(d,vec3(0,0,1))), t2=cross(s,d); float an=u*3.14159265;
      return c+(s*cos(an)+t2*sin(an))*W*(mix(.82,1.15,v)+.7*exp(-v*24.));
    }
    if (kind<3.5) a+=sin(time*.9+seed*2.7)*.010*open;
    vec3 rad=vec3(cos(i0.x),0,sin(i0.x)), tan_=vec3(-rad.z,0,rad.x);
    if (kind>3.5) {
      float ph=a+b*v; vec2 m=vec2((cos(a)-cos(ph))/b,(sin(ph)-sin(a))/b)*L; float r;
      if (kind<4.5) r=W*mix(.36,1.,smoothstep(.66,.74,v))*(1.-.92*smoothstep(.93,1.,v));
      else r=W*(prof<.5 ? pow(max(0.,1.-v*v),.5) : (.35+sin(min(1.,v*1.25+.12)*3.1416)*.9)*(1.-.9*smoothstep(.94,1.,v)));
      float an=u*3.14159265; vec2 n=vec2(-cos(ph),sin(ph)), c=vec2(i0.y,i0.z)+m+n*cos(an)*r;
      return i3.xyz+turn(i4,rad*c.x+vec3(0,c.y,0)+tan_*sin(an)*r);
    }
    float au=abs(u), s, fall=0.;
    if (kind<.5) {
      if (prof<.5) { s=pow(v,.60)*(1.-.16*pow(v,6.)); fall=.44; }                                        // broad
      else if (prof<1.5) { s=pow(max(0.,sin(pow(v,.74)*3.1416)),.72); }                                  // pointed
      else if (prof<2.5) { s=pow(v,.42)*(1.-.10*v); fall=.10; }                                          // strap
      else if (prof<3.5) { s=pow(v,.78); fall=.52; }                                                     // fan
      else { s=pow(max(0.,sin(pow(v*.97+.03,.60)*3.1416)),.62); }                                        // egg
    } else if (kind<1.5) s=pow(v+.02,.32)*pow(max(0.,1.-pow(v,2.4)),.62);
    else if (prof<.5) s=pow(max(0.,sin(pow(v,.72)*3.1416)),.9);
    else if (prof<1.5) s=pow(v+.004,.30)*pow(max(0.,1.-v),.8)*1.15;                                       // blade
    else s=pow(max(0.,sin(pow(v,.52)*3.1416)),.75)*(1.+.035*sin(v*46.));                                  // wide, toothed
    float t=v*(1.-fall*pow(au,2.7)*v*v);
    if (kind<.5 && (prof<.5||prof>2.5&&prof<3.5)) {
      float e=pow(v,7.); t-=e*(.050*exp(-pow((u-(h1(seed)-.5)*.6)/.15,2.))*(.2+h1(seed+3.))+.016*sin(u*6.+seed*5.)+.005*sin(u*17.+seed*9.)); s*=1.+.03*sin(v*11.+seed*7.+sign(u)*2.);
    }
    if (kind<.5 && prof>1.5 && prof<2.5) t-=pow(v,9.)*.05*(.5-.5*cos(u*9.4));
    float ph=a+b*t; vec2 m=vec2((cos(a)-cos(ph))/b,(sin(ph)-sin(a))/b)*L, n=vec2(-cos(ph),sin(ph));
    float across=u*W*s, r=i0.y+m.x, k=mix(1./(max(r,0.)+.07*max(L,.02)), i2.x, smoothstep(0.,1.,open));
    float an=2.3*tanh(across*k/2.3), lat=abs(k)<1e-3?across:sin(an)/k, dep=abs(k)<1e-3?0.:(1.-cos(an))/k;
    if (kind<.5) {
      float f=i2.y, vv=v*v;
      dep+=f*vv*(au*au*(sin(u*5.2+seed*6.3+v*2.6)*.62+sin(u*10.5-seed*4.+v*5.)*.3)+pow(v,5.)*(sin(u*5.5+seed*3.)*.30+sin(u*12.+seed*8.)*.08));
      dep+=f*.10*v*sin(v*7.+seed*5.+u*3.)*(1.-au*.4); dep-=.018*L*exp(-pow(u/.10,2.))*v*(1.-v);
    } else if (kind>1.5) dep+=.20*L*W/max(L,.01)*au*s*(1.-.35*v)+.03*W*s*sin(v*26.+au*9.);
    vec2 c=vec2(i0.y,i0.z)+m+n*dep;
    return i3.xyz+turn(i4,rad*c.x+vec3(0,c.y,0)+tan_*lat);
  }
  void main(){
    int id=int(i3.w+.5); F=texelFetch(pose,ivec2(0,id),0).xyz; T=texelFetch(pose,ivec2(1,id),0).xyz; W=texelFetch(pose,ivec2(2,id),0).xyz; Nod=texelFetch(pose,ivec2(3,id),0).xyz; Off=texelFetch(pose,ivec2(4,id),0).xyz; Rb=texelFetch(pose,ivec2(5,id),0).xyz;
    vec2 w=vec2(uv.x*2.-1., uv.y); float e=.02; who=first+float(gl_InstanceID);
    vec3 p=move(shape(w)); vec2 wu=vec2(w.x>0.?w.x-e:w.x+e,w.y), wv=vec2(w.x,w.y>.5?w.y-e:w.y+e);
    vec3 du=(move(shape(wu))-p)*(w.x>0.?-1.:1.), dv=(move(shape(wv))-p)*(w.y>.5?-1.:1.);
    N=i0.w>5.5?vec3(0,1,0):normalize(cross(du,dv)*1e4+1e-9); P=p; q=w; info=vec4(i0.w,i2.z,i2.w,i5.w); c0=i5; c1=i6; c2=i7; more=i8;
    S=sun*vec4(p,1.); gl_Position=dark?S:view*vec4(p,1.);
  }`;
  const FS = HEAD + `
  precision highp sampler2DShadow;
  in vec3 P, N; in vec2 q; in vec4 S; flat in vec4 info, c0, c1, c2, more; flat in float who;
  uniform sampler2DShadow shade; uniform vec3 eye, toSun; uniform bool dark, ask; uniform float night, spread;
  out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
  float line(float x, float w){ float f=abs(fract(x)-.5)*2., a=fwidth(x)*2.; return 1.-smoothstep(w,w+a+.12,1.-f); }
  float sunlit(float r0, float bias){ vec3 s=S.xyz*.5+.5; float lit=0., a0=h(gl_FragCoord.xy)*6.283; for (int i=0;i<16;i++){ float fi=float(i)+.5, r=sqrt(fi/16.)*r0, a=a0+fi*2.39996; lit+=texture(shade,vec3(s.xy+vec2(cos(a),sin(a))*r,s.z-bias)); } return lit/16.; }
  void main(){
    float kind=info.x, seed=info.y, open=info.z, prof=info.w, u=q.x, v=q.y;
    if (dark) { if (kind>5.5) discard; o=vec4(1); return; }
    if (ask) { if (kind>5.5) discard; float z=floor(clamp((P.z+2.)/4.,0.,1.)*65535.); o=vec4(floor(who/256.),mod(who,256.),floor(z/256.),mod(z,256.))/255.; return; }
    if (kind>5.5) { // ground
      vec2 g=vec2(u,v*2.-1.); float m=smoothstep(.98,.50,pow(pow(abs(g.x),5.)+pow(abs(g.y),2.6),.36)+(ns(P.xz*4.)-.5)*.22)*.94, l=sunlit(.012,.003);
      vec3 c=mix(lin(c0.rgb),lin(c1.rgb),ns(P.xz*5.)*.6+ns(P.xz*23.)*.4); c*=mix(.42,1.05,l); 
      o=vec4(pow(c,vec3(1./2.2))*m,m); return;
    }
    vec3 n=normalize(N), V=normalize(eye-P); bool back=dot(n,V)<0.; vec3 c, A=lin(c0.rgb), B=lin(c1.rgb), T=lin(c2.rgb); float trans=more.z, gloss=more.w;
    if (kind<.5) {
      if (c1.a<0.) { // the peony fades from coral to gold as it opens
        vec3 coral=lin(vec3(.925,.345,.275)), rose=lin(vec3(.95,.47,.38)), peach=lin(vec3(.985,.62,.42)), cream=lin(vec3(1.,.77,.54)); float f=more.y*.82;
        c=mix(coral,rose,smoothstep(.2,1.,v)*.7); c=mix(c,mix(peach,cream,smoothstep(.35,1.,v)*.7),f); c=mix(c,lin(vec3(1.,.80,.45)),smoothstep(.34,.0,v)*(.25+.5*f)); c=mix(c,coral,smoothstep(.62,.12,v)*.55*f);
        c=mix(c,c*vec3(1.08,.95,.72)+vec3(.05,.022,0.)*smoothstep(.3,1.,v),max(0.,open-1.)*.6);
      } else { c=mix(A,B,smoothstep(.12,1.,v)); c=mix(c,T,smoothstep(c2.a,c2.a*.45,v)*step(.001,c2.a)); }
      float fan=u*(1.+.25*sin(seed*9.)), wob=(ns(vec2(u*5.+seed*7.,v*6.))-.5)*.10;
      float veins=(line((fan+wob)*(prof>.5&&prof<2.5?2.5:8.5),.93)*.6+line((fan+wob*1.6)*17.+.25,.94)*smoothstep(.30,.65,v)*.38)*smoothstep(.02,.2,v)*(1.-.55*smoothstep(.82,1.,v));
      c*=1.-veins*vec3(.13,.32,.30)*abs(c1.a); c*=.93+.14*ns(vec2(u*3.+seed*3.,v*4.+seed)); c*=.965+.07*ns(vec2(u*46.+seed*20.,v*3.));
      c=mix(c,mix(c,vec3(1.,.8,.62),.4),smoothstep(.80,1.,max(abs(u)*.98,v))*.32*(1.-c2.a)); if (back) c=mix(c,mix(B,vec3(.9),.35),.25);
      n=normalize(n+(ns(vec2(u*30.+seed,v*9.))-.5)*.10+veins*.05);
    } else if (kind<1.5) { c=mix(A,B,smoothstep(.1,.9,v)); c=mix(c,T,smoothstep(.72,1.,max(abs(u),v))*.55*c2.a); c*=.88+.2*ns(vec2(u*22.+seed,v*5.)); c*=1.-.12*line(u*6.,.93); }
    else if (kind<2.5) {
      c=mix(A,B,ns(vec2(u*3.+seed,v*4.))); 
      if (prof<.5||prof>1.5) { float side=line(v*9.-abs(u)*2.4,.93)*smoothstep(1.,.3,abs(u)), mid=exp(-pow(u/.035,2.)); c=mix(c,T,max(side*.32,mid*.6)); } else c=mix(c,T,exp(-pow(u/.12,2.))*.35);
      if (back) c=mix(c,mix(B,vec3(.45),.4),.4); c*=.92+.12*ns(vec2(u*14.,v*18.+seed));
    } else if (kind<3.5) c=mix(A,B,smoothstep(.1,.9,ns(vec2(u*4.,v*22.)))*.45);
    else if (kind<4.5) { float an=smoothstep(.64,.72,v); c=mix(A,B,an); c*=mix(1.,.80+.4*ns(vec2(u*9.,v*60.+seed*9.)),an); }
    else { c=mix(A,B,smoothstep(.35,.95,v)); if (prof<.5) { c*=.72+.5*ns(vec2(u*17.+seed,v*15.)); n=normalize(n+(vec3(ns(P.xy*260.),ns(P.yz*260.+7.),ns(P.zx*260.+3.))-.5)*.9); } }
    float lit=mix(.20,1.,sunlit(spread,.0022));
    if (back) n=-n;
    float nl=dot(n,toSun), wrap=clamp((nl+.35)/1.35,0.,1.), behind=clamp(-nl*.9+.1,0.,1.), sky=.5+.5*n.y, front=.5+.5*dot(n,V);
    float well=mix(1.-more.x,1.,smoothstep(.0,.62,v+.25*min(open,1.)*step(kind,.5))); well*=mix(.62,1.,smoothstep(-.05,.55,P.y));
    vec3 sunC=vec3(1.,.94,.86)*2.55, skyC=mix(vec3(.80,.86,1.),vec3(.62,.62,.78),night)*.62, warm=vec3(1.,.80,.68)*.34;
    vec3 col=c*(sunC*wrap*lit*mix(.75,1.,well)+(skyC*sky+warm*(1.-sky)+vec3(.24)*front)*well);
    col+=pow(c,vec3(1.35))*sunC*behind*trans*(.30+.70*lit)*mix(.6,1.,well); col+=pow(c,vec3(1.8))*(1.-well)*.5;
    float edge=pow(1.-abs(dot(n,V)),3.2); col+=mix(c,vec3(1.),.45)*edge*.17*well*(kind<.5?1.:.35);
    col+=vec3(1.,.96,.9)*pow(max(dot(n,normalize(toSun+V)),0.),26.)*gloss*lit*1.6;
    col*=.62; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
  }`;
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const at = {}; ['view', 'sun', 'time', 'dark', 'shade', 'eye', 'toSun', 'night', 'pose', 'first', 'ask', 'spread'].forEach((n) => { at[n] = gl.getUniformLocation(prog, n); });
  const SIZE = 36, grid = (nu, nv) => {
    const pts = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(i / nu, j / nv);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    const inst = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, inst);
    for (let k = 0; k < SIZE / 4; k++) { gl.enableVertexAttribArray(k + 1); gl.vertexAttribPointer(k + 1, 4, gl.FLOAT, false, SIZE * 4, k * 16); gl.vertexAttribDivisor(k + 1, 1); }
    const flex = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, flex); gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 3, gl.FLOAT, false, 12, 0); gl.vertexAttribDivisor(10, 1);
    return { vao, inst, flex, count: idx.length };
  };
  const GRIDS = [grid(18, 20), grid(6, 8)];
  const SHOOTS = 160, pose = gl.createTexture(), poseData = new Float32Array(SHOOTS * 24); gl.bindTexture(gl.TEXTURE_2D, pose); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 6, SHOOTS, 0, gl.RGBA, gl.FLOAT, poseData);
  [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  const NEAR = 15, spot = gl.createFramebuffer(), spotC = gl.createRenderbuffer(), spotD = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, spot);
  gl.bindRenderbuffer(gl.RENDERBUFFER, spotC); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, NEAR, NEAR); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, spotC);
  gl.bindRenderbuffer(gl.RENDERBUFFER, spotD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, NEAR, NEAR); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, spotD); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const SH = 2048, map = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const look = (e, t) => { const z = unit(sub(e, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]; };
  const lens = (f, asp, n, r) => { const t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; };
  const box = (sx, sy, n, f) => [1 / sx, 0, 0, 0, 0, 1 / sy, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1];
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t, D = Math.PI / 180, GOLDEN = 137.508 * D, rnd = (i, k) => { const x = Math.sin(i * 91.7 + k * 37.3) * 43758.5453; return x - Math.floor(x); };
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255), blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const spin = (axis, deg) => { const s = Math.sin(deg * D / 2); return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(deg * D / 2)]; };
  const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turn = (r, p) => { const c = add(cross(r, p), p, r[3]); return add(p, cross(r, c), 2); };
  const face = (tilt, lean, yaw = 0) => qm(spin([0, 0, 1], lean), qm(spin([1, 0, 0], tilt), spin([0, 1, 0], yaw)));   // tilt toward the viewer, then lean sideways
  const toward = (d) => { const u = unit(d), c = cross([0, 1, 0], u), w = 1 + u[1]; const l = Math.hypot(...c, w) || 1; return w < 1e-4 ? [1, 0, 0, 0] : [...c, w].map((v) => v / l); };

  // Most of the growing happens between 40 and 90. Below and above, a plant changes only a little.
  const growth = (s) => { s = Math.max(0, Math.min(100, s)); return s < 40 ? .06 * s / 40 : s < 90 ? .06 + .89 * (s - 40) / 50 : .95 + .05 * (s - 90) / 10; };

  const GREEN = { base: hex('#29502b'), tip: hex('#4a7339'), throat: hex('#85a361') }, STEM = { base: hex('#708547'), tip: hex('#5d5a38') };
  // Each stem is a "shoot": a foot, a top, and everything that hangs on it. Side stems belong to a parent shoot.
  function plot(out, plant, x, z, species) {
    const id = [0, 0, 0, 1], first = out.shoots.length; let cur = plant < 0 ? 0 : first;
    const shoot = (foot, top, parent) => { out.shoots.push({ plant, species, foot, top, parent: parent == null ? -1 : first + parent }); cur = out.shoots.length - 1; return cur; };
    const on = (i) => { cur = first + i; };
    const along = (o) => { const s = out.shoots[cur]; return s.foot ? Math.max(0, Math.min(.99, (o[1] - s.foot[1]) / Math.max(.01, s.top[1] - s.foot[1]))) : 0; };
    const put = (small, kind, h, p) => {
      const s = h.s ?? 1; (small ? out.tiny : out.big).push(p.az || 0, (p.r || 0) * s, (p.y || 0) * s, kind, (p.a || 0) * D, (p.b || 0) * D, (p.L || 0) * s, (p.W || 0) * s, p.k == null ? 1 / s : p.k / s, (p.ruf || 0) * s, p.seed || 0, p.open ?? 1,
        h.o[0], h.o[1], h.o[2], h.sh ?? cur, ...h.q, ...(p.base || GREEN.base), p.prof || 0, ...(p.tip || p.base || GREEN.tip), p.veins ?? .5, ...(p.throat || [0, 0, 0]), p.te || 0, p.ao ?? .3, p.tint || 0, p.tr ?? .5, p.gl ?? .05);
      (small ? out.tinyX : out.bigX).push(0, 0, h.t ?? 1);
    };
    const stem = (h, foot, W, bend = [0, 0], c = STEM) => { out.bigX.push(0, 0, 0); out.big.push(0, 0, 0, 3, ...foot, W, bend[0], bend[1], 0, 1, ...h.o, h.sh ?? cur, ...h.q, ...c.base, 0, ...c.tip, 0, 0, 0, 0, 0, 0, 0, 0, .12); };
    const leaf = (o, az, a, b, L, W, more = {}) => put(more.small, 2, { o, q: more.q || id, t: along(o) }, { az, a, b, L, W, k: .9 / Math.max(L, .1), r: .01, seed: az * 3 + L, tr: .28, gl: .2, ao: .25, ...GREEN, ...more });
    return { put, stem, leaf, shoot, on, top(i, o) { out.shoots[i].top = o; }, x, z, at: (dx, y, dz = 0) => [x + dx, y, z + dz] };
  }

  const SPECIES = {
    peony(p, g) {
      const s = .43, grow = mix(.42, .74, ease(-.06, .17, g)) + .26 * ease(.06, .5, g), H = mix(.46, 1.0, ease(-.1, .62, g)), h = { o: p.at(0, H, .12 * g), q: face(mix(12, 46, ease(.12, .85, g)), -4, 20), s: s * grow }; p.shoot(p.at(.02, 0), h.o);
      const N = 40, late = ease(.70, 1.10, g) * 1.12, heart = Math.min(1, ease(.74, 1.08, g) * 1.08), swell = ease(.04, .34, g), gold = Math.max(0, (g - .93) / .07);
      for (let i = 0; i < N; i++) {
        const d = i / (N - 1), r = rnd(i, 1), guard = i < 9, st = .16 + .58 * Math.pow(d, .9), o = ease(st, st + .24 + .04 * r, g);
        p.put(0, 0, h, { az: i * GOLDEN + (rnd(i, 4) - .5) * .25, r: mix(.115, .035, d), y: mix(-.02, .07, d), a: mix(mix(91, 84, d), mix(guard ? 84 : 74, 30, Math.pow(d, .9)) + (r - .5) * 13 + late * (guard ? 7 : mix(4, 21, d)), o), b: mix(mix(-170, -160, d), mix(guard ? -42 : -56, -44, d) + (rnd(i, 2) - .5) * 26 + late * (guard ? 24 : 14), o),
          L: mix(mix(1, .56, d) * mix(.84, 1.06, swell), (guard ? 1.22 : mix(1.14, .60, Math.pow(d, 1.1))) * (1 + (r - .5) * .1), o), W: (guard ? .6 : mix(.52, .33, d)) * (1 + (rnd(i, 3) - .5) * .16), k: mix(1.25, .75, o * late) * mix(1, 1.5, d), ruf: mix(.012, guard ? .13 : mix(.17, .13, d), ease(.15, 1, o)), seed: r * 6 + i * .37, open: o + gold,
          veins: -1, tint: Math.max(0, Math.min(1, ease(.45, 1.04, g) * mix(1, .62, d) * mix(.35, 1, o) + (r - .5) * .12)), ao: .7, tr: .62 });
      }
      for (let i = 0; i < 5; i++) { const r = rnd(i, 7), o = ease(.03 + i * .022, .34 + i * .03, g); p.put(0, 1, h, { az: i * GOLDEN + 1.1, r: .1, y: -.045, a: mix(93, 106 + r * 12, o) + 16 * ease(.45, .9, g), b: mix(-171, 14 + r * 26, o), L: mix(1.09, .6 + r * .12, o), W: mix(.6, .23, o), k: 1.6, seed: i + 3.1, open: o, base: hex('#5c803d'), tip: hex('#8f9e54'), throat: hex('#a85442'), te: 1, tr: .18, gl: .1 }); }
      for (let i = 0; i < 110; i++) { const d = Math.sqrt((i + .5) / 110), r = rnd(i, 9), o = ease(.7 + .2 * (1 - d), .94 + .12 * (1 - d), g); if (g > .6) p.put(1, 4, h, { az: i * GOLDEN, r: .05 + .085 * d, y: .02, a: mix(6, 14 + 50 * d, o) + (r - .5) * 9, b: mix(-8, -26 + 40 * (r - .5), o), L: mix(.2, .37 + .08 * r, Math.max(o, heart * .5)), W: .024, seed: i, base: hex('#f7cc85'), tip: hex('#f5a824'), ao: .3, tr: .25 }); }
      for (let i = 0; i < 4; i++) p.put(1, 5, h, { az: i * 1.57 + .5, r: .045, y: .02, a: 14, b: 10 + 34 * heart, L: mix(.18, .31, heart), W: .052, prof: 1, base: hex('#94ad5c'), tip: hex('#e65c66'), gl: .15 });
      p.stem(h, p.at(.02, 0), .026, [.03, 0]);
      const L = mix(.3, .52, ease(-.1, .5, g));
      [[-.02, .56, 2.7], [.02, .40, .4], [0, .24, 3.7], [0, .16, 5.6]].forEach(([dx, y, az], n) => [-.62, 0, .62].forEach((t, k) => p.leaf(p.at(dx, H * y), az + t, 52 + (k === 1 ? 0 : 14), 46 + n * 6, L * (k === 1 ? 1.15 : .9), L * (k === 1 ? .24 : .2))));
    },
    sunflower(p, g) {
      const H = mix(.60, 1.98, ease(-.12, .8, g)), o = ease(.18, .78, g), grow = mix(.40, 1, ease(-.05, .8, g)), h = { o: p.at(.02, H, .1), q: face(mix(20, 70, ease(.1, .8, g)), -7, 0), s: .50 * grow }; p.shoot(p.at(0, 0), h.o);
      const rays = 36; for (let i = 0; i < rays; i++) { const inner = i % 2, r = rnd(i, 3), st = .16 + .5 * ((i * 7) % rays) / rays, q = ease(st, st + .28, g); p.put(0, 0, h, { az: i / rays * 6.2832 + r * .1, r: .33 - inner * .03, y: inner * .03, a: mix(24, 80 + r * 16 - inner * 8, q), b: mix(-118, (r - .4) * 44, q), L: mix(.44, .60 + r * .1, q), W: mix(.085, .115, q), k: mix(4, 3.2, q), ruf: .035 * q, seed: i * 1.3, open: q, prof: 1, base: hex('#f09a12'), tip: hex('#ffd12e'), veins: .5, ao: .25, tr: .6 }); }
      for (let i = 0; i < 14; i++) { const r = rnd(i, 5), q = ease(.08 + .02 * (i % 5), .6, g); p.put(0, 1, h, { az: i * GOLDEN, r: .3, y: -.05, a: mix(40, 98 + r * 14, q), b: mix(-128, -10 + r * 40, q), L: mix(.52, .38, q), W: .12, k: 2, seed: i, open: q, base: hex('#4d7434'), tip: hex('#7c9a4a'), tr: .2, gl: .1 }); }
      const n = 230; for (let i = 0; i < n; i++) { const d = Math.sqrt((i + .5) / n), q = ease(.35 + .4 * (1 - d), .75 + .25 * (1 - d), g); p.put(1, 5, h, { az: i * GOLDEN, r: .335 * d, y: .06 - .05 * d * d, a: d * 26, b: 1, L: mix(.05, .085 + .03 * d, q), W: .021, prof: 1, seed: i, base: hex(d > .62 ? '#7a4312' : '#4a2a14'), tip: hex(d > .66 ? '#f2a62a' : d > .42 ? '#a5611c' : '#6d7a2e').map((v) => v * mix(.75, 1, q)), ao: .35, tr: .1 }); }
      p.put(0, 5, h, { r: 0, y: -.06, a: 0, b: 1, L: .13, W: .35, base: hex('#5a7a35'), tip: hex('#3d2612') });
      p.stem(h, p.at(0, 0), .034, [.05, 0]);
      [[.72, 2.9, .9], [.6, .3, 1], [.45, 3.5, 1.1], [.33, -.4, 1.1], [.2, 2.4, .9]].forEach(([y, az, k], i) => { const L = .5 * k * mix(.45, 1, ease(-.1 + i * .02, .7, g)); p.leaf(p.at(.02, H * y), az, 48, 62, L, L * .42, { prof: 2 }); });
    },
    tulip(p, g) {
      const tones = [['#8d2f6b', '#e089b4'], ['#a43a6f', '#f0a3bf'], ['#7a2a68', '#cf78b0']];
      [[-.17, 1.02, .1, -9, 0], [.15, 1.16, -.06, 7, .10], [.01, .84, .2, 1, .2]].forEach(([dx, H1, dz, lean, wait], f) => {
        const G = Math.max(0, (g - wait * .8) / (1 - wait * .8)), H = H1 * mix(.36, 1, ease(-.1, .72, G)), grow = mix(.42, 1, ease(-.05, .7, G)), h = { o: p.at(dx, H, dz), q: face(mix(6, 26, ease(.3, 1, G)), lean, 30 + f * 40), s: .40 * grow }; p.shoot(p.at(dx * .5, 0, dz), h.o);
        const green = ease(.55, .12, G); for (let i = 0; i < 6; i++) { const inn = i > 2, r = rnd(i + f * 9, 2), q = ease(.24 + i * .06, .86 + i * .03, G); p.put(0, 0, h, { az: i * 2.0944 + (inn ? 1.047 : 0), r: .05, y: inn ? .02 : 0, a: mix(86, 80 + r * 6, q), b: mix(-122, -76 + r * 10 + 30 * ease(.85, 1.1, G), q), L: mix(.92, 1.05, q), W: .39, k: mix(2, 1.7, q), ruf: .05 * q, seed: i + f * 3, open: q, prof: 4, base: blend(hex(tones[f][0]), hex('#6f8a3f'), green), tip: blend(hex(tones[f][1]), hex('#9db564'), green * .9), throat: hex('#f3dc8a'), te: .22, veins: .6, ao: .55, tr: .62, gl: .1 }); }
        for (let i = 0; i < 6; i++) p.put(1, 4, h, { az: i * 1.047, r: .05, y: .02, a: 12, b: 10, L: .42, W: .04, seed: i, base: hex('#d8d98a'), tip: hex('#4b2342') });
        p.stem(h, p.at(dx * .5, 0, dz), .021, [dx * .2, 0], { base: hex('#86a05a'), tip: hex('#6f8a4c') });
        const L = mix(.36, .80, ease(-.1, .6, G)); [0, 1].forEach((i) => p.leaf(p.at(dx * .5, .01, dz), f * 2.1 + i * 2.7 + .4, 12 + i * 6, 40 + i * 14, L * (1 - i * .15), L * .13, { prof: 1, k: 6, base: hex('#3f6b47'), tip: hex('#6c9160') }));
      });
    },
    rose(p, g) {
      const bloom = (o, tilt, lean, size, G, id, foot, parent) => {
        const h = { sh: p.shoot(foot, o, parent), o, q: face(tilt * mix(.4, 1, ease(.1, .8, G)), lean, id * 50), s: size * mix(.42, 1, ease(-.05, .6, G)) }, N = 30;
        for (let i = 0; i < N; i++) { const d = i / (N - 1), r = rnd(i + id * 40, 1), st = .16 + .62 * Math.pow(d, .8), q = ease(st, st + .28, G), late = ease(.75, 1.1, G); p.put(0, 0, h, { az: i * GOLDEN, r: mix(.12, .015, d), y: mix(0, .1, d), a: mix(88, mix(80, 26, Math.pow(d, .7)) + late * 8 * (1 - d), q), b: mix(-158, mix(-38, -52, d) + (1 - d) * 26 * q, q), L: mix(mix(.98, .7, d), mix(1.06, .62, d), q), W: mix(.56, .30, d), k: mix(1.5, 3.2, d), ruf: mix(.01, .07, q), seed: i * .7 + id, open: q, base: hex('#a3122f'), tip: blend(hex('#c92445'), hex('#e8506b'), q * .8), veins: .5, ao: .72, tr: .5, gl: .07 }); }
        for (let i = 0; i < 5; i++) { const q = ease(.03 + i * .02, .4, G); p.put(0, 1, h, { az: i * 1.2566, r: .09, y: -.04, a: mix(92, 118, q), b: mix(-166, 30, q), L: mix(1.06, .6, q), W: mix(.55, .15, q), k: 1.6, seed: i, open: q, base: hex('#3f6a35'), tip: hex('#6d8d48'), tr: .18, gl: .1 }); }
        return h;
      };
      const H = mix(.55, 1.72, ease(-.12, .75, g)), a = bloom(p.at(-.06, H, .06), 44, 5, .36, g, 1, p.at(0, 0)), G2 = Math.max(0, (g - .18) / .82), G3 = Math.max(0, (g - .3) / .7), b = bloom(p.at(.25, H * .80, .10), 38, -20, .27, G2 * .9, 2, p.at(-.02, H * .4), 0), c = bloom(p.at(-.29, H * .70, .12), 40, 24, .24, G3 * .85, 3, p.at(-.02, H * .33), 0); p.on(0);
      p.stem(a, p.at(0, 0), .024, [-.05, 0]); p.stem(b, p.at(-.02, H * .4), .017, [.06, 0]); p.stem(c, p.at(-.02, H * .33), .016, [-.06, 0]);
      const L = mix(.16, .27, ease(-.1, .6, g)); [[.53, 2.75], [.62, .2], [.43, 3.5], [.4, -.5], [.27, 2.5], [.2, .5]].forEach(([y, az], n) => { const o = p.at(-.02, H * y), q = [Math.cos(az), .12, Math.sin(az)]; p.leaf(o, az, 80, -3, L * 1.95, L * .13, { prof: 1, k: 6, base: hex('#3b6233'), tip: hex('#4a7340') }); [0, 1, 2].forEach((k) => { const m = add(o, q, L * (.5 + k * .55)); (k === 2 ? [0] : [-1, 1]).forEach((e) => p.leaf(m, az + e * 1.05, 62, 34, L * (k === 2 ? 1.1 : .92), L * .30, { prof: 0, small: 0, base: hex('#24482b'), tip: hex('#3f6b38') })); }); });
    },
    daisy(p, g) {
      [[-.20, .80, .10, 14, .0], [.18, .90, .02, -12, .06], [0, 1.02, -.12, 2, .12], [-.07, .56, .28, 8, .2], [.24, .60, .24, -16, .28], [-.30, .56, .2, 22, .34]].forEach(([dx, H1, dz, lean, wait], f) => {
        const G = Math.max(0, (g - wait) / (1 - wait)), H = H1 * mix(.32, 1, ease(-.1, .7, G)), h = { o: p.at(dx, H, dz), q: face(mix(18, 54, ease(.1, .8, G)), lean, f * 33), s: .215 * mix(.42, 1, ease(-.05, .7, G)) }, n = 19; p.shoot(p.at(dx * .45, 0, dz * .5), h.o);
        for (let i = 0; i < n; i++) { const r = rnd(i + f * 30, 4), st = .18 + .42 * ((i * 5) % n) / n, q = ease(st, st + .3, G); p.put(1, 0, h, { az: i / n * 6.2832 + r * .1, r: .23, y: (i % 2) * .03, a: mix(10, 74 + r * 14, q), b: mix(-62, 10 + (r - .5) * 40, q), L: mix(.5, .92, q), W: .125, k: 2.6, ruf: .05, seed: i, open: q, prof: 2, base: hex('#cfd6c0'), tip: hex('#fbfaf4'), veins: .55, ao: .45, tr: .45 }); }
        for (let i = 0; i < 10; i++) { const q = ease(.05, .5, G); p.put(1, 1, h, { az: i * .628, r: .16, y: -.05, a: mix(48, 92, q), b: mix(-110, -20, q), L: mix(.46, .28, q), W: .1, k: 2, seed: i, open: q, base: hex('#55793c'), tip: hex('#83a052'), tr: .2 }); }
        p.put(0, 5, h, { a: 0, b: 1, y: -.02, L: mix(.16, .24, ease(.4, 1, G)), W: .27, seed: f, base: hex('#d98b0f'), tip: blend(hex('#b9b83c'), hex('#ffc928'), ease(.3, .8, G)), ao: .1, tr: .1 });
        p.stem(h, p.at(dx * .45, 0, dz * .5), .012, [dx * .25, 0]);
        const L = mix(.2, .36, ease(-.1, .6, G)); [0, 1, 2].forEach((i) => p.leaf(p.at(dx * .5, .02 + i * H * .2, dz * .6), f * 1.3 + i * 2.2, 46, 40, L * (1 - i * .2), L * .13, { small: 1 }));
      });
    },
    dahlia(p, g) {
      const head = (o, tilt, lean, size, G, id, foot, parent) => {
        const h = { sh: p.shoot(foot, o, parent), o, q: face(mix(16, tilt, ease(.1, .8, G)), lean, id * 20), s: size * mix(.42, 1, ease(-.05, .72, G)) }, N = 86;
        for (let i = 0; i < N; i++) { const d = i / (N - 1), st = .14 + .66 * Math.pow(d, .85), q = ease(st, st + .22, G); p.put(d > .45 ? 1 : 0, 0, h, { az: i * GOLDEN, r: mix(.16, .02, d), y: mix(-.05, .20, d), a: mix(mix(74, 30, d), mix(104, 8, Math.pow(d, .82)), q), b: mix(mix(-140, -60, d), mix(-26, -12, d), q), L: mix(mix(.62, .26, d), mix(.92, .30, Math.pow(d, 1.1)), q), W: mix(.17, .075, d), k: mix(6, 9, d), seed: i * .7, open: mix(.25, 1, q), prof: 1, base: blend(hex('#8d1257'), hex('#b01a62'), 1 - d), tip: blend(hex('#c42a78'), hex('#ff9cc4'), q * (1 - d * .5)), veins: .3, ao: .6, tr: .55 }); }
        for (let i = 0; i < 8; i++) { const q = ease(.05, .45, G); p.put(0, 1, h, { az: i * .785, r: .12, y: -.09, a: mix(86, 116, q), b: mix(-150, 20, q), L: mix(.8, .36, q), W: mix(.3, .13, q), k: 2, seed: i, open: q, base: hex('#4a7238'), tip: hex('#84a052'), tr: .2, gl: .1 }); }
        return h;
      };
      const H = mix(.55, 1.72, ease(-.12, .75, g)), a = head(p.at(.06, H, .06), 62, -5, .50, g, 1, p.at(0, 0)), b = head(p.at(-.27, H * .70, .14), 58, 16, .33, Math.max(0, (g - .2) / .8) * .92, 2, p.at(.01, H * .34), 0); p.on(0);
      p.stem(a, p.at(0, 0), .024, [.04, 0], { base: hex('#6b5a3c'), tip: hex('#6d7a42') }); p.stem(b, p.at(.01, H * .34), .017, [-.05, 0]);
      const L = mix(.24, .44, ease(-.1, .6, g)); [[.6, .1], [.5, 2.9], [.36, -.4], [.28, 3.6], [.16, .8], [.12, 2.2]].forEach(([y, az]) => [-.7, 0, .7].forEach((t, k) => p.leaf(p.at(.02, H * y), az + t, 56, 44, L * (k === 1 ? 1 : .72), L * .27, { prof: k === 1 ? 2 : 0 })));
    },
    lavender(p, g) {
      for (let f = 0; f < 17; f++) {
        const r = rnd(f, 1), dx = (f / 16 - .5) * .62, dz = (rnd(f, 2) - .5) * .4, wait = .3 * rnd(f, 3), G = Math.max(0, (g - wait) / (1 - wait)), H = (.66 + .34 * r) * mix(.34, 1, ease(-.1, .65, G)), lean = -dx * 46 + (r - .5) * 8, q = face(-dz * 14, lean, 0), h = { o: p.at(dx, H, dz), q, s: 1 }, n = 26, len = mix(.10, .40, ease(.1, .85, G)), foot = p.at(dx * .45, 0, dz * .5), tip = add(h.o, turn(q, [0, len, 0])), up = turn(q, [0, 1, 0]); p.shoot(foot, tip);
        for (let i = 0; i < n; i++) { const d = i / (n - 1), st = .2 + .6 * d, o = ease(st - .1, st + .2, G), ring = Math.floor(i / 4); const y = len * (d < .16 ? d * .5 : d), oo = add(h.o, up, y); p.put(1, 5, { o: oo, q, t: Math.min(.99, (oo[1] - foot[1]) / (tip[1] - foot[1])) }, { az: i * 1.571 + ring * .6, r: .004, a: mix(24, 58, o) * (1 - d * .5), b: -20, L: mix(.03, .070, o) * (1 - d * .35), W: mix(.010, .0225, o) * (1 - d * .3), prof: 1, seed: i, base: blend(hex('#6f7f4e'), hex('#64519a'), ease(.0, .5, o)), tip: blend(hex('#7d8a63'), hex('#b3a0e6'), o), ao: .2, tr: .35 }); }
        p.stem({ o: tip, q }, foot, .0065, [dx * .2, 0], { base: hex('#8ba06c'), tip: hex('#7a8f60') });
      }
      p.on(8); for (let i = 0; i < 46; i++) { const r = rnd(i, 6), az = i * GOLDEN, L = mix(.20, .42, ease(-.1, .5, g)) * (.6 + .6 * r); p.leaf(p.at(Math.cos(az) * .14 * r, 0, Math.sin(az) * .1 * r), az, 10 + 38 * r, 26, L, L * .055, { small: 1, prof: 1, k: 4, base: hex('#6a8468'), tip: hex('#93a98c'), throat: hex('#b9c9ab') }); }
    },
    poppy(p, g) {
      [[.05, 1.80, 0, -4, 0, .34], [-.24, 1.48, .08, 14, .08, .30], [.27, 1.36, .1, -16, .18, .28], [-.04, 1.16, .2, 6, .30, .25]].forEach(([dx, H1, dz, lean, wait, size], f) => {
        const G = Math.max(0, (g - wait) / (1 - wait)), H = H1 * mix(.34, 1, ease(-.1, .72, G)), nod = mix(128, 46, ease(.10, .34, G)), h = { o: p.at(dx, H, dz), q: face(nod, lean, f * 50), s: size * mix(.42, 1, ease(.02, .72, G)) }; p.shoot(p.at(dx * .4, 0, dz * .5), h.o);
        for (let i = 0; i < 6; i++) { const inn = i > 2, r = rnd(i + f * 8, 3), q = ease(.24 + i * .05, .80 + i * .03, G); p.put(0, 0, h, { az: i * 2.0944 + (inn ? 1.047 : 0) + r * .2, r: .05, y: inn ? .03 : 0, a: mix(70, 78 + r * 14, q), b: mix(-150, -52 + r * 22 + 26 * ease(.8, 1.1, G), q), L: mix(.7, 1.12, q), W: mix(.42, .74, q), k: mix(2, 1.05, q), ruf: mix(.05, .17, q), seed: i * 1.9 + f, open: q, prof: 3, base: hex('#c81e12'), tip: hex('#f5533a'), throat: hex('#2a0d14'), te: .27, veins: .8, ao: .4, tr: .75, gl: .06 }); }
        for (let i = 0; i < 2; i++) { const q = ease(.12, .46, G); p.put(0, 1, h, { az: i * 3.1416 + .6, r: .03, y: -.03, a: mix(90, 128, q), b: mix(-168, 10, q), L: mix(1.02, .5 * (1 - q) + .02, q), W: mix(.62, .1, q), k: 2, seed: i, open: q, base: hex('#567a45'), tip: hex('#86a062'), tr: .2, gl: .08 }); }
        if (G > .3) { for (let i = 0; i < 46; i++) { const r = rnd(i, 5); p.put(1, 4, h, { az: i * GOLDEN, r: .05, y: .03, a: 30 + 40 * r, b: -20, L: .24 + .06 * r, W: .022, seed: i, base: hex('#3a1820'), tip: hex('#231019'), ao: .1 }); } p.put(1, 5, h, { a: 0, b: 1, y: .02, L: .2, W: .1, prof: 1, base: hex('#7d9450'), tip: hex('#5a6a38') }); }
        p.stem(h, p.at(dx * .4, 0, dz * .5), .0125, [dx * .2, 0], { base: hex('#7b9155'), tip: hex('#67794a') });
        const L = mix(.24, .44, ease(-.1, .6, G)); [0, 1, 2, 3].forEach((i) => p.leaf(p.at(dx * .45, .02 + i * .05, dz * .5), f * 1.5 + i * 1.7, 34 + i * 8, 52, L * (1 - i * .12), L * .16, { prof: 2, small: 0, base: hex('#476b45'), tip: hex('#6f8f5c') }));
      });
    },
    fern(p, g) {
      const n = 10; for (let f = 0; f < n; f++) {
        const r = rnd(f, 2), wait = .34 * f / n, G = Math.max(0, (g - wait) / (1 - wait)), az = f * GOLDEN + .5, o = ease(-.02, .82, G), L = (.86 + .24 * r) * mix(.40, 1, o), base = 4 + 26 * r, arc = 62 + 34 * r, curl = (1 - o) * 620, m = 22;
        const rad = [Math.cos(az), 0, Math.sin(az) * .8], side = [-Math.sin(az), 0, Math.cos(az)]; let pos = p.at(rad[0] * .03, 0, rad[2] * .03), ph = base * D; const fr = p.shoot(pos, pos);
        for (let j = 0; j < m; j++) {
          const t = j / (m - 1), step = L / m, bend = arc * .012 * (1 + t) * o + curl * Math.pow(t, 2.2) / m * 1.6; ph += bend * D * 1.6 * (o < 1 ? 1 : 1);
          const dir = [rad[0] * Math.sin(ph), Math.cos(ph), rad[2] * Math.sin(ph)], next = add(pos, dir, step), q = toward(dir), wide = Math.sin(Math.pow(Math.min(1, t * 1.02 + .02), .62) * Math.PI), leafL = L * .25 * Math.pow(Math.max(0, wide), .8) * mix(.35, 1, ease(t * .55, t * .55 + .45, o)) + .004;
          p.put(1, 4, { o: pos, q, t: t * .99 }, { a: 0, b: 1, L: step * 1.25, W: .0075 * (1.3 - t), base: hex('#6d7f3c'), tip: hex('#7d9147'), ao: 0 });
          if (j > 1) [-1, 1].forEach((e) => { const out = unit(add(add(side.map((v) => v * e), dir, .42), [0, 1, 0], -.05)), up = cross(dir, side).map((v) => -v); p.put(1, 2, { o: pos, q: toward(out), t: t * .99 }, { az: Math.atan2(up[2], up[0]), a: 2, b: 26, L: leafL, W: .021 * mix(.6, 1, o) * (1.25 - t * .6), k: 1, prof: 1, seed: j + f, base: blend(hex('#5d8a3a'), hex('#2f6135'), o * .9), tip: blend(hex('#a3c25c'), hex('#5f934a'), o * .9), throat: hex('#a9c77c'), ao: .1, tr: .4, gl: .1 }); });
          pos = next;
        }
        p.top(fr, pos);
      }
    },
    hydrangea(p, g) {
      const ball = (o, size, G, id, n, foot) => {
        p.shoot(foot, add(o, [0, -size * .3, 0]));
        const grow = mix(.38, 1, ease(-.05, .75, G)), c = o;
        for (let i = 0; i < n; i++) {
          const y = 1 - 1.55 * (i + .5) / n, rr = Math.sqrt(Math.max(0, 1 - y * y)), az = i * GOLDEN, d = [Math.cos(az) * rr, y, Math.sin(az) * rr], r = rnd(i + id * 70, 3), st = .14 + .60 * ((i * 11) % n) / n, q = ease(st, st + .26, G), R = size * grow;
          const h = { o: add(c, d, R * (.84 + .1 * r)), q: qm(toward(d), spin([0, 1, 0], r * 90)), s: size * mix(.34, .60, q) * mix(.7, 1, grow) }, tone = blend(hex('#4f7fd6'), hex('#8a7fdc'), rnd(i + id, 8)), col = blend(hex('#a3b86a'), tone, ease(.1, .8, q));
          for (let k = 0; k < 4; k++) p.put(1, 0, h, { az: k * 1.5708, r: .03, a: mix(40, 82, q), b: mix(-70, -8, q), L: .56, W: .27, k: mix(3, .8, q), ruf: .05, seed: i + k * .3, open: q, prof: 3, base: blend(col, hex('#2c4b9c'), .18 * q), tip: blend(col, [1, 1, 1], .30 * q), veins: .4, ao: .35, tr: .5 });
          p.put(1, 4, { o: add(c, [0, -R * .30, 0]), q: toward(sub(h.o, add(c, [0, -R * .30, 0]))) }, { a: 0, b: 1, L: Math.hypot(...sub(h.o, add(c, [0, -R * .30, 0]))) * 1.0, W: .0065, base: hex('#7f8d4e'), tip: hex('#9aa866'), ao: 0 });
          p.put(1, 5, h, { a: 0, b: 1, L: .09, W: .055, base: hex('#dfe6b0'), tip: hex('#f4f2cf'), ao: 0 });
        }
      };
      const H = mix(.42, 1.42, ease(-.12, .72, g)), a = p.at(-.03, H, .06), b = p.at(.30, H * .66, .16), c = p.at(-.33, H * .58, .14), g2 = Math.max(0, (g - .12) / .88) * .97, g3 = Math.max(0, (g - .22) / .78) * .94;
      ball(a, .36, g, 1, 62, p.at(0, 0)); ball(b, .24, g2, 2, 38, p.at(.03, 0)); ball(c, .22, g3, 3, 34, p.at(-.03, 0));
      [[a, p.at(0, 0), [-.03, 0]], [b, p.at(.03, 0), [.1, 0]], [c, p.at(-.03, 0), [-.1, 0]]].forEach(([o, f, bend], i) => { p.on(i); p.stem({ o, q: face(8, 0) }, f, .022, bend, { base: hex('#7b7a48'), tip: hex('#6a5a3c') }); }); p.on(0);
      const L = mix(.24, .46, ease(-.1, .55, g)); [[.66, 2.6], [.62, .5], [.5, 3.5], [.46, -.4], [.3, 2.2], [.26, .9], [.16, 3.3], [.14, 0]].forEach(([y, az], i) => p.leaf(p.at((i % 2 ? .06 : -.06), H * y, .05), az, 58, 42, L, L * .34, { prof: 2, base: hex('#2b5a36'), tip: hex('#4c7d44') }));
    },
  };

  // Plants stand in two rows, one step apart, so every plant has its own place above its name. In a deep garden
  // (plants.deep, for a phone) the first half stands behind the second half, on the same lawn: { n: how many across }.
  const STEP = .60, BACK = { sunflower: 1, rose: 1, dahlia: 1, poppy: 1, hydrangea: 1 }, COLOR = { peony: '#f2856b', sunflower: '#ffc928', tulip: '#d583b4', rose: '#d9405f', daisy: '#ffe07a', dahlia: '#ee86b6', lavender: '#a894de', poppy: '#f0553c', fern: '#8fb566', hydrangea: '#86a4e6' };
  const bedOf = (plants) => (plants.deep ? { n: Math.ceil(plants.length / 2), deep: true, z: -.30, r: 1.30, up: .30 } : { n: plants.length, deep: false, z: -.04, r: .88, up: .17 });
  function build(plants) {
    const out = { big: [], tiny: [], bigX: [], tinyX: [], shoots: [{ plant: -1 }] }, bed = bedOf(plants), n = bed.n;
    plants.forEach((q, i) => { if (bed.deep) { const back = i < n, m = back ? n : plants.length - n; (SPECIES[q.species] || SPECIES.daisy)(plot(out, i, ((back ? i : i - n) - (m - 1) / 2) * STEP + (back ? -.12 : .12), back ? -.98 : .46, q.species), growth(q.score)); return; }
      const x = (i - (n - 1) / 2) * STEP + (n < 2 ? 0 : (i === 0 ? .10 : i === n - 1 ? -.05 : 0) * growth(q.score)), z = BACK[q.species] ? -.55 : .22; (SPECIES[q.species] || SPECIES.daisy)(plot(out, i, x, z, q.species), growth(q.score)); });
    const half = n * STEP / 2 + .5;
    out.big.push(0, 0, 0, 6, 0, 0, half - .30, bed.r - .04, 0, 0, 0, 1, 0, 0, bed.z, 0, 0, 0, 0, 1, ...hex('#55713f'), 0, ...hex('#6f8c4e'), 0, 0, 0, 0, 0, 0, 0, 0, 0); out.bigX.push(0, 0, 0);
    ['big', 'tiny', 'bigX', 'tinyX'].forEach((k) => { out[k] = new Float32Array(out[k]); }); out.half = half; out.feel = null; return out;
  }
  // How much height these plants need, so a small screen has no empty sky above them.
  const room = (plants) => { const { up } = bedOf(plants), p = build(plants); return Math.max(1.7, ...p.shoots.slice(1).map((s) => s.top[1] + .40 + Math.max(0, -s.foot[2]) * up)) + .34; };
  const kept = new WeakMap(); let last = null;
  // Where things are on screen: used for clicks and for lining up the names.
  function camera(w, h, { n, up }) {
    const f = 15 * D, asp = w / h, half = n * STEP / 2 + .30, dist = half / (Math.tan(f / 2) * asp), tall = 2 * half / asp, aim = [0, tall * .5 - .26, 0], eye = [0, aim[1] + dist * up, dist];
    return { view: mul(lens(f, asp, Math.max(.5, dist - 4), dist + 5), look(eye, aim)), eye, half, tall, aim };
  }
  const partsFor = (target, plants) => { const key = (plants.deep ? 'deep' : '') + plants.map((p) => p.species + p.score.toFixed(2)).join(); let parts = kept.get(target); if (!parts || parts.key !== key) { parts = build(plants); parts.key = key; kept.set(target, parts); } return parts; };
  const sunFor = (half) => { const to = unit([-.55, 1, .75]); return [mul(box(half + .9, 2.0, .5, 12), look(add([0, .95, 0], to, 6), [0, .95, 0])), to]; };
  // The lawn: thousands of single blades, growing in tufts. Taller and denser in the middle, thinning out toward the edge.
  const GV = HEAD + `
  precision highp sampler2DShadow;
  layout(location=0) in vec2 uv; layout(location=1) in vec4 g0; layout(location=2) in vec4 g1; layout(location=3) in vec2 g2;
  uniform mat4 view, sun; uniform vec3 eye, brush; uniform float time; uniform sampler2DShadow shade;
  out vec3 N, V; out vec2 q; out float lit; flat out vec3 tint;
  float see(vec3 p){ vec3 s=(sun*vec4(p,1.)).xyz*.5+.5; float l=0.; for (int i=0;i<3;i++){ float a=float(i)*2.4+g1.w*6.; l+=texture(shade,vec3(s.xy+vec2(cos(a),sin(a))*.0032*sqrt(float(i)),s.z-.004)); } return l/3.; }
  void main(){
    float t=uv.y, h=g0.z; vec3 root=vec3(g0.x,0.,g0.y), dir=vec3(cos(g1.x),0.,sin(g1.x));
    float gust=sin(root.x*1.15-time*1.25+root.z*1.7)*.5+.5; gust*=gust;                                        // a breeze that crosses the lawn
    vec3 b=dir*g1.y+vec3(.10*gust+.035*sin(time*2.6+g1.w*20.)*(.4+gust),0.,.03*sin(time*1.7+g1.w*31.));
    vec2 d=root.xz-brush.xy; d.y*=.75; float l=length(d), near=brush.z*exp(-l*l/.030); b+=vec3(d.x,0.,d.y)/max(l,.02)*near*1.05;      // parts around the pointer
    float m=length(b), k=1.25; if (m>k) { b*=k/m; m=k; }
    vec3 p=root+h*vec3(b.x*t*t,t-.34*m*m*pow(t,2.4),b.z*t*t), T=normalize(vec3(2.*b.x*t,1.-.80*m*m*pow(t,1.4),2.*b.z*t));
    vec3 toEye=normalize(eye-p), face=normalize(cross(T,toEye)), own=normalize(cross(T,vec3(cos(g1.w*40.),.05,sin(g1.w*40.))));
    if (dot(own,face)<0.) own=-own; vec3 side=normalize(mix(face,own,.42)); float w=g0.w*(1.-pow(t,1.9))*mix(.72,1.,smoothstep(0.,.35,t));
    p+=side*uv.x*w; N=cross(side,T); if (dot(N,toEye)<0.) N=-N; N=normalize(N+side*uv.x*.55); V=toEye; q=uv; lit=see(root+vec3(0.,h*(.25+.75*t),0.)); tint=vec3(g2,g1.w);
    gl_Position=view*vec4(p,1.);
  }`;
  const GF = HEAD + `
  in vec3 N, V; in vec2 q; in float lit; flat in vec3 tint; uniform vec3 toSun; uniform float night; out vec4 o;
  vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
  void main(){
    float t=q.y; vec3 deep=mix(lin(vec3(.255,.390,.215)),lin(vec3(.330,.450,.225)),tint.x), tip=mix(lin(vec3(.385,.545,.290)),lin(vec3(.560,.665,.365)),tint.x), dry=lin(vec3(.74,.70,.44));
    vec3 c=mix(deep,tip,smoothstep(.05,1.,t)); c=mix(c,dry,tint.y*smoothstep(.35,1.,t)); c*=1.-.14*exp(-pow(q.x/.22,2.))*(1.-t);
    vec3 n=normalize(mix(normalize(N),vec3(0.,1.,0.),.50)); float ao=mix(.46,1.,smoothstep(0.,.8,t)), nl=dot(n,toSun), wrap=clamp((nl+.35)/1.35,0.,1.), L=mix(.13,1.,lit);
    vec3 sunC=vec3(1.,.94,.86)*2.55, skyC=mix(vec3(.80,.86,1.),vec3(.62,.62,.78),night)*.62;
    vec3 col=c*(sunC*wrap*L+skyC*(.5+.5*n.y)+vec3(.12))*ao; col+=pow(c,vec3(1.35))*sunC*clamp(dot(-normalize(N),toSun)*.7+.25,0.,1.)*.30*L*ao;
    col+=vec3(1.,.97,.88)*pow(max(dot(normalize(N),normalize(toSun+V)),0.),18.)*.07*L*t;
    col*=.62; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);
  }`;
  const lawnProg = gl.createProgram(); gl.attachShader(lawnProg, make(gl.VERTEX_SHADER, GV)); gl.attachShader(lawnProg, make(gl.FRAGMENT_SHADER, GF)); gl.linkProgram(lawnProg);
  if (!gl.getProgramParameter(lawnProg, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(lawnProg));
  const on = {}; ['view', 'sun', 'eye', 'brush', 'time', 'shade', 'toSun', 'night'].forEach((k) => { on[k] = gl.getUniformLocation(lawnProg, k); });
  const lawns = {}, wave = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), f = ease(0, 1, x - i), g = ease(0, 1, y - j), v = (a, b) => rnd(a * 13.1 + b * 7.7, k); return mix(mix(v(i, j), v(i + 1, j), f), mix(v(i, j + 1), v(i + 1, j + 1), f), g); };
  function lawnFor({ n, deep, z: mid, r: deepness }) {
    const id = n + (deep ? 'd' : ''); if (lawns[id]) return lawns[id];
    const half = n * STEP / 2 + .22, out = [], tufts = Math.round(half * 2 * 620 * deepness / .88);
    for (let i = 0; i < tufts; i++) {
      // Spread evenly, then nudged, so there are no bald spots and no rows.
      const u = (i * .7548776662 + .5) % 1, w = (i * .5698402909 + .5) % 1, x = (u * 2 - 1) * (half - .02) + (rnd(i, 41) - .5) * .05, z = mix(mid - deepness, mid + deepness, w) + (rnd(i, 42) - .5) * .05;
      const ex = Math.abs(x) / (half - .01), ez = Math.abs((z - mid) / deepness), edge = Math.pow(Math.pow(ex, 5) + Math.pow(ez, 2.6), .36) + (wave(x * 2.3 + 40, z * 3 + 9, 5) - .5) * .20, full = 1 - ease(.74, 1.02, edge); if (full < .06 || rnd(i, 43) > .30 + full * 2.2) continue;
      // Shorter toward the front and close around each plant, so small plants still show.
      const slot = Math.abs((((x / STEP + (n - 1) / 2) % 1) + 1.5) % 1 - .5), trim = mix(1, .72, ease(-.30, .20, z)) * mix(.80, 1, ease(.08, .34, slot + Math.abs(z - .25) * .6));
      const lush = wave(x * 1.7 + 20, z * 2.6 + 7, 6), hue = wave(x * 1.1 + 3, z * 1.9 + 31, 7), sweep = wave(x * .8 + 11, z * 1.3 + 17, 8) * 6.2832 * 1.4, many = 2 + Math.round(4.2 * Math.pow(rnd(i, 44), 1.6) * (.3 + full));
      for (let k = 0; k < many; k++) {
        const s = i * 9 + k, r = rnd(s, 45), tall = mix(.062, .135, lush) * mix(.62, 1, full) * trim * mix(.55, 1.25, r) * (rnd(s, 46) > .965 ? 1.45 : 1), az = sweep + (rnd(s, 47) - .5) * 4.4;
        out.push(x + (rnd(s, 48) - .5) * .075, z + (rnd(s, 49) - .5) * .09, tall, mix(.0034, .0062, rnd(s, 50)) * mix(.75, 1, full), az, mix(.10, .95, Math.pow(rnd(s, 51), 1.5)), 0, rnd(s, 52), Math.max(0, Math.min(1, hue * .75 + (rnd(s, 53) - .5) * .5 + .1)), rnd(s, 54) > .955 ? .55 : 0);
      }
    }
    const vao = gl.createVertexArray(), pts = [], idx = [], J = 5; for (let j = 0; j <= J; j++) pts.push(-1, j / J, 1, j / J); for (let j = 0; j < J; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
    [[1, 4, 0], [2, 4, 16], [3, 2, 32]].forEach(([a, c, o]) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, c, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(a, 1); }); gl.bindVertexArray(null);
    return (lawns[id] = { vao, count: idx.length, blades: out.length / 10 });
  }
  function mow(bed, cam, half, opt) {
    const l = lawnFor(bed), [sun, toSun] = sunFor(half), b = opt.brush || [0, 0, 0]; gl.useProgram(lawnProg); gl.uniformMatrix4fv(on.view, false, cam.view); gl.uniformMatrix4fv(on.sun, false, sun); gl.uniform3fv(on.eye, cam.eye); gl.uniform3fv(on.toSun, toSun); gl.uniform3fv(on.brush, b);
    gl.uniform1f(on.time, opt.calm ? 0 : opt.time || 0); gl.uniform1f(on.night, opt.night ? 1 : 0); gl.uniform1i(on.shade, 0); gl.bindVertexArray(l.vao); gl.drawElementsInstanced(gl.TRIANGLES, l.count, gl.UNSIGNED_SHORT, 0, l.blades); gl.bindVertexArray(null); gl.useProgram(prog);
  }
  // Loads one garden and the way it is leaning right now.
  let loaded = null;
  function load(target, parts, cam, w, h, opt) {
    const t = opt.time || 0, S = opt.body ? opt.body.shoots : [];
    parts.shoots.forEach((s, i) => {
      if (!i || i >= SHOOTS) return; const k = i * 24, m = S[i], still = opt.calm ? 0 : 1, soft = FEEL[s.species][0];
      const wx = still * soft * (Math.sin(t * .8 - s.foot[0] * .9 + i * .37) * .020 + Math.sin(t * 1.9 + i * 1.7) * .008), wz = still * soft * Math.sin(t * .6 + i * 1.3) * .012;
      s.W = [wz + (m ? m.b[0] : 0), 0, -wx + (m ? m.b[2] : 0)]; s.N = m ? m.n : [0, 0, 0]; s.off = [0, 0, 0]; s.rb = [0, 0, 0];
      if (s.parent > 0) { const p = parts.shoots[s.parent], a = Math.max(0, Math.min(1, (s.foot[1] - p.foot[1]) / Math.max(.01, p.top[1] - p.foot[1]))), r = sub(s.foot, p.foot); s.rb = p.W.map((v) => v * (2 * a - a * a)); s.off = sub(rotv(p.W.map((v) => v * (a - a * a / 3)), r), r); }
      [s.foot, s.top, s.W, s.N, s.off, s.rb].forEach((v, j) => poseData.set(v, k + j * 4));
    });
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pose); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 6, Math.min(SHOOTS, parts.shoots.length), gl.RGBA, gl.FLOAT, poseData);
    if (loaded !== parts) { [parts.big, parts.tiny].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, GRIDS[i].inst); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); }); loaded = parts; }
    [parts.bigX, parts.tinyX].forEach((d, i) => { gl.bindBuffer(gl.ARRAY_BUFFER, GRIDS[i].flex); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW); });
    const [sun, toSun] = sunFor(cam.half);
    gl.useProgram(prog); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.uniformMatrix4fv(at.view, false, cam.view); gl.uniformMatrix4fv(at.sun, false, sun); gl.uniform3fv(at.eye, cam.eye); gl.uniform3fv(at.toSun, toSun); gl.uniform1f(at.time, opt.calm ? 0 : t); gl.uniform1f(at.night, opt.night ? 1 : 0); gl.uniform1i(at.shade, 0); gl.uniform1i(at.pose, 1); gl.uniform1i(at.dark, 0); gl.uniform1i(at.ask, 0); gl.uniform1f(at.spread, .010);
    gl.activeTexture(gl.TEXTURE0);
  }
  const pieces = (parts, blend) => { [1, 0].forEach((i) => { const d = i ? parts.tiny : parts.big; gl.uniform1f(at.first, i ? parts.big.length / SIZE + 1 : 1); gl.bindVertexArray(GRIDS[i].vao); if (!i && blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gl.drawElementsInstanced(gl.TRIANGLES, GRIDS[i].count, gl.UNSIGNED_SHORT, 0, d.length / SIZE); gl.disable(gl.BLEND); }); };
  function draw(target, plants, opt = {}) {
    const w = target.width, h = target.height, bed = bedOf(plants); if (!w || !h || !plants.length) return;
    if (surface.width < w || surface.height < h) { surface.width = Math.max(surface.width, w); surface.height = Math.max(surface.height, h); }
    const parts = partsFor(target, plants), cam = camera(w, h, bed); if (opt.body) opt.body.wear(parts); load(target, parts, cam, w, h, opt);
    gl.bindTexture(gl.TEXTURE_2D, null); if (opt.shadow !== false || last !== target) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(at.dark, 1); pieces(parts, true); last = target; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, map); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1i(at.dark, 0); pieces(parts, true); mow(bed, cam, cam.half, opt);
    const pen = target.getContext('2d'); pen.clearRect(0, 0, w, h); pen.drawImage(surface, 0, surface.height - h, w, h, 0, 0, w, h);
  }
  // What is under this point of the picture? The piece, the stem it belongs to, and the exact place that was touched.
  function pick(target, plants, fx, fy, opt = {}) {
    const w = target.width, h = target.height, bed = bedOf(plants); if (!w || !h || !plants.length) return null;
    const parts = partsFor(target, plants), cam = camera(w, h, bed), half = NEAR >> 1; load(target, parts, cam, w, h, opt);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, spot); gl.viewport(half - Math.round(fx * w), half - Math.round((1 - fy) * h), w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1i(at.ask, 1); pieces(parts, false); gl.uniform1i(at.ask, 0);
    const px = new Uint8Array(NEAR * NEAR * 4); gl.readPixels(0, 0, NEAR, NEAR, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    let best = null, near = 1e9; const N = parts.big.length / SIZE;
    for (let y = 0; y < NEAR; y++) for (let x = 0; x < NEAR; x++) { const k = (y * NEAR + x) * 4, id = px[k] * 256 + px[k + 1] - 1, d = (x - half) ** 2 + (y - half) ** 2; if (id < 0 || d >= near) continue; const tiny = id >= N, i = tiny ? id - N : id, sh = (tiny ? parts.tiny : parts.big)[i * SIZE + 15]; if (sh < .5) continue; near = d; best = { tiny, i, shoot: Math.round(sh), z: (px[k + 2] * 256 + px[k + 3]) / 65535 * 4 - 2 }; }
    if (best) best.at = through(fx, fy, w / h, bed, best.z);
    return best;
  }
  const rotv = (w, p) => { const a = Math.hypot(...w); if (a < 1e-6) return p; const k = w.map((v) => v / a), c = Math.cos(a), s = Math.sin(a), x = cross(k, p), d = dot(k, p) * (1 - c); return p.map((v, i) => v * c + x[i] * s + k[i] * d); };
  // The place at depth z that sits under a point of the picture.
  function through(fx, fy, asp, bed, z) {
    const c = camera(asp * 100, 100, bed), zz = unit(sub(c.eye, c.aim)), xx = unit(cross([0, 1, 0], zz)), yy = cross(zz, xx), k = Math.tan(7.5 * D), dir = add(add(zz.map((v) => -v), xx, (fx * 2 - 1) * k * asp), yy, (1 - fy * 2) * k);
    return add(c.eye, dir, (z - c.eye[2]) / dir[2]);
  }
  // A point on the picture (0 to 1 across and down) as a place in the garden.
  const place = (fx, fy, asp, plants) => { const c = camera(asp * 100, 100, bedOf(plants)); return [(fx - .5) * 2 * c.half, c.aim[1] + (.5 - fy) * c.tall]; };

  // How each kind of plant feels: how easily it bends, how fast it swings, how quickly it settles, how soft its petals are.
  const FEEL = { peony: [.95, 6.4, .15, 1], sunflower: [.85, 5.4, .13, .75], tulip: [1.2, 8.2, .17, .7], rose: [.8, 7.2, .16, .85], daisy: [1.35, 10, .13, 1], dahlia: [.8, 6.4, .15, .9], lavender: [1.6, 9.2, .11, .5], poppy: [1.15, 7.4, .13, .72], fern: [1.6, 6, .16, .7], hydrangea: [.9, 5.6, .16, .7] };
  const CLUMP = { lavender: 1, fern: 1 };
  // The moving body of one garden: springs for every stem, flower, petal and leaf.
  function body() {
    let parts = null, S = [], hold = null, flex = [new Map(), new Map()];
    const zero = () => [0, 0, 0], up = (d) => [d[2], 0, -d[0]];                                // leaning toward d, as a turn
    const fresh = () => ({ b: zero(), bv: zero(), n: zero(), nv: zero(), tb: zero(), tn: zero(), grip: 0 });
    // Works out where each petal and leaf sits and which way it can fold. Only needed once somebody touches the garden.
    function feel() {
      if (parts.feel) return parts.feel;
      const by = parts.shoots.map(() => ({ list: [], mid: zero(), size: .05 }));
      [parts.big, parts.tiny].forEach((d, tiny) => { for (let i = 0; i < d.length / SIZE; i++) {
        const k = i * SIZE, kind = d[k + 3], sh = Math.round(d[k + 15]); if (kind === 3 || kind > 5 || !sh) continue;
        const az = d[k], a = d[k + 4], b = Math.abs(d[k + 5]) < 1e-3 ? 1e-3 : d[k + 5], L = d[k + 6], o = [d[k + 12], d[k + 13], d[k + 14]], q = [d[k + 16], d[k + 17], d[k + 18], d[k + 19]], rad = [Math.cos(az), 0, Math.sin(az)];
        const spotAt = (v) => { const ph = a + b * v, mx = (Math.cos(a) - Math.cos(ph)) / b * L, my = (Math.sin(ph) - Math.sin(a)) / b * L; return add(o, turn(q, [rad[0] * (d[k + 1] + mx), d[k + 2] + my, rad[2] * (d[k + 1] + mx)])); };
        const lean = a + b * .4, e = turn(q, [rad[0] * Math.cos(lean), -Math.sin(lean), rad[2] * Math.cos(lean)]);
        by[sh].list.push({ tiny, i, kind, p0: spotAt(.1), p1: spotAt(.95), e, on: (tiny ? parts.tinyX : parts.bigX)[i * 3 + 2], head: (tiny ? parts.tinyX : parts.bigX)[i * 3 + 2] > .9985, L, w: Math.min(kind > 3 ? .03 : d[k + 7] * (kind === 2 ? .55 : .7), .12) });
      } });
      by.forEach((s, i) => { const T = parts.shoots[i].top, h = s.list.filter((r) => r.head); if (!h.length) return; s.mid = h.reduce((t, r) => add(t, r.p1), zero()).map((v) => v / h.length); s.size = Math.max(.05, ...h.map((r) => Math.hypot(...sub(r.p1, s.mid)))); s.arm = Math.max(.05, Math.hypot(...sub(s.mid, T)) + s.size * .6); });
      return (parts.feel = by);
    }
    const len = (i) => Math.max(.12, Math.hypot(...sub(parts.shoots[i].top, parts.shoots[i].foot)));
    const soft = (v, max) => { const l = Math.hypot(...v); return l < 1e-6 ? v : v.map((x) => x / l * max * Math.tanh(l / max)); };
    const bendOf = (r, to) => { const m = r.tiny, f = flex[m]; let s = f.get(r.i); if (!s) { s = { x: 0, v: 0, to: 0, r, sh: 0 }; f.set(r.i, s); } if (to != null) { s.to = s.to0 = to; } return s; };
    const self = {
      get shoots() { return S; },
      wear(p) { if (p === parts) return; const same = parts && p.big.length === parts.big.length && p.tiny.length === parts.tiny.length; parts = p; if (S.length !== p.shoots.length) { S = p.shoots.map(fresh); hold = null; } if (same) { const by = flex[0].size + flex[1].size ? feel() : null; if (by) by.forEach((s) => s.list.forEach((r) => { const f = flex[r.tiny].get(r.i); if (f) f.r = r; })); } else flex = [new Map(), new Map()]; self.show(); },
      show() { if (!parts) return; flex.forEach((f, m) => { const d = m ? parts.tinyX : parts.bigX; f.forEach((s, i) => { d[i * 3] = s.x; }); }); },
      // A finger rests on the plant at one place and pushes in.
      press(hit, from = [0, 0]) {
        if (!parts || !hit) return; S.forEach((s) => { if (s.grip) { s.grip = 0; s.tb = zero(); s.tn = zero(); } }); flex.forEach((f) => f.forEach((x) => { x.to = x.to0 = 0; })); const by = feel(), sh = hit.shoot, me = parts.shoots[sh], s = S[sh], g = by[sh], [give, , , petal] = FEEL[me.species], H = hit.at, X = hit.tiny ? parts.tinyX : parts.bigX, kind = hit.stem ? 3 : (hit.tiny ? parts.tiny : parts.big)[hit.i * SIZE + 3], on = hit.stem ? 0 : X[hit.i * 3 + 2], head = on > .9985 && kind !== 3;
        const small = Math.min(1, .45 + len(sh) * .6); let F, b, n = zero(), leaf = kind === 2 && !head && !CLUMP[me.species];
        if (head) {
          const l = sub(g.mid, H).map((v) => v / g.size); F = unit([Math.max(-1, Math.min(1, l[0])) * 1.15 + from[0] * .35, Math.max(-1, Math.min(1, l[1])) * .30 - .22, -.72]);
          b = up([F[0], 0, F[2] * .8]).map((v) => v * .27 * give); n = soft(cross(sub(H, me.top), F).map((v) => v / g.arm * .36 * Math.sqrt(give)), .34);
        } else {
          const f = Math.max(0, Math.min(1, kind === 3 ? (H[1] - me.foot[1]) / Math.max(.05, me.top[1] - me.foot[1]) : on)), axis = me.foot[0] + (me.top[0] - me.foot[0]) * f, raw = (axis - H[0]) * 30 + from[0], side = leaf ? 0 : (raw < 0 ? -1 : 1) * Math.max(.7, Math.min(1, Math.abs(raw)));
          F = unit([side, leaf ? -.8 : -.05, -.5]); b = up([F[0], 0, F[2]]).map((v) => v * give * (leaf ? .04 : .08 + .20 * f));
        }
        b = b.map((v) => v * small); s.tb = b; s.tn = n; s.grip = 1; // How far up the stem the hand is, so the held place keeps up with it.
        const s0 = head ? 1 : Math.max(.12, Math.min(1, (H[1] - me.foot[1]) / Math.max(.05, me.top[1] - me.foot[1]))), reach = Math.max(.16, Math.hypot(...sub(head ? g.mid : H, me.foot)) * (s0 - s0 * s0 / 3));
        hold = { sh, b, n, H, leaf, head, reach, give, mates: [], age: 0, let: false };
        if (me.parent > 0) { const q = S[me.parent]; q.bv = q.bv.map((v, i) => v + b[i] * 2.2); }
        // The petals and leaves under the finger fold away from it. The ones beside it move less.
        const push = head ? unit([F[0] * .5, F[1] * .4, -1]) : F;
        by.forEach((o, i) => { if (parts.shoots[i].plant !== me.plant) return; o.list.forEach((r) => {
          const line = sub(r.p1, r.p0), ll = dot(line, line) || 1e-6, u = Math.max(0, Math.min(1, dot(sub(H, r.p0), line) / ll)), d = sub(add(r.p0, line, u), H), hitMe = r.tiny === (hit.tiny ? 1 : 0) && r.i === hit.i, near = hitMe ? 1 : Math.exp(-(d[0] * d[0] + d[1] * d[1] + d[2] * d[2] * .35) / (r.kind === 2 ? .004 : .0085)) * (i === sh ? .85 : .5);
          if (near < .03) return; const f = bendOf(r, near * (.4 + .6 * u) * Math.max(-1, Math.min(1, dot(push, r.e) * 1.25)) * (r.kind === 2 ? .85 : r.kind > 3 ? .5 : .95 * petal)); f.sh = i; f.near = near;
        }); });
        // The rest of the same plant feels it through the base.
        parts.shoots.forEach((o, i) => { if (!i || i === sh || i === me.parent) return; const d = Math.hypot(o.top[0] - me.top[0], o.top[1] - me.top[1]), k = (o.plant === me.plant ? 1.1 : .5) * Math.exp(-d / .28); if (o.plant === me.plant && CLUMP[me.species]) { const k = .85 * Math.exp(-d / .42); S[i].tb = b.map((v) => v * k); S[i].grip = 1; hold.mates.push([i, k]); } else if (k > .02) S[i].bv = S[i].bv.map((v, j) => v + b[j] * k); });
      },
      // The finger moves while it holds: the flower comes along, up to a point.
      drag(dx, dy) {
        if (!hold || hold.let) return; const s = S[hold.sh], l = hold.reach, far = Math.min(1, Math.hypot(dx, dy) / .16), poke = 1 - far, side = dx / l, low = Math.max(0, -dy / l - side * side / 2);
        // Down brings the flower down and toward you: a stem has to lean to get lower. Up can only straighten it and tip it back a little.
        const front = dy < 0 ? Math.sqrt(.029 + 2 * low) - .17 : -Math.min(.16, dy / l * .55), max = .62 + .40 * Math.min(1.4, hold.give), part = hold.leaf ? .35 : 1;
        const lean = soft([side * part, 0, front * part], max); s.tb = up(lean).map((v, i) => v + hold.b[i] * poke); s.grip = 1 + far;
        s.tn = [hold.n[0] * poke - lean[2] * .30, hold.n[1] * poke + lean[0] * .25, hold.n[2] * poke + lean[0] * .35];
        flex.forEach((f) => f.forEach((x) => { if (x.to0) x.to = hold.leaf ? Math.max(-.9, Math.min(1, x.to0 * poke - dy / Math.max(.1, x.r.L) * 1.6 * x.near)) || 1e-4 : x.to0 * (1 - .65 * far); }));
        hold.mates.forEach(([i, k]) => { S[i].tb = s.tb.map((v) => v * k); });
      },
      release() { if (hold) hold.let = true; },
      // Which piece is under the pointer. ray(z) is where the pointer passes at depth z.
      under(ray, slack = .02) {
        if (!parts) return null; const by = feel(); let best = null;
        by.forEach((g, i) => {
          if (!i) return; const o = parts.shoots[i], s = S[i], moved = (p, k) => { const r = sub(p, o.foot); return add(o.foot, rotv(s.b.map((v) => v * (k - k * k / 3)), r)); };
          const seg = (p, q, w, id) => { const m = (p[2] + q[2]) / 2, at = ray(m), d = [q[0] - p[0], q[1] - p[1]], l = d[0] * d[0] + d[1] * d[1] || 1e-6, u = Math.max(0, Math.min(1, ((at[0] - p[0]) * d[0] + (at[1] - p[1]) * d[1]) / l)), far = Math.hypot(at[0] - p[0] - d[0] * u, at[1] - p[1] - d[1] * u) - w; if (far > slack) return; const score = m - Math.max(0, far) * 20; if (!best || score > best.score) best = { ...id, shoot: i, score, z: m, at: ray(p[2] + (q[2] - p[2]) * u) }; };
          for (let k = 0; k < 4; k++) seg(moved(add(o.foot, sub(o.top, o.foot), k / 4), k / 4), moved(add(o.foot, sub(o.top, o.foot), (k + 1) / 4), (k + 1) / 4), .012, { stem: true });
          g.list.forEach((r) => seg(moved(r.p0, r.on), moved(r.p1, r.on), r.w, { tiny: !!r.tiny, i: r.i }));
        });
        return best;
      },
      // The pointer brushes past without pressing.
      brush(p, d) {
        if (!parts) return; const by = feel();
        parts.shoots.forEach((o, i) => { if (!i) return; const g = by[i], w = g.arm ? g.mid : o.top, r = g.arm ? g.size : .06, at = p(w[2]), q = Math.hypot(at[0] - w[0], at[1] - w[1]) / (r + .03); if (q > 1) return; const k = (1 - q * q) * FEEL[o.species][0] * .55, t = up([d[0] / r, 0, -Math.abs(d[1]) / r * .3]), s = S[i]; s.bv = soft(add(s.bv, t, k), 1.5); s.nv = soft(add(s.nv, t, k * .8), 2); });
      },
      sway(plant, k) { if (parts) parts.shoots.forEach((o, i) => { if (o.plant === plant) { S[i].bv[2] -= k * FEEL[o.species][0] * (1 + .25 * Math.sin(i * 2.1)); } }); },
      get busy() { return !!hold || S.some((s) => Math.abs(s.b[0]) + Math.abs(s.b[2]) + (Math.abs(s.bv[0]) + Math.abs(s.bv[2])) * .15 + (Math.abs(s.n[0]) + Math.abs(s.n[1]) + Math.abs(s.n[2])) * .5 > .0025) || flex.some((f) => f.size); },
      step(dt) {
        if (!parts || !self.busy) return; const by = feel(), N = Math.max(1, Math.ceil(dt / .0085)), h = dt / N;
        for (let c = 0; c < N; c++) {
          if (hold) { hold.age += h; if (hold.let && hold.age > .15) { S.forEach((s) => { if (s.grip) { s.grip = 0; s.tb = zero(); s.tn = zero(); } }); flex.forEach((f) => f.forEach((x) => { x.to = x.to0 = 0; })); hold = null; } }
          S.forEach((s, i) => {
            if (!i) return; const e = Math.abs(s.bv[0]) + Math.abs(s.bv[1]) + Math.abs(s.bv[2]) + Math.abs(s.b[0]) + Math.abs(s.b[2]) + Math.abs(s.nv[0]) + Math.abs(s.nv[1]) + Math.abs(s.nv[2]) + Math.abs(s.n[0]) + Math.abs(s.n[1]) + Math.abs(s.n[2]); if (e < 1e-4 && !s.grip) { s.acc = null; return; }
            const f = FEEL[parts.shoots[i].species], big = Math.hypot(s.b[0], s.b[2]), w = s.grip ? 13 + 8 * s.grip : f[1] * (1 + .10 * Math.sin(i * 5.3)), z = s.grip ? .85 : f[2] + big * .6, wn = s.grip ? 23 : f[1] * 2.1, zn = s.grip ? .8 : .12 + f[2] * 1.3, A = zero();
            for (let j = 0; j < 3; j++) { const ab = (s.tb[j] - s.b[j]) * w * w - 2 * z * w * s.bv[j], an = (s.tn[j] - s.n[j]) * wn * wn - 2 * zn * wn * s.nv[j] - (s.grip ? 0 : ab * .15); s.bv[j] += ab * h; s.b[j] += s.bv[j] * h; s.nv[j] += an * h; s.n[j] += s.nv[j] * h; A[j] = ab + an; }
            s.acc = A;
          });
          // A flower that is moved into another one pushes it aside.
          if (c === 0) { const head = (i) => { const o = parts.shoots[i], a = S[i].b, g = by[i]; return add(add(g.mid, sub(rotv(a.map((v) => v * .6667), sub(o.top, o.foot)), sub(o.top, o.foot))), sub(rotv(a, sub(g.mid, o.top)), sub(g.mid, o.top))); };
            S.forEach((s, i) => { if (!i || !by[i].arm || Math.abs(s.b[0]) + Math.abs(s.b[2]) < .05) return; const here = head(i); S.forEach((q, j) => { if (!j || j === i || !by[j].arm || q.grip) return; const rest = sub(by[j].mid, by[i].mid), d = sub(head(j), here), R = (by[i].size + by[j].size) * .8, far = Math.hypot(...d), was = Math.min(R, Math.hypot(...rest)); if (far >= was) return; const f = (was - far) / R, e = d.map((v) => v / Math.max(.05, far)), l = len(j); q.bv = soft(add(q.bv, up([e[0], 0, e[2]]), f * 46 * dt * FEEL[parts.shoots[j].species][0] / Math.max(.6, l)), 2.6); }); }); }
          // Petals and leaves trail behind the flower they grow on, then settle.
          if (c === 0) S.forEach((s, i) => { if (s.acc && Math.hypot(...s.acc) > 1.2) by[i].list.forEach((r) => { if (r.kind < 3) { bendOf(r).sh = i; } }); });
          flex.forEach((m) => m.forEach((x, id) => {
            const o = parts.shoots[x.sh], f = FEEL[o.species], held = x.to !== 0, big = x.r.kind === 2 ? 11 + 5 * ((id * 7) % 5) / 5 : (15 + 7 * ((id * 13) % 11) / 11) / Math.sqrt(f[3]), w = held ? 26 : big, z = held ? .85 : x.r.kind === 2 ? .17 : .20; let a = (x.to - x.x) * w * w - 2 * z * w * x.v;
            const A = S[x.sh].acc; if (A && !held) a -= Math.max(-8, Math.min(8, dot(cross(A, sub(x.r.p1, x.r.head ? o.top : o.foot)), x.r.e))) * .030 * w * w * (x.r.head ? 1 : .5) * f[3];
            x.v += a * h; x.x = Math.max(-1, Math.min(1, x.x + x.v * h)); if (!held && !hold && !S[x.sh].acc && Math.abs(x.x) + Math.abs(x.v) * .06 < .003) { m.delete(id); (x.r.tiny ? parts.tinyX : parts.bigX)[id * 3] = 0; }
          }));
        }
        self.show();
      },
    };
    return self;
  }
  // A living garden on one canvas: it grows to new scores, moves in the wind, and gives when it is touched.
  function live(canvas, opt = {}) {
    let plants = [], now = [], raf = 0, before = 0, seen = true, count = 0, scale = 1, slow = 0, off = false, grab = null, was = null; const feelIt = body();
    const still = !!opt.still, size = () => { const d = Math.min(window.devicePixelRatio || 1, 2) * scale, w = Math.max(32, Math.round(canvas.clientWidth * d)), h = Math.max(32, Math.round(canvas.clientHeight * d)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; } return false; };
    const today = () => Object.assign(plants.map((p, i) => ({ species: p.species, score: now[i] })), { deep: plants.deep }), look = (t) => ({ time: t, calm: still, night: opt.night && opt.night(), body: feelIt, brush: lawn });
    const paint = (t) => { size(); if (canvas.clientWidth < 10) return; draw(canvas, today(), { ...look(t), shadow: count++ % 2 === 0 }); };
    function step(ms) {
      raf = 0; if (off) return;
      const dt = Math.min((ms - (before || ms)) / 1000, .05), moving = now.some((n, i) => Math.abs(n - plants[i].score) > .02) || feelIt.busy || (mouse ? lawn[2] > .02 : lawn[2] > .05);
      if (!moving && ms - before < 30) { raf = requestAnimationFrame(step); return; }      // idle wind needs fewer frames
      if (before && ms - before > 45 && moving) { if (++slow > 20 && scale > .55) { scale *= .8; slow = 0; } }
      before = ms;
      now = now.map((n, i) => { const to = plants[i].score, d = to - n; return Math.abs(d) < .02 ? to : n + d * Math.min(1, dt * (opt.speed || 2.6)); });
      feelIt.step(dt); comb(dt); if (mouse && !grab && count % 6 === 0) point(); paint(ms / 1000); if (seen) raf = requestAnimationFrame(step);
    }
    const go = () => { if (!off && !raf && !still) { before = 0; raf = requestAnimationFrame(step); } };
    const where = (e) => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, b.width / b.height]; };
    // The hand is worked out again as the plants move, not only when the mouse does. It lets go a little later than it takes hold, so it never flickers at an edge.
    let mouse = null, asked = 0; const lawn = [0, 0, 0], comb = (dt) => { let on = 0, x = 0, z = 0; if (mouse) { const ray = rays(...mouse), a = ray(0), b = ray(1); z = (.05 - a[1]) / (b[1] - a[1]); if (z > -1 && z < .95) { on = 1; x = ray(z)[0]; } } if (on) { const k = lawn[2] < .02 ? 1 : Math.min(1, dt * 11); lawn[0] += (x - lawn[0]) * k; lawn[1] += (z - lawn[1]) * k; } lawn[2] += (on - lawn[2]) * Math.min(1, dt * (on ? 9 : 3)); }; const point = () => {
      if (!mouse || grab) return; if (feelIt.under(rays(...mouse), shown === 'grab' ? .03 : .015)) { hand('grab'); return; }
      const t = performance.now(); if (t - asked < 70) return; asked = t; hand(pick(canvas, today(), mouse[0], mouse[1], look(before / 1000)) ? 'grab' : 'default');      // the drawn picture has the last word
    };
    const down = (e) => {
      if (still || !plants.length || e.button > 0) return; const [fx, fy, asp] = where(e), ray = rays(fx, fy, asp), hit = pick(canvas, today(), fx, fy, look(before / 1000)) || feelIt.under(ray, .035); if (!hit) return;
      const v = was ? [Math.max(-1, Math.min(1, was.vx * 14)), 0] : [0, 0]; feelIt.press(hit, v); if (opt.touched) opt.touched(partsFor(canvas, today()).shoots[hit.shoot].plant); grab = { id: e.pointerId, z: hit.at[2], at: hit.at, asp };
      if (e.pointerType === 'mouse') { try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* fine without it */ } } hand('grabbing'); go();
    };
    const rays = (fx, fy, asp) => { const a = through(fx, fy, asp, bedOf(plants), 0), b = through(fx, fy, asp, bedOf(plants), 1); return (z) => [a[0] + (b[0] - a[0]) * z, a[1] + (b[1] - a[1]) * z, z]; };
    let shown = ''; const hand = (c) => { if (c !== shown) { shown = c; canvas.style.cursor = c; } };
    const move = (e) => {
      if (still || !plants.length) return; const [fx, fy, asp] = where(e), p = through(fx, fy, asp, bedOf(plants), grab ? grab.z : 0);
      if (grab && e.pointerId === grab.id) { feelIt.drag(p[0] - grab.at[0], p[1] - grab.at[1]); go(); return; }
      if (e.pointerType !== 'mouse') return; const d = was && e.timeStamp - was.t < 120 ? [p[0] - was.p[0], p[1] - was.p[1]] : [0, 0]; was = { p, t: e.timeStamp, vx: d[0] };
      mouse = [fx, fy, asp]; feelIt.brush(rays(fx, fy, asp), d); point(); go();
    };
    const done = (e) => { if (!grab || e.pointerId !== grab.id) return; grab = null; feelIt.release(); hand('grab'); if (e.pointerType === 'mouse') { const m = where(e); mouse = m[0] < 0 || m[0] > 1 || m[1] < 0 || m[1] > 1 ? null : m; } go(); }, out = () => { was = null; if (!grab) { mouse = null; hand('default'); } };
    const ears = { pointerdown: down, pointermove: move, pointerup: done, pointercancel: done, pointerleave: out }; Object.keys(ears).forEach((k) => canvas.addEventListener(k, ears[k]));
    const eye = 'IntersectionObserver' in window ? new IntersectionObserver((l) => { seen = l[l.length - 1].isIntersecting; if (seen) go(); }) : null; if (eye) eye.observe(canvas);
    const room = 'ResizeObserver' in window ? new ResizeObserver(() => { if (plants.length && (still || !raf)) paint(0); }) : null; if (room) room.observe(canvas);
    return {
      set(list, jump) { const same = plants.length === list.length; plants = list; now = list.map((p, i) => jump || still ? p.score : same && now[i] != null ? now[i] : (opt.from ?? 0)); if (still || !raf) paint(0); go(); },
      nudge(i, k = .5) { feelIt.sway(i, k); go(); },
      stop() { off = true; if (raf) cancelAnimationFrame(raf); if (eye) eye.disconnect(); if (room) room.disconnect(); Object.keys(ears).forEach((k) => canvas.removeEventListener(k, ears[k])); },
    };
  }
  return { draw, live, body, pick, through, growth, place, SPECIES, STEP, COLOR, BACK, room };
}
