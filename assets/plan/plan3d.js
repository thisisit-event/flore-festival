/* FLORE · plan du festival en 3D. Moteur WebGL 2 écrit pour FLORE, sans aucune bibliothèque.
   Lit la même donnée que le plan 2D (assets/data/plan.json) ; mètres du plan : x vers la droite, z = y du plan, y = hauteur.
   Rendu à la demande : une image par geste, jamais de boucle permanente. Ombres et occlusion calculées une seule fois. */
(function () {
  'use strict';
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Matrices (colonnes) ----------
  function mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
  function perspective(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function ortho(l, r, b, t, n, f) { const o = new Float32Array(16); o[0] = 2 / (r - l); o[5] = 2 / (t - b); o[10] = -2 / (f - n); o[12] = -(r + l) / (r - l); o[13] = -(t + b) / (t - b); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
  const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function regard(e, f, up) { const s = norm(cross(f, up)), u = cross(s, f), o = new Float32Array(16); o[0] = s[0]; o[4] = s[1]; o[8] = s[2]; o[1] = u[0]; o[5] = u[1]; o[9] = u[2]; o[2] = -f[0]; o[6] = -f[1]; o[10] = -f[2]; o[12] = -dot(s, e); o[13] = -dot(u, e); o[14] = dot(f, e); o[15] = 1; return o; }

  // ---------- Fabrique de volumes ----------
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  class Maille {
    constructor() { this.n = 0; this.cap = 4096; this.buf = new ArrayBuffer(this.cap * 24); this.f = new Float32Array(this.buf); this.i8 = new Int8Array(this.buf); this.u8 = new Uint8Array(this.buf); this.idx = []; this.g = 0; this.lum = 0; this.bri = 0; this.pile = null; }
    grandir() { this.cap *= 2; const b = new ArrayBuffer(this.cap * 24); new Uint8Array(b).set(this.u8); this.buf = b; this.f = new Float32Array(b); this.i8 = new Int8Array(b); this.u8 = new Uint8Array(b); }
    // Repère local : translation + rotation autour de la verticale
    repere(x, z, rot, y) { const a = (rot || 0) * PI / 180; this.pile = { x, z, y: y || 0, c: cos(a), s: sin(a) }; return this; }
    libre() { this.pile = null; return this; }
    som(p, n, c, o) {
      if (this.n >= this.cap) this.grandir();
      let x = p[0], y = p[1], z = p[2], nx = n[0], nz = n[2]; const t = this.pile;
      if (t) { const X = x * t.c - z * t.s + t.x, Z = x * t.s + z * t.c + t.z; const NX = nx * t.c - nz * t.s, NZ = nx * t.s + nz * t.c; x = X; z = Z; y += t.y; nx = NX; nz = NZ; }
      const k = this.n * 6, b = this.n * 24; this.f[k] = x; this.f[k + 1] = y; this.f[k + 2] = z;
      this.i8[b + 12] = nx * 127; this.i8[b + 13] = n[1] * 127; this.i8[b + 14] = nz * 127;
      this.u8[b + 16] = c[0]; this.u8[b + 17] = c[1]; this.u8[b + 18] = c[2]; this.u8[b + 19] = (o && o.a != null ? o.a : 1) * 255;
      this.u8[b + 20] = this.g; this.u8[b + 21] = (o && o.b != null ? o.b : this.bri) * 255; this.u8[b + 22] = (o && o.l != null ? o.l : this.lum) * 255; this.u8[b + 23] = (o && o.k) || 0;
      return this.n++;
    }
    quad(a, b, c, d, col, o) { const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])); const i = this.som(a, n, col, o); this.som(b, n, col, o); this.som(c, n, col, o); this.som(d, n, col, o); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
    tri(a, b, c, col, o) { const n = norm(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]])); const i = this.som(a, n, col, o); this.som(b, n, col, o); this.som(c, n, col, o); this.idx.push(i, i + 1, i + 2); return this; }
    // Aplat dont le bas s'assombrit : occlusion peinte dans les sommets
    fondu(a, b, c, d, col, k) { const n = this.n; this.quad(a, b, c, d, col); for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) this.u8[(n + i) * 24 + 16 + j] *= k; return this; }
    boite(x0, y0, z0, x1, y1, z1, col, o) {
      const c2 = o && o.cote ? o.cote : col;
      this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], col, o);
      if (!(o && o.fond === false)) this.quad([x0, y0, z1], [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], c2, o);
      this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c2, o); this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c2, o);
      this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c2, o); this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c2, o); return this;
    }
    // Poutre entre deux points, section l × h
    poutre(a, b, l, h, col, o) {
      const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let s = cross(d, [0, 1, 0]); s = Math.hypot(...s) < .01 ? [1, 0, 0] : norm(s); const u = cross(s, d);
      const P = (p, i, j) => [p[0] + s[0] * i * l / 2 + u[0] * j * h / 2, p[1] + s[1] * i * l / 2 + u[1] * j * h / 2, p[2] + s[2] * i * l / 2 + u[2] * j * h / 2];
      const A = [P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1)], B = [P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1)];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(A[j], A[i], B[i], B[j], col, o); }
      this.quad(A[0], A[1], A[2], A[3], col, o); this.quad(B[3], B[2], B[1], B[0], col, o); return this;
    }
    tour(x, z, r0, r1, y0, y1, n, col, o) {
      const base = [], haut = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; base.push([x + r0 * cos(a), y0, z + r0 * sin(a)]); haut.push([x + r1 * cos(a), y1, z + r1 * sin(a)]); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, na = [cos(i / n * 2 * PI), 0, sin(i / n * 2 * PI)], nb = [cos(j / n * 2 * PI), 0, sin(j / n * 2 * PI)]; const k = this.som(base[i], na, col, o); this.som(base[j], nb, col, o); this.som(haut[j], nb, col, o); this.som(haut[i], na, col, o); this.idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
      if (r1 > .001) { const k = this.som([x, y1, z], [0, 1, 0], col, o); for (let i = 0; i < n; i++) this.som(haut[i], [0, 1, 0], col, o); for (let i = 0; i < n; i++) this.idx.push(k, k + 1 + (i + 1) % n, k + 1 + i); }
      return this;
    }
    boule(x, y, z, r, col, ry, o) { const A = 8, B = 5; ry = ry || r; const k = this.n; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const t = j / B * PI, p = i / A * 2 * PI, nn = [sin(t) * cos(p), cos(t), sin(t) * sin(p)]; this.som([x + r * nn[0], y + ry * nn[1], z + r * nn[2]], nn, col, o); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = k + j * (A + 1) + i, b = a + A + 1; this.idx.push(a, a + 1, b + 1, a, b + 1, b); } return this; }
    // Pont ou tour en treillis carré : quatre membrures et des diagonales
    treillis(a, b, t, col, o) {
      const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let s = cross(d, [0, 1, 0]); s = Math.hypot(...s) < .01 ? [1, 0, 0] : norm(s); const u = cross(s, d), e = t / 2 - .025;
      const P = (k, i, j) => [a[0] + d[0] * k + s[0] * i * e + u[0] * j * e, a[1] + d[1] * k + s[1] * i * e + u[1] * j * e, a[2] + d[2] * k + s[2] * i * e + u[2] * j * e], C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      C.forEach(c => this.poutre(P(0, ...c), P(L, ...c), .05, .05, col, o));
      const pas = L / Math.max(1, Math.round(L / (t * 1.6)));
      for (let k = 0, q = 0; k < L - .01; k += pas, q++) for (let i = 0; i < 4; i++) { const c = C[i], e2 = C[(i + 1) % 4]; this.poutre(P(k, ...(q % 2 ? c : e2)), P(Math.min(L, k + pas), ...(q % 2 ? e2 : c)), .025, .025, col, o); }
      return this;
    }
    // Aplat au sol, contour quelconque (découpe en oreilles)
    aplat(pts, y, col, o) { let p = pts.slice(), S = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; S += a[0] * b[1] - b[0] * a[1]; }); if (S > 0) p.reverse();
      const k = this.n; p.forEach(q => this.som([q[0], y, q[1]], [0, 1, 0], col, o)); const V = p.map((_, i) => i); let garde = 999;
      const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      while (V.length > 2 && garde--) for (let i = 0; i < V.length; i++) { const a = V[(i + V.length - 1) % V.length], b = V[i], c = V[(i + 1) % V.length]; if (cr(p[a], p[b], p[c]) >= -1e-9 && V.length > 3) continue; if (V.some(q => q !== a && q !== b && q !== c && cr(p[a], p[b], p[q]) < -1e-9 && cr(p[b], p[c], p[q]) < -1e-9 && cr(p[c], p[a], p[q]) < -1e-9)) continue; this.idx.push(k + a, k + b, k + c); V.splice(i, 1); break; }
      return this; }
  }

  // ---------- Programmes ----------
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC; layout(location=3) in vec4 aA;
  uniform mat4 uVP, uOmb; uniform sampler2D uEtat; uniform float uMir;
  out vec3 vP; out vec3 vN; out vec4 vC; out vec4 vO; out float vB, vL; flat out vec4 vE; flat out float vK;
  void main(){ vP=aP; vN=aN; vC=aC; vB=aA.y; vL=aA.z; vK=floor(aA.w*255.+.5); vE=texelFetch(uEtat, ivec2(int(aA.x*255.+.5),0),0); vO=uOmb*vec4(aP,1.); vec3 p=aP; if(uMir>.5) p.y=-p.y; gl_Position=uVP*vec4(p,1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vP; in vec3 vN; in vec4 vC; in vec4 vO; in float vB, vL; flat in vec4 vE; flat in float vK;
  uniform vec3 uFond, uOeil, uSol, uCSol, uHaut, uBas, uBrume; uniform float uCoupe, uDedans, uLoin, uDens, uAlpha, uMir, uRefl, uNuit, uLampes, uExpo; uniform sampler2DShadow uTOmb; uniform sampler2D uTOcc, uTOcc2, uTRefl; uniform vec4 uBornes; uniform vec2 uEcran;
  uniform vec4 uPt[8]; uniform vec3 uPc[8]; uniform int uNp; out vec4 o;
  float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  vec3 tm(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
  void main(){
    if(uMir>.5 && vP.y<.03 || vP.y>uCoupe) discard;
    if(uAlpha<.999){ if(h2(floor(gl_FragCoord.xy))>uAlpha) discard; }
    vec3 N=normalize(vN), V=normalize(uOeil-vP); vec3 c=pow(vC.rgb,vec3(2.2)); float bri=vB;
    if(vK>.5&&vK<1.5){ float t=bruit(vP.xz*.55)*.5+bruit(vP.xz*2.3)*.3+bruit(vP.xz*9.)*.2; float px=length(fwidth(vP.xz)), m=mix(bruit(vP.xz*430.),.56,clamp(px*430.-.4,0.,1.))*.5+mix(bruit(vP.xz*170.),.56,clamp(px*170.-.4,0.,1.))*.5; c*=(.80+.42*t)*(1.+.62*uDedans*smoothstep(.9,.94,bri)*smoothstep(.5,.8,m)/(1.+length(uOeil-vP)*.5))*(1.-.36*uDedans*smoothstep(.7,.8,bri)); bri*=.75+.5*bruit(vP.xz*.8+7.); }
    if(vK>1.5&&vK<2.5){ float s=abs(fract((abs(N.y)>.5?vP.x:vP.y)*3.)-.5); c*=.90+.18*smoothstep(.05,.45,s); }
    if(vK>4.5&&vK<5.5){ float s=abs(fract(vP.z*2.6)-.5); c*=.72+.42*smoothstep(.08,.40,s); }
    if(vK>2.5&&vK<3.5){ float f=bruit(vec2(vP.x*3.+vP.z*.7,vP.y*14.)); c*=.86+.26*f; }
    vec2 uv=(vP.xz-uBornes.xy)/uBornes.zw; vec2 uo=vec2(uv.x,1.-uv.y); vec2 oc=vec2(texture(uTOcc,uo).r,texture(uTOcc2,uo).r);
    float occ=1.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.) occ=1.-.50*clamp((oc.r*8.-max(vP.y,0.))/1.1,0.,1.)-.34*clamp((oc.g*8.-max(vP.y,0.))/3.2,0.,1.);
    vec3 so=vO.xyz/vO.w*.5+.5; float om=1.; float ndl=max(dot(N,uSol),0.)*(1.-uDedans*(.45+.5*smoothstep(4.,6.5,vP.y)));
    if(so.x>0.&&so.x<1.&&so.y>0.&&so.y<1.&&so.z<1.&&vP.y<8.5){ float b=.00022+.0007*(1.-ndl); om=0.; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) om+=texture(uTOmb,vec3(so.xy+vec2(i,j)*1.3/2048.,so.z-b)); om/=9.; }
    vec3 amb=mix(uBas,uHaut,N.y*.5+.5)*occ; vec3 lum=amb+uCSol*ndl*om; vec3 sp=vec3(0.);
    for(int i=0;i<uNp;i++){ vec3 d=uPt[i].xyz-vP; float r=length(d), a=clamp(1.-r/uPt[i].w,0.,1.); a*=a; d/=r; lum+=uPc[i]*a*(max(dot(N,d),0.)*.8+.2); sp+=uPc[i]*a*pow(max(dot(N,normalize(d+V)),0.),40.)*bri; }
    vec3 H=normalize(uSol+V); sp+=uCSol*om*pow(max(dot(N,H),0.),mix(12.,90.,bri))*bri*.5;
    vec3 col=c*lum; float al=vC.a;
    if(uRefl>.5&&vK>.5&&vK<1.5&&N.y>.9){ vec2 e=gl_FragCoord.xy/uEcran; float fr=pow(1.-max(dot(N,V),0.),3.); float ond=(bruit(vP.xz*3.)-.5)*.006; vec3 rf=vec3(0.); for(int i=0;i<7;i++){ float t=(float(i)-3.); rf+=textureLod(uTRefl,vec2(e.x+ond+t*.0014,e.y+t*.010*(1.+2.*fr)),1.7+abs(t)*.35+2.2*fr).rgb; } rf/=7.; col=mix(col,rf,clamp(.05+.46*fr,0.,.46)*bri); }
    else if(vK>.5&&vK<1.5&&N.y>.9){ float fr=pow(1.-max(dot(N,V),0.),4.); col=mix(col,uHaut*.8,.35*fr*bri); }
    col+=sp; col=mix(col,c*mix(1.2,2.6,uNuit)+c*c*.8,vL);
    if(vK>3.5&&vK<4.5) col=mix(col,c*uLampes,.9);
    col=mix(col,mix(uBrume,vec3(dot(col,vec3(.3,.5,.2))),.35),vE.r*.80); col=mix(col,col*1.3+vec3(.026,.028,.012),vE.g);
    float dist=length(uOeil-vP), br=1.-exp(-max(0.,dist-uLoin)*uDens); col=mix(col,uBrume,br);
    col*=uExpo; float lx=max(max(col.r,col.g),max(col.b,1e-4)); vec3 tn=col*(tm(vec3(lx)).r/lx); col=mix(tn,tm(col),.35); col=pow(clamp(col,0.,1.),vec3(1./2.2));
    col+=(h2(gl_FragCoord.xy+.37)-.5)*.022; if(vK>5.5&&vK<6.5) col=uFond*mix(1.,occ,.45)+(h2(gl_FragCoord.xy+.37)-.5)*.022; o=vec4(col,al);
  }`;
  const VS0 = `#version 300 es
  layout(location=0) in vec3 aP; uniform mat4 uVP; out float vH; void main(){ vH=aP.y; gl_Position=uVP*vec4(aP,1.); }`;
  const FS0 = `#version 300 es
  precision highp float; in float vH; uniform float uHm; out vec4 o; void main(){ if(vH>uHm) discard; o=vec4(clamp(vH/8.,0.,1.)); }`;
  const VSE = `#version 300 es
  out vec2 u; void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); u=p; gl_Position=vec4(p*2.-1.,.99999,1.); }`;
  const FSB = `#version 300 es
  precision highp float; in vec2 u; uniform sampler2D uT; uniform vec2 uD; out vec4 o; void main(){ vec4 s=vec4(0.); float w=0.; for(int i=-8;i<=8;i++){ float g=exp(-float(i*i)/26.); s+=texture(uT,u+uD*float(i))*g; w+=g; } o=s/w; }`;
  const FSC = `#version 300 es
  precision highp float; in vec2 u; uniform vec3 uA,uB; uniform float uHz; out vec4 o; float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } void main(){ float t=smoothstep(uHz-.05,uHz+.75,u.y); vec3 c=mix(uB,uA,t); o=vec4(c+(h2(gl_FragCoord.xy)-.5)*.022,1.); }`;

  // ---------- Ainterexpo : cotes communes ----------
  // Halls : 44,8 × 62,8 m, six arcs en lamellé-collé tous les 9 m. Profil relevé sur photo : 12,3 m sous l'arc au centre, 7,7 m à 20 m de l'axe.
  const PROFIL = [[0, 12.3], [5, 12.05], [10, 11.3], [14.5, 10.15], [17.3, 9.15], [18.8, 8.5], [20.2, 7.65], [21.3, 6.6], [22.1, 5.5], [22.55, 4.3]];
  const EPA = .75, H_MUR = 4.2;
  function sousArc(u) { u = Math.abs(u); for (let i = 1; i < PROFIL.length; i++) if (u <= PROFIL[i][0]) { const a = PROFIL[i - 1], b = PROFIL[i], t = (u - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * t; } return 4.3; }
  const TOIT = { A: { R: 62.7, H: 13.35 }, B: { R: 51.9, H: 13.35 } };
  const sousToit = (h, u) => TOIT[h].H - (TOIT[h].R - Math.sqrt(TOIT[h].R * TOIT[h].R - u * u));
  // Teintes relevées sur les photos : charpente noire au Hall A, bois brun et murs blancs au Hall B
  const TEINTES = {
    A: { sol: '#77706A', mur: '#56544E', haut: '#1F1F22', bardage: '#2A2A2D', arc: '#3A3E45', panne: '#1E1F22', toit: '#3A3C42', montant: '#1B1B1D', porte: '#3B3D40' },
    B: { sol: '#5C5D63', mur: '#EDEBE5', haut: '#7E7B76', bardage: '#CFCFCA', arc: '#5A3E2F', panne: '#54433A', toit: '#A3A29C', montant: '#55402F', porte: '#7C8084' }
  };
  const FL = { bleu: '#4DA9DF', bleuF: '#2E7FB8', pale: '#E7F4FB', jardin: '#92A824', citron: '#DAEF52', or: '#F4EE34', rose: '#F2A7BB', rosee: '#F6C9D5', violet: '#5C4E92', nuit: '#0E1E3D', crepuscule: '#27336A', marine: '#0B1832', corail: '#FF8B5E', blanc: '#FFFFFF', creme: '#FFF7EA' };
  const C = {}; Object.keys(FL).forEach(k => C[k] = hex(FL[k]));
  const BOIS = hex('#C99B66'), BOISF = hex('#8A6237'), ALU = hex('#C9CDD3'), NOIR = hex('#17181C'), GRIS = hex('#8C939C'), SIEGE = hex('#3A74B4'), VERT = hex('#5E8F3A'), VERTF = hex('#3F6B2C');
  let hasard = 7; const alea = () => { hasard = (hasard * 16807) % 2147483647; return hasard / 2147483647; };

  // ---------- Le bâtiment ----------
  function hall(M, h, portes, colles) {
    const [x, z, w, d] = h.r, T = TEINTES[h.id], cx = x + w / 2, x1 = x + w, z1 = z + d, S = M.sol, W = M.murs, col = k => hex(T[k]);
    S.bri = h.id === 'A' ? .85 : .95; S.quad([x, 0, z], [x, 0, z1], [x1, 0, z1], [x1, 0, z], col('sol'), { k: 1 }); S.bri = 0;
    // Murs maçonnés, vus de l'intérieur seulement : ceux que la caméra a devant elle s'effacent
    const mur = (a, b, y0, y1, c, o) => W.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], c, o);
    [[[x1, z], [x, z]], [[x, z1], [x1, z1]], [[x, z], [x, z1]], [[x1, z1], [x1, z]]].forEach(p => mur(p[0], p[1], 0, H_MUR, col('mur')));
    // Portes : e = est, o = ouest, s = sud ; intervalles en mètres du plan
    const P = (portes || {})[h.id] || {}, Hp = 2.3, cp = col('porte');
    (P.o || []).forEach(p => W.boite(x, 0, p[0], x + .06, Hp, p[1], cp)); (P.e || []).forEach(p => W.boite(x1 - .06, 0, p[0], x1, Hp, p[1], cp)); (P.s || []).forEach(p => W.boite(p[0], 0, z1 - .06, p[1], Hp, z1, cp));
    // Pied de mur : le contour du hall reste lisible quand le mur est effacé
    const soc = hex(h.id === 'A' ? '#4A4B52' : '#D9D6CE'), e = .3, K = M.socle; const bord = X => (colles || []).some(b => b[0] - .5 < X && b[2] + .5 > X) ? 0 : e; K.boite(x - bord(x), -.3, z - e, x1 + bord(x1), .16, z, soc); K.boite(x - bord(x), -.3, z1, x1 + bord(x1), .16, z1 + e, soc); // le soubassement s'arrête là où le hall d'accueil et les toilettes sont collés au mur
    [[x - e, x, x], [x1, x1 + e, x1]].forEach(c => { const t = (colles || []).filter(b => b[0] - .5 < c[2] && b[2] + .5 > c[2]), a = t.length ? Math.max(z, Math.min(...t.map(b => b[1]))) : z1, b = t.length ? Math.max(...t.map(q => q[3])) : z1; if (a > z) K.boite(c[0], -.3, z, c[1], .16, a, soc); if (b < z1) K.boite(c[0], -.3, b, c[1], .16, z1, soc); });
    // Tête de mur, bardage en retrait et bracons
    [[x, -1], [x1, 1]].forEach(([mx, s]) => {
      const r = mx + s * .9, a = s < 0 ? r : mx, b = s < 0 ? mx : r; W.quad([a, H_MUR, z], [a, H_MUR, z1], [b, H_MUR, z1], [b, H_MUR, z], col('mur'));
      const ht = sousToit(h.id, w / 2 + .9); s < 0 ? mur([r, z], [r, z1], H_MUR, ht, col('haut'), { k: 2 }) : mur([r, z1], [r, z], H_MUR, ht, col('haut'), { k: 2 });
      for (let k = 0; k < 7; k++) { const zz = z + 4.5 + k * 8.97, hx = mx - s * 1.6, hy = sousToit(h.id, w / 2 - 1.6) - .35; [-2.4, 2.4].forEach(q => M.arcs.poutre([mx + s * .3, H_MUR, zz], [hx, hy, zz + q], .1, .16, col('panne'), { k: 3 })); }
    });
    for (let k = 1; k <= 6; k++) { const za = z + 8.97 * k - .08; (h.id === 'A' ? [[x, x + .1], [x1 - .1, x1]] : [[x, x + .3], [x1 - .3, x1]]).forEach(q => W.boite(q[0], 0, za - .22, q[1], H_MUR, za + .22, col('mur'), { fond: false })); }
    // Pignons : bardage, montants tous les 4 m, lisse à 7,6 m
    [[z, 1], [z1, -1]].forEach(([pz, s]) => {
      const N = 28, face = (a, b, a0, b0, a1, b1, zz, c, o) => s > 0 ? W.quad([cx + a, a0, zz], [cx + b, b0, zz], [cx + b, b1, zz], [cx + a, a1, zz], c, o) : W.quad([cx + b, b0, zz], [cx + a, a0, zz], [cx + a, a1, zz], [cx + b, b1, zz], c, o);
      const zf = pz + s * .03, ht = u => 2.92 + 1.28 * Math.pow(Math.abs(u) / 22.4, 5);
      for (let i = 0; i < N; i++) {
        const a = -w / 2 + i * w / N, b = a + w / N; { const k = (w + 1.8) / w, a2 = a * k, b2 = b * k; face(a2, b2, H_MUR, H_MUR, sousToit(h.id, a2), sousToit(h.id, b2), pz, col('bardage'), { k: 2 }); }
        if (h.id === 'B') { face(a, b, 0, 0, ht(a), ht(b), zf, hex('#B8242C')); if (ht((a + b) / 2) < H_MUR) face(a, b, ht(a), ht(b), H_MUR, H_MUR, zf, col('bardage'), { k: 2 }); }
      }
      const y0 = h.id === 'B' ? 2.95 : H_MUR, zA = s > 0 ? pz : pz - .22, zB = s > 0 ? pz + .22 : pz;
      for (let u = -20; u <= 20.1; u += 4) (Math.abs(u) < 1 ? [-2.25, 2.25] : [u]).forEach(q => W.boite(cx + q - .1, Math.abs(q) < 3 ? 0 : y0, zA, cx + q + .1, sousToit(h.id, q) - .1, zB, col('montant'), { k: 3 }));
      W.boite(x + .3, 7.5, s > 0 ? pz : pz - .12, x1 - .3, 7.66, s > 0 ? pz + .12 : pz, col('montant'));
      if (s > 0) { W.boite(cx - 2.1, 0, pz, cx - .02, 4.5, pz + .1, cp); W.boite(cx + .02, 0, pz, cx + 2.1, 4.5, pz + .1, cp); }
    });
    // Arcs, pannes, contreventements
    const A = M.arcs, ca = col('arc'), n = 13, us = []; for (let i = -n; i <= n; i++) { const t = i / n; us.push(Math.sign(t) * 22.5 * (1 - Math.pow(1 - Math.abs(t), 1.35))); }
    const intra = us.map(u => [u, u === 22.5 || u === -22.5 ? H_MUR : sousArc(u)]), extra = intra.map((q, i) => { const g = intra[Math.max(0, i - 1)], d = intra[Math.min(intra.length - 1, i + 1)], t = [d[0] - g[0], d[1] - g[1]], L = Math.hypot(...t), e = EPA + Math.max(0, Math.abs(q[0]) - 10) * .025; return [clamp(q[0] - t[1] / L * e, -23.3, 23.3), Math.min(q[1] + t[0] / L * e, sousToit(h.id, Math.min(23.3, Math.abs(q[0]))) - .06)]; });
    for (let k = 1; k <= 6; k++) { const za = z + 8.97 * k - .08, l = .13, o = { k: 3 }; for (let i = 0; i < us.length - 1; i++) { const a = [cx + intra[i][0], intra[i][1]], b = [cx + intra[i + 1][0], intra[i + 1][1]], c = [cx + extra[i + 1][0], extra[i + 1][1]], e = [cx + extra[i][0], extra[i][1]], f = za + l, g = za - l;
      A.quad([...a, f], [...b, f], [...c, f], [...e, f], ca, o); A.quad([...b, g], [...a, g], [...e, g], [...c, g], ca, o); A.quad([...a, g], [...b, g], [...b, f], [...a, f], ca, o); A.quad([...e, f], [...c, f], [...c, g], [...e, g], ca, o); } }
    [1, 5].forEach(k => [[-15, -8], [-8, 0], [0, 8], [8, 15]].forEach(([a, b]) => { const za = z + 8.97 * k, zb = za + 8.97, ya = sousToit(h.id, a) - .45, yb = sousToit(h.id, b) - .45; A.poutre([cx + a, ya, za], [cx + b, yb, zb], .1, .14, col('panne')); A.poutre([cx + b, yb, za], [cx + a, ya, zb], .1, .14, col('panne')); }));
    const R = M.toit; for (let i = -23; i <= 23; i++) { const u = i * .94, y = sousToit(h.id, u), l = i % 2 ? .035 : .055, q = i % 2 ? .24 : .36; R.boite(cx + u - l, y - q, z, cx + u + l, y - .02, z1, col('panne'), { k: 3 }); }
    const N2 = 36, ct = col('toit'); for (let i = 0; i < N2; i++) { const a = -23.4 + i * 46.8 / N2, b = a + 46.8 / N2, ya = sousToit(h.id, a), yb = sousToit(h.id, b); R.quad([cx + a, ya, z], [cx + b, yb, z], [cx + b, yb, z1], [cx + a, ya, z1], ct, { k: 5 }); }
    // Hall B : écran de cantonnement clair au quatrième arc
    if (h.id === 'B') { const ze = z + 8.97 * 4 - .4, cc = hex('#B9B2A8'); for (let i = 0; i < 16; i++) { const a = -13 + i * 26 / 16, b = a + 26 / 16, q = [[cx + a, 10.45, ze], [cx + b, 10.45, ze], [cx + b, sousArc(b) + .3, ze], [cx + a, sousArc(a) + .3, ze]]; R.quad(q[0], q[1], q[2], q[3], cc, { k: 2 }); R.quad(q[1], q[0], q[3], q[2], cc, { k: 2 }); } }
    // Luminaires suspendus : files relevées sur photo, un luminaire tous les 4,6 m
    const files = h.id === 'B' ? [[-20.4, 7.3], [-12.1, 10.2], [-3.3, 11.8], [4.5, 11.1], [12.4, 10.2], [20.4, 7.3]] : [[-19.7, 7.3], [-13, 10.2], [-5.7, 11.6], [.3, 12], [8.7, 11.1], [19.7, 7.3]];
    files.forEach(([u, y]) => { for (let zl = z + 3.4; zl < z1 - 2; zl += h.id === 'A' ? 5.7 : 4.6) { R.boite(cx + u - .18, y, zl - .6, cx + u + .18, y + .1, zl + .6, [90, 90, 92], { fond: false }); R.quad([cx + u - .16, y - .01, zl - .58], [cx + u + .16, y - .01, zl - .58], [cx + u + .16, y - .01, zl + .58], [cx + u - .16, y - .01, zl + .58], [255, 246, 226], { k: 4 }); } R.boite(cx + u - .02, y + .12, z + 1, cx + u + .02, y + .15, z1 - 1, [70, 70, 72]); });
  }
  // Hall d'accueil entre les deux halls : aucune photo de cet espace, teintes neutres
  function foyer(M, B, interne) {
    if (!B || !B.sol) return; const S = M.sol, W = M.murs, c = hex('#F1EEE6');
    S.bri = .35; S.aplat(B.sol, .004, hex('#CFC6B6'), { k: 1 }); S.bri = 0;
    let a = 0; B.sol.forEach((p, i) => { const q = B.sol[(i + 1) % B.sol.length]; a += p[0] * q[1] - q[0] * p[1]; }); const pts = a > 0 ? B.sol : B.sol.slice().reverse();
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L; const po = (B.portes || []).find(k => Math.abs(p[0] - q[0]) < .01 && Math.abs(k.x - p[0]) < .1 && (k.y - p[1]) * (k.y - q[1]) < 0), pan = (a, b, y0, y1) => W.quad([p[0] + (q[0] - p[0]) * a, y0, p[1] + (q[1] - p[1]) * a], [p[0] + (q[0] - p[0]) * b, y0, p[1] + (q[1] - p[1]) * b], [p[0] + (q[0] - p[0]) * b, y1, p[1] + (q[1] - p[1]) * b], [p[0] + (q[0] - p[0]) * a, y1, p[1] + (q[1] - p[1]) * a], c);
      if (po) { const f = (po.y - p[1]) / (q[1] - p[1]), g = 1.25 / L; pan(0, f - g, 0, 3.25); pan(f + g, 1, 0, 3.25); pan(f - g, f + g, 2.3, 3.25); if (p[1] < 39.9 || q[1] < 39.9) M.socle.boite(p[0] - .3, -.3, 26.7, p[0], .1, 39.7, hex('#D9D6CE')); return; } pan(0, 1, 0, 3.25); M.socle.poutre([p[0] + dz * .1, .05, p[1] - dx * .1], [q[0] + dz * .1, .05, q[1] - dx * .1], .2, .22, hex('#D9D6CE')); });
    // Entrée 2 : les deux doubles portes vitrées du sas, face ouest
    if (interne) [27.45, 29.7].forEach(y => { W.boite(49.76, 0, y, 49.82, 2.3, y + 1.75, hex('#A9CFE4'), { b: .6 }); W.boite(49.76, 0, y + .85, 49.84, 2.3, y + .9, hex('#6B7480')); });
    M.toit.aplat(B.sol, 3.25, hex('#EDEAE2')); for (let i = 0, I = M.toit.idx, a = I.length - (B.sol.length - 2) * 3; a < I.length; a += 3) { const t = I[a + 1]; I[a + 1] = I[a + 2]; I[a + 2] = t; } for (let i = 1; i <= B.sol.length; i++) M.toit.i8[(M.toit.n - i) * 24 + 13] = -127;
    for (let q = 0; q < 5; q++) M.toit.quad([52.4, 3.24, 28.8 + q * 6], [57.6, 3.24, 28.8 + q * 6], [57.6, 3.24, 29.1 + q * 6], [52.4, 3.24, 29.1 + q * 6], [255, 248, 232], { k: 4 });
    (B.portes || []).forEach(p => { const A = p.vers === 'A'; W.boite(p.x + (A ? .02 : -.1), 2.3, p.y - 1.5, p.x + (A ? .1 : -.02), 2.45, p.y + 1.5, C.citron); S.aplat([[p.x - 1, p.y - 1.25], [p.x + 1, p.y - 1.25], [p.x + 1, p.y + 1.25], [p.x - 1, p.y + 1.25]], .012, C.citron); });
  }

  // ---------- Mobilier ----------
  function chaise(m, x, z, rot, c) { m.repere(x, z, rot); m.boite(-.21, .42, -.2, .21, .47, .2, c); m.boite(-.21, .5, .17, .21, .86, .21, c); [[-.18, -.17], [.18, -.17], [-.18, .17], [.18, .17]].forEach(p => m.boite(p[0] - .014, 0, p[1] - .014, p[0] + .014, .42, p[1] + .014, GRIS, { fond: false })); m.libre(); }
  function nappe(m, x, z, w, d, rot, c, h) { h = h || .76; m.repere(x, z, rot); m.boite(-w / 2, .03, -d / 2, w / 2, h, d / 2, c, { cote: c.map(v => v * .92), fond: false }); m.libre(); }
  function plante(m, x, z, h) { m.tour(x, z, .24, .28, 0, .5, 10, hex('#3A3D44')); m.tour(x, z, .03, .02, .5, h * .6, 6, BOISF); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + .22 * alea(); m.boule(x + r * cos(a), h * .55 + alea() * h * .42, z + r * sin(a), .2 + .12 * alea(), i % 2 ? VERT : VERTF); } }
  const HAUTS = ['#2E7FB8', '#F2A7BB', '#DAEF52', '#F3F1EA', '#5C4E92', '#FF8B5E', '#27336A', '#B8C7D6', '#E9D8BE'].map(hex).map(c => c.map((v, i) => v * .62 + [214, 205, 196][i] * .38)), BASs = ['#27336A', '#3A3D44', '#E3DCCB', '#5B6B80'].map(hex), PEAUX = ['#E9BE9E', '#D8A07C', '#8E5A3C', '#F1CDB2'].map(hex), CHEV = ['#4A2F22', '#2A211D', '#A8703F', '#D9B26A'].map(hex);
  const au = l => l[Math.floor(alea() * l.length)];
  function personne(m, x, z, rot, assis, y) {
    const t = .92 + alea() * .14, c = au(HAUTS), b = au(BASs), k = au(PEAUX), v = au(CHEV); m.repere(x, z, rot, y);
    if (assis) { m.tour(0, 0, .15, .17, .46, 1.0, 8, c); m.boite(-.16, .42, -.45, .16, .56, .08, b); m.boite(-.15, 0, -.45, -.03, .45, -.33, b); m.boite(.03, 0, -.45, .15, .45, -.33, b); m.boule(0, 1.2, -.01, .1, k, .125); m.boule(0, 1.23, .03, .12, v, .135); m.libre(); return; }
    if (alea() < .4) { m.tour(0, 0, .2, .13, .42 * t, 1.0 * t, 9, c); m.tour(-.06, 0, .035, .045, 0, .45 * t, 6, k); m.tour(.06, 0, .035, .045, 0, .45 * t, 6, k); } else { m.tour(-.075, 0, .06, .08, 0, .85 * t, 6, b); m.tour(.075, 0, .06, .08, 0, .85 * t, 6, b); }
    m.tour(0, 0, .13, .17, .82 * t, 1.36 * t, 9, c); m.tour(0, 0, .17, .06, 1.36 * t, 1.43 * t, 9, c); m.poutre([-.2, 1.34 * t, 0], [-.24, .86 * t, -.06], .07, .07, c); m.poutre([.2, 1.34 * t, 0], [.24, .86 * t, -.06], .07, .07, c); m.boule(0, 1.55 * t, -.01, .1, k, .125); m.boule(0, 1.58 * t, .03, .12, v, .135); m.libre();
  }
  // Tente pliante blanche 3 × 3 du Jardin des Saveurs
  function tente(m, r, face, c) {
    const [x, z, w, d] = r, t = [250, 249, 245], h = 2.15, H = 2.45, F = 3.35, cx = x + w / 2, cz = z + d / 2, o = { b: .1 }, li = { l: .3 };
    [[x + .06, z + .06], [x + w - .06, z + .06], [x + .06, z + d - .06], [x + w - .06, z + d - .06]].forEach(p => m.boite(p[0] - .025, 0, p[1] - .025, p[0] + .025, H, p[1] + .025, ALU));
    const a = [x, H, z], b = [x + w, H, z], g = [x + w, H, z + d], f = [x, H, z + d], s = [cx, F, cz]; m.tri(b, a, s, t, o); m.tri(g, b, s, t, o); m.tri(f, g, s, t, o); m.tri(a, f, s, t, o); m.tri(a, b, s, t, li); m.tri(b, g, s, t, li); m.tri(g, f, s, t, li); m.tri(f, a, s, t, li);
    m.boite(x, h, z - .01, x + w, H, z + .01, t); m.boite(x, h, z + d - .01, x + w, H, z + d + .01, t); m.boite(x - .01, h, z, x + .01, H, z + d, t); m.boite(x + w - .01, h, z, x + w + .01, H, z + d, t);
    const S = face === 'droite' ? 1 : -1, mx = S > 0 ? x + w - .45 : x + .45, bx = S > 0 ? x + .5 : x + w - .5; nappe(m, mx, cz, .7, 2.6, 0, c, .9); nappe(m, bx, cz, .6, 1.8, 0, [236, 236, 232], .85);
    for (let i = 0; i < 4; i++) { const q = z + .5 + i * .62; m.tour(mx + S * .05, q, .13, .15, .9, .96 + .05 * (i % 2), 10, i % 2 ? hex('#F3E3C4') : hex('#E9EDF0')); }
  }
  // Table nappée de la Boutique et ses produits, emplacement 3 × 2 tracé au sol
  const PROD = ['#F2C9D3', '#FFFFFF', '#BFDDEE', '#F2C3A8', '#C99B66', '#EFE3C8', '#A79CC9', '#8A6237'].map(hex);
  function tableBoutique(m, r, face, c) {
    const [x, z, w, d] = r, H = face === 'haut' || face === 'bas', L = (H ? w : d) - .5, off = .5; let tx = x + w / 2, tz = z + d / 2;
    if (face === 'bas') tz = z + d - off; else if (face === 'haut') tz = z + off; else if (face === 'gauche') tx = x + off; else tx = x + w - off;
    nappe(m, tx, tz, H ? L : .75, H ? .75 : L, 0, c, .78);
    for (let i = 0; i < 13; i++) { const u = -L / 2 + .16 + i * (L - .32) / 12, v = i % 2 ? .14 : -.12, a = .06 + .05 * alea(), h = .08 + .16 * alea(), X = H ? tx + u : tx + v, Z = H ? tz + v : tz + u; i % 3 ? m.boite(X - a, .78, Z - a * .8, X + a, .78 + h, Z + a * .8, au(PROD), { fond: false }) : m.tour(X, Z, a * .7, a * .7, .78, .78 + h * .9, 8, au(PROD), { b: .4 }); }
    const s = [240, 240, 236], y = .014, e = .04, X1 = x + w - .03, Z1 = z + d - .03, X = x + .03, Z = z + .03; [[X, Z, X1, Z + e], [X, Z1 - e, X1, Z1], [X, Z, X + e, Z1], [X1 - e, Z, X1, Z1]].forEach(q => m.quad([q[0], y, q[1]], [q[0], y, q[3]], [q[2], y, q[3]], [q[2], y, q[1]], s));
  }
  function comptoir(m, x0, z0, x1, z1, c, h) { h = h || 1.05; m.boite(x0, 0, z0, x1, h, z1, c, { fond: false }); m.boite(x0 - .05, h, z0 - .05, x1 + .05, h + .06, z1 + .05, hex('#FBFBF7'), { b: .5 }); }
  function bouteilles(m, x, z, dx, dz, n, y) { const P = ['#4DA9DF', '#92A824', '#F2A7BB', '#FF8B5E', '#E7F4FB'].map(hex); for (let i = 0; i < n; i++) m.tour(x + dx * i, z + dz * i, .035, .03, y, y + .26, 6, P[i % 5], { b: .8 }); }
  // Tribune télescopique : 12 rangs de 0,90 m et 0,30 m de haut, puis 4 rangs fixes entre deux escaliers
  function tribune(m, r) {
    const [x, z, w, d] = r, al = [[4.22, 5.29], [12.38, 14.42], [22.97, 25.09], [32.12, 33.17]], n = 12, p = .9, y0 = .48, dy = .32, gr = hex('#4C565D'), cm = hex('#8F9BA3'), pied = hex('#2A2E33'), cs = hex('#D9DDDF');
    const sieges = (a, b, y, zz) => { const k = Math.max(1, Math.round((b - a) / .53)), q = (b - a) / k; for (let i = 0; i < k; i++) { const u = x + a + q * i + .045, v = u + q - .09, SC = SIEGE.map(c => c * (.86 + .2 * alea())); const B = .30, T = .86, za = zz + .42, zb = zz + .56, e = .13; m.fondu([u, y + B, za], [v, y + B, za], [v, y + T, zb], [u, y + T, zb], SC, .5); m.quad([u, y + T, zb], [v, y + T, zb], [v, y + T, zb + e], [u, y + T, zb + e], SC.map(c => Math.min(255, c * 1.25))); m.quad([v, y + B, za + e], [u, y + B, za + e], [u, y + T, zb + e], [v, y + T, zb + e], SIEGE); m.quad([u, y + B, za + e], [u, y + B, za], [u, y + T, zb], [u, y + T, zb + e], SIEGE.map(c => c * .55)); m.quad([v, y + B, za], [v, y + B, za + e], [v, y + T, zb + e], [v, y + T, zb], SIEGE.map(c => c * .55)); m.boite(u - .05, y, za + .02, u + .01, y + .5, za + .1, pied, { fond: false }); } };
    for (let i = 0; i < n; i++) { const y = y0 + i * dy, zz = z + i * p; m.boite(x, i ? y - dy : 0, zz, x + w, y, z + n * p, gr, { cote: gr, fond: false }); let a = 0; al.concat([[w, w]]).forEach(q => { sieges(a + .05, q[0] - .05, y, zz); a = q[1]; }); al.forEach(q => { if (i) m.boite(x + q[0] + .1, y - dy, zz - .32, x + q[1] - .1, y - dy / 2, zz, cm, { fond: false }); m.quad([x + q[0] + .1, y + .005, zz + .02], [x + q[0] + .1, y + .005, zz + .1], [x + q[1] - .1, y + .005, zz + .1], [x + q[1] - .1, y + .005, zz + .02], cs); }); }
    al.forEach(q => m.boite(x + q[0], 0, z - .42, x + q[1], .22, z - .02, hex('#A9B4BB'), { fond: false }));
    const h12 = y0 + 11 * dy, zf = z + n * p, xa = 6.26, xb = 30.78; for (let i = 0; i < 4; i++) { const y = h12 + (i + 1) * .39, zz = zf + i * 1.1; m.boite(x + xa, 0, zz, x + xb, y, z + d, gr, { fond: false }); sieges(xa + .3, xa + 11, y, zz); sieges(xa + 13, xb - .3, y, zz); }
    [[0, xa], [xb, w]].forEach(q => { for (let i = 0; i < 12; i++) m.boite(x + q[0], 0, zf + i * .36, x + q[1], h12 - i * .3, zf + (i + 1) * .36, hex('#7B858C'), { fond: false }); });
  }
  // Scène. S : plateau, ailes, tours, ponts, pendrillons, enceintes, projecteurs (mètres du plan)
  function scene(M, S) {
    const m = M.objets, noir = NOIR, h = S.h, pl = hex('#2B2A2B'), jupe = hex('#101114');
    S.plateaux.forEach(r => m.boite(r[0], 0, r[1], r[0] + r[2], h, r[1] + r[3], pl, { cote: jupe, fond: false, b: .25 }));
    (S.escaliers || []).forEach(e => { const [x, z, w, d, n, sens] = e; for (let i = 0; i < n; i++) { const y = h * (i + 1) / (n + 1); if (sens === 'x+' || sens === 'x-') { const q = w / n, a = sens === 'x+' ? x + q * i : x + w - q * (i + 1); m.boite(a, 0, z, a + q, y, z + d, hex('#3C3F46'), { fond: false }); } else { const q = d / n; m.boite(x, 0, z + d - q * (i + 1), x + w, y, z + d - q * i, hex('#3C3F46'), { fond: false }); } } });
    (S.rampes || []).forEach(e => { const [x, z, w, d] = e; m.quad([x, h, z], [x, h, z + d], [x + w, .02, z + d], [x + w, .02, z], hex('#4A4D55')); m.tri([x, 0, z + d], [x + w, .02, z + d], [x, h, z + d], jupe); m.tri([x + w, .02, z], [x, 0, z], [x, h, z], jupe); });
    (S.tours || []).forEach(t => { m.treillis([t[0], 0, t[1]], [t[0], t[2], t[1]], .29, ALU); m.boite(t[0] - .5, 0, t[1] - .5, t[0] + .5, .08, t[1] + .5, GRIS); });
    (S.ponts || []).forEach(p => m.treillis([p[0], p[2], p[1]], [p[3], p[2], p[4]], .29, ALU));
    // Pendrillons noirs plissés
    (S.voiles || []).forEach(v => { const [x0, z0, x1, z1, y0, y1] = v, L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / .18)), nx = -(z1 - z0) / L, nz = (x1 - x0) / L; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, oa = (i % 2) * .09, ob = ((i + 1) % 2) * .09; const A = [x0 + (x1 - x0) * a + nx * oa, z0 + (z1 - z0) * a + nz * oa], B = [x0 + (x1 - x0) * b + nx * ob, z0 + (z1 - z0) * b + nz * ob]; m.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], hex('#1A1B20')); m.quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], y1, A[1]], [B[0], y1, B[1]], hex('#141519')); } });
    // Enceintes : grappes suspendues, caissons de basse, retours
    (S.grappes || []).forEach(g => { const [x, z, y, n, sens] = g; for (let i = 0; i < n; i++) { const a = .06 + i * .16, yb = y - .42 * i, zb = z - .05 * i * i; m.boite(x - .38, yb - .38, zb - .25 - a * .3, x + .38, yb, zb + .28 - a * .3, noir); m.quad([x - .34, yb - .35, zb + .285 - a * .3], [x + .34, yb - .35, zb + .285 - a * .3], [x + .34, yb - .03, zb + .285 - a * .3], [x - .34, yb - .03, zb + .285 - a * .3], hex('#2A2C31')); } m.boite(x - .03, y, z - .03, x + .03, S.hPont || y + .4, z + .03, ALU); });
    (S.caissons || []).forEach(c => { m.boite(c[0], c[4] || 0, c[1], c[0] + c[2], (c[4] || 0) + (c[5] || .55), c[1] + c[3], noir); m.quad([c[0] + .05, (c[4] || 0) + .05, c[1] + c[3] + .005], [c[0] + c[2] - .05, (c[4] || 0) + .05, c[1] + c[3] + .005], [c[0] + c[2] - .05, (c[4] || 0) + (c[5] || .55) - .05, c[1] + c[3] + .005], [c[0] + .05, (c[4] || 0) + (c[5] || .55) - .05, c[1] + c[3] + .005], hex('#2A2C31')); });
    (S.retours || []).forEach(c => { const [x, z] = c; m.quad([x - .28, h, z - .02], [x - .28, h + .02, z + .3], [x + .28, h + .02, z + .3], [x + .28, h, z - .02], noir); m.boite(x - .28, h, z + .12, x + .28, h + .34, z + .34, noir); });
    // Projecteurs sous les ponts, faisceaux le soir
    (S.projecteurs || []).forEach((p, i) => { const [x, z, y, cx, cz, r, coul] = p, c = C[coul] || C.citron; m.boite(x - .16, y - .22, z - .12, x + .16, y - .08, z + .12, noir); m.boule(x, y - .42, z, .17, noir, .22); m.tour(x, z, .11, .11, y - .62, y - .6, 10, c, { k: 4 }); const F = M.feu, n = 14, yb = S.solFaisceau == null ? h + .02 : S.solFaisceau; for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI; const A = [cx + r * cos(a), yb, cz + r * sin(a)], B = [cx + r * cos(b), yb, cz + r * sin(b)], T = [x, y - .6, z]; F.tri(A, B, T, c, { a: .5 }); } });
    (S.barrieres || []).forEach(b => { const L = Math.hypot(b[2] - b[0], b[3] - b[1]), n = Math.round(L / 2.1); for (let i = 0; i < n; i++) { const f = i / n, g = (i + .96) / n, A = [b[0] + (b[2] - b[0]) * f, b[1] + (b[3] - b[1]) * f], B = [b[0] + (b[2] - b[0]) * g, b[1] + (b[3] - b[1]) * g]; m.poutre([A[0], 1.05, A[1]], [B[0], 1.05, B[1]], .04, .04, ALU); m.poutre([A[0], .2, A[1]], [B[0], .2, B[1]], .04, .04, ALU); for (let k = 0; k <= 10; k++) m.boite(A[0] + (B[0] - A[0]) * k / 10 - .01, .2, A[1] + (B[1] - A[1]) * k / 10 - .01, A[0] + (B[0] - A[0]) * k / 10 + .01, 1.05, A[1] + (B[1] - A[1]) * k / 10 + .01, ALU, { fond: false }); } });
  }
  // Auditorium des Causeries : fauteuils en rangs, estrade en bois clair, murs bleus
  function auditorium(M, z, sieges, estrade) {
    const m = M.objets, [x, y, w, d] = z, x1 = x + w, y1 = y + d, bl = hex('#4E7599'), W = M.murs; M.tapis.quad([x, .006, y], [x, .006, y1], [x1, .006, y1], [x1, .006, y], hex('#4A638F'), { k: 1 });
    const H = 3.9, R = M.toit, bc = hex('#F1EFEA'); R.quad([x, H, y], [x1, H, y], [x1, H, y1], [x, H, y1], bc, { l: .2 }); for (let q = x + 1; q < x1 - 1; q += 1.15) { R.quad([q + .06, H - .36, y], [q + .8, H - .04, y], [q + .8, H - .04, y1], [q + .06, H - .36, y1], hex('#C9C2B5')); R.quad([q + .06, H - .36, y1], [q, H, y1], [q, H, y], [q + .06, H - .36, y], [255, 250, 238], { l: .55 }); }
    W.quad([x, 0, y], [x1, 0, y], [x1, H, y], [x, H, y], bl); W.quad([x1, 0, y1], [x, 0, y1], [x, H, y1], [x1, H, y1], bl); W.quad([x, 0, y1], [x, 0, y], [x, H, y], [x, H, y1], bl); W.quad([x1, 0, y], [x1, 0, y1], [x1, H, y1], [x1, H, y], bl);
    const s = hex('#D9D6CE'), K = M.socle; K.boite(x - .2, -.3, y - .2, x1 + .2, .12, y, s); K.boite(x - .2, -.3, y1, x1 + .2, .12, y1 + .2, s); K.boite(x - .2, -.3, y, x, .12, y1, s); K.boite(x1, -.3, y, x1 + .2, .12, y1, s);
    m.boite(estrade[0], 0, estrade[1], estrade[0] + estrade[2], .4, estrade[1] + estrade[3], BOIS, { cote: BOISF, fond: false, b: .3 });
    const nr = Math.max(1, Math.round(sieges[2] / .85)), nc = Math.max(1, Math.round(sieges[3] / .62)); for (let i = 0; i < nr; i++) for (let k = 0; k < nc; k++) { const a = sieges[0] + (i + .5) * sieges[2] / nr, b = sieges[1] + (k + .5) * sieges[3] / nc; const e = .262, t = .88 + .2 * alea(), v = hex('#75652F').map(q => q * t), vc = v.map(q => Math.min(255, q * 1.2)); m.boite(a - .16, .16, b - e, a + .26, .45, b + e, vc, { cote: v, fond: false }); m.boite(a - .27, .16, b - e, a - .15, 1.0, b + e, vc, { cote: v, fond: false }); m.boite(a - .25, 1.0, b - e + .05, a - .16, 1.07, b + e - .05, vc, { cote: v, fond: false }); [-e - .03, e - .03].forEach(q => m.boite(a - .2, .3, b + q, a + .2, .62, b + q + .06, v, { fond: false })); }
    [-1.1, 0, 1.1].forEach((q, i) => chaise2(m, estrade[0] + estrade[2] * .55, estrade[1] + estrade[3] / 2 + q, i)); }
  function chaise2(m, x, z, i) { const c = [C.violet, C.rose, C.bleu][i % 3]; m.repere(x, z, 0, .4); m.boite(-.25, .2, -.27, .27, .42, .27, c); m.boite(.17, .42, -.27, .27, .85, .27, c); m.libre(); }

  // ---------- Le festival, d'après plan.json ----------
  const TAPIS = { jardin: ['jardin', .8], repas: ['bleu', .42], scene: ['bleuF', .5], causeries: null, enfants: ['corail', .75], bienetre: ['rose', .8], partenaire: ['crepuscule', .85], flore: ['marine', .8], entree: ['citron', .9], sortie: ['pale', .8], accueil: ['pale', .8], vestiaire: ['pale', .7], secours: ['pale', .8] };
  const contour = z => z.pts || rectPts(z.r); function rectPts(r) { return [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0] + r[2], r[1] + r[3]], [r[0], r[1] + r[3]]]; }
  const boiteDe = z => { const p = contour(z), X = p.map(q => q[0]), Z = p.map(q => q[1]); return [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; };
  function monde(P, no, S, interne) {
    hasard = 7; const M = {}; ['ext', 'sol', 'tapis', 'socle', 'murs', 'arcs', 'toit', 'tribune', 'objets', 'gens', 'feu'].forEach(k => M[k] = new Maille()); const m = M.objets, G = id => { const n = no(id); m.g = n; M.tapis.g = n; M.gens.g = n; return n; };
    const z = {}; P.zones.forEach(q => z[q.id] = q);
    G(null); P.halls.forEach(h => hall(M, h, S && S.portes, P.batiment && P.batiment.sol ? [[Math.min(...P.batiment.sol.map(q => q[0])), Math.min(...P.batiment.sol.map(q => q[1])), Math.max(...P.batiment.sol.map(q => q[0])), Math.max(...P.batiment.sol.map(q => q[1]))]].concat((P.batiment.toilettes || []).map(r => [r[0], r[1], r[0] + r[2], r[1] + r[3]])) : [])); foyer(M, P.batiment, interne);
    M.ext.quad([-900, -.3, -900], [-900, -.3, 1000], [1000, -.3, 1000], [1000, -.3, -900], hex('#D9EEFA'), { k: 6 }); M.ext.aplat(interne ? [[33, 23.5], [49.5, 23.5], [49.5, 39.6], [33, 39.6]] : [[48.6, 25.6], [48.6, 12], [67.6, 12], [67.6, 26.5], [49.75, 26.5]], -.28, hex('#EFEAE0'), { k: 1 });
    // Sols teintés par zone, comme sur le plan 2D, posés sur le béton ciré
    P.zones.forEach(q => { const t = TAPIS[q.type]; if (!t) return; G(q.id); M.tapis.bri = .35; M.tapis.aplat(contour(q), q.type === 'partenaire' ? .02 : .01, C[t[0]].map((v, i) => v * t[1] + 120 * (1 - t[1])), { k: 1 }); M.tapis.bri = 0; });
    if (z.gradins) { M.tribune.g = no('gradins'); tribune(M.tribune, z.gradins.r); }
    if (z.scene) { G('scene'); scene(M, S && S.scene || scenePublique(z.scene.r)); }
    if (z.causeries) { G('causeries'); const s = P.mobilier.filter(q => q.t === 'sieges').sort((a, b) => b.r[2] * b.r[3] - a.r[2] * a.r[3])[0], r = z.causeries.r; auditorium(M, r, s ? s.r : [r[0] + 7, r[1] + 1.5, 9, 10], S && S.estrade || [r[0] + r[2] - 4.95, r[1] + 1.6, 4.4, r[3] - 3.2]); }
    // Stands
    P.stands.forEach(s => {
      G('stand-' + s.num); const r = s.r;
      if (s.type === 'bar') { G('bar-' + s.hall); if (r[2] < 4) { const o = s.face === 'gauche' ? [r[0], r[0] + .7] : [r[0] + r[2] - .7, r[0] + r[2]], f = s.face === 'gauche' ? r[0] + r[2] - .5 : r[0] + .1; comptoir(m, o[0], r[1] + .1, o[1], r[1] + r[3] - .1, C.or); m.boite(f, 0, r[1] + .3, f + .4, 1.9, r[1] + r[3] - .3, hex('#3A3D44'), { fond: false }); for (let k = 0; k < 3; k++) bouteilles(m, f + (s.face === 'gauche' ? -.05 : .45), r[1] + .6 + k * 3.8, 0, .16, 18, 1.0); for (let k = 0; k < 6; k++) bouteilles(m, o[0] + .35, r[1] + .9 + k * 1.9, 0, .12, 3, 1.11); }
        else { const [x, y, w, d] = r, e = .65; comptoir(m, x, y, x + w, y + e, C.or); comptoir(m, x, y + d - e, x + w, y + d, C.or); comptoir(m, x, y + e, x + e, y + d - e, C.or); comptoir(m, x + w - e, y + e, x + w, y + d - e, C.or); m.boite(x + 2, 0, y + 2, x + w - 2, 1.7, y + d - 2, hex('#3A3D44'), { fond: false }); for (let k = 0; k < 4; k++) bouteilles(m, x + .5 + k * 1.35, y + .3, .12, 0, 4, 1.11); bouteilles(m, x + 2.1, y + d - 2.2, .15, 0, 12, 1.7); bouteilles(m, x + 2.1, y + 2.2, .15, 0, 12, 1.7); }
        return; }
      if (s.hall === 'A') return tente(m, r, s.face, C.jardin);
      if (s.type === 'partenaire') { G('part-' + s.num); M.tapis.aplat(rectPts(r), .012, C.crepuscule, { k: 1 }); const H = r[2] > r[3]; const b = s.face; const f = .08, h = 2.4, c = C.crepuscule; if (b === 'bas') m.boite(r[0], 0, r[1], r[0] + r[2], h, r[1] + f, c); else if (b === 'haut') m.boite(r[0], 0, r[1] + r[3] - f, r[0] + r[2], h, r[1] + r[3], c); else if (b === 'gauche') m.boite(r[0] + r[2] - f, 0, r[1], r[0] + r[2], h, r[1] + r[3], c); else m.boite(r[0], 0, r[1], r[0] + f, h, r[1] + r[3], c); const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2; comptoir(m, cx - (H ? .8 : .3), cy - (H ? .3 : .8), cx + (H ? .8 : .3), cy + (H ? .3 : .8), C.blanc); return; }
      tableBoutique(m, r, s.face, C.citron);
    });
    // Mobilier du plan
    const dans = (x, y) => P.zones.find(q => { const b = boiteDe(q); return x > b[0] && x < b[2] && y > b[1] && y < b[3]; });
    P.mobilier.forEach((q, i) => {
      const [x, y, w, d] = q.r, cx = x + w / 2, cy = y + d / 2, zz = dans(cx, cy); G(zz ? zz.id : null);
      if (q.t === 'table') { nappe(m, cx, cy, w, .8, 0, C.blanc, .74); [-.45, .45].forEach(u => { chaise(m, cx + u, cy + .72, 0, C.bleu); chaise(m, cx + u, cy - .72, 180, C.bleu); }); }
      else if (q.t === 'brasserie') { m.boite(cx - 1.1, .7, cy - .35, cx + 1.1, .75, cy + .35, BOIS, { cote: BOISF }); [-.6, .6].forEach(u => m.boite(cx - 1.1, .42, cy + u - .13, cx + 1.1, .47, cy + u + .13, BOIS, { cote: BOISF })); [-.85, .85].forEach(u => { m.boite(cx + u - .03, 0, cy - .3, cx + u + .03, .7, cy + .3, VERTF, { fond: false }); [-.6, .6].forEach(v => m.boite(cx + u - .03, 0, cy + v - .1, cx + u + .03, .42, cy + v + .1, VERTF, { fond: false })); }); }
      else if (q.t === 'debout') { m.tour(cx, cy, .25, .22, 0, .03, 12, GRIS); m.tour(cx, cy, .035, .035, .03, 1.08, 6, GRIS); m.tour(cx, cy, .35, .35, 1.08, 1.12, 16, C.blanc); }
      else if (q.t === 'plante') plante(m, cx, cy, 1.9);
      else if (q.t === 'comptoir') comptoir(m, x, y, x + w, y + d, zz && zz.id === 'flore' ? C.rose : C.blanc);
      else if (q.t === 'casiers') { const L = Math.max(w, d), n = Math.round(L / .4), P2 = [C.bleu, C.pale, C.citron]; for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const a = k * L / n, b = (k + 1) * L / n, c = P2[(k + j * 2) % 3]; w > d ? m.boite(x + a + .01, j * .45 + .02, y, x + b - .01, j * .45 + .44, y + d, c) : m.boite(x, j * .45 + .02, y + a + .01, x + w, j * .45 + .44, y + b - .01, c); } }
      else if (q.t === 'banc') { m.boite(x - .1, .4, y, x + w + .1, .46, y + d, BOIS, { cote: BOISF }); [y + .2, y + d - .26].forEach(u => m.boite(x, 0, u, x + w, .4, u + .06, BOISF, { fond: false })); }
      else if (q.t === 'totem') m.boite(x, 0, y, x + w, 2, y + d, C.marine);
      else if (q.t === 'jeu') { m.repere(cx, cy, q.rot); m.boite(-w / 2, 0, -d / 2, w / 2, .9, d / 2, C.blanc, { fond: false }); m.boite(-w / 2 - .03, .9, -d / 2 - .03, w / 2 + .03, .95, d / 2 + .03, C.citron); m.libre(); }
      else if (q.t === 'sieges' && w * d < 20) { const n = Math.max(1, Math.round(w / .55)); for (let k = 0; k < n; k++) chaise(m, x + (k + .5) * w / n, cy, 90, hex('#7A6A4C')); }
    });
    // Toilettes : cloisons basses
    (P.batiment.toilettes || []).forEach(r => { G('toilettes'); const [x, y, w, d] = r, c = hex('#F3F1EA'), h = 2.1, e = .1; M.tapis.aplat(rectPts(r), .008, hex('#C5DCE8'), { k: 1 }); m.boite(x, 0, y + d - e, x + w, h, y + d, c); m.boite(x, 0, y, x + e, h, y + d, c); m.boite(x + w - e, 0, y, x + w, h, y + d, c); m.boite(x, 0, y, x + w * .35, h, y + e, c); m.boite(x + w * .65, 0, y, x + w, h, y + e, c); const n = Math.floor(w / 1.1); for (let k = 1; k < n; k++) m.boite(x + k * w / n - .03, .15, y + d - 1.6, x + k * w / n + .03, 2, y + d - .1, hex('#9FBFD0')); });
    if (z.secours && !interne) { G('secours'); const b = boiteDe(z.secours), h = 2.2, c = [246, 246, 242]; m.boite(b[0], 0, b[1], b[0] + .08, h, b[3], c); m.boite(b[0], 0, b[3] - .08, b[0] + (b[2] - b[0]) * .6, h, b[3], c); }
    // Quelques silhouettes, pour l'échelle
    const g = M.gens, gene = (P.mobilier || []).map(q => [q.r, q.t === 'plante' ? 1 : .35]).concat(P.stands.map(q => [q.r, .3])).map(q => [q[0][0] - q[1], q[0][0] + q[0][2] + q[1], q[0][1] - q[1], q[0][1] + q[0][3] + q[1]]), yeux = Object.values(VUES_PUBLIQUES(P)).filter(v => v && v.oeil).map(v => v.oeil), foule = (id, r, n, vers) => { G(id); for (let i = 0; i < n; i++) { const X = r[0] + alea() * r[2], Y = r[1] + alea() * r[3]; if (yeux.some(e => Math.hypot(e[0] - X, e[2] - Y) < 3) || gene.some(q => X > q[0] && X < q[1] && Y > q[2] && Y < q[3])) continue; personne(g, X, Y, vers == null ? alea() * 360 : vers + (alea() - .5) * 60); } };
    const sc = z.scene && z.scene.r; if (sc) foule('scene', [sc[0] + 1, sc[1] + sc[3] - .2, sc[2] - 2, 9], 46, 0);
    if (z.repas) { G('repas'); P.mobilier.filter(q => q.t === 'table').forEach(q => { const cx = q.r[0] + q.r[2] / 2, cy = q.r[1] + q.r[3] / 2; [[-.45, .72, 0], [.45, -.72, 180], [.45, .72, 0]].forEach(p => { if (alea() < .5) personne(g, cx + p[0], cy + p[1], p[2], true); }); }); }
    foule(null, [9.5, 57, 3, 26], 12); foule(null, [42, 58, 3, 26], 9); [22, 29.5, 45].forEach(y => foule(null, [73, y, 34, 1.6], 11)); foule('entree', [49.9, 27.6, 3, 3.8], 4, 0); foule(null, [54, 28, 8, 8], 5); foule('bienetre', [79, 11, 20, 6], 5); foule('enfants', [69, 10, 6, 8], 4);
    if (z.causeries) { G('causeries'); const r = z.causeries.r; for (let i = 0; i < 26; i++) personne(g, r[0] + 7.9 + Math.floor(alea() * 10) * .85, r[1] + 1.9 + Math.floor(alea() * 16) * .62, 90, true, .1); }
    return M;
  }
  // Vue publique : une scène plausible à l'échelle de la zone, sans aucune cote technique
  function scenePublique(r) { const cx = r[0] + r[2] / 2, y = r[1] + 2.6, h = .8; return { h, hPont: 6.4, plateaux: [[cx - 5, y, 10, 5], [cx - 9, y + 3.6, 4, 1.4], [cx + 5, y + 3.6, 4, 1.4]], escaliers: [[cx + 5, y + .4, 1.5, 1.2, 4, 'x-']], tours: [[cx - 6.3, y + 3.4, 6.6], [cx + 6.3, y + 3.4, 6.6], [cx - 6.3, y - .6, 6.6], [cx + 6.3, y - .6, 6.6]], ponts: [[cx - 6.3, y + 3.4, 6.4, cx + 6.3, y + 3.4], [cx - 6.3, y - .6, 6.4, cx + 6.3, y - .6], [cx - 6.3, y - .6, 6.4, cx - 6.3, y + 3.4], [cx + 6.3, y - .6, 6.4, cx + 6.3, y + 3.4]], voiles: [[cx - 6, y - .9, cx + 6, y - .9, 0, 6.2], [cx - 10.5, y + 3.3, cx - 6.7, y + 3.3, 0, 5.6], [cx + 6.7, y + 3.3, cx + 10.5, y + 3.3, 0, 5.6]], grappes: [[cx - 8.2, y + 3.9, 6, 3], [cx + 8.2, y + 3.9, 6, 3]], caissons: [[cx - 7.6, y + 5.1, 1.1, .7], [cx + 6.5, y + 5.1, 1.1, .7]], retours: [[cx - 2, y + 4.4], [cx + 2, y + 4.4]], projecteurs: [[-4.5, 3.4, -3, 'citron'], [-1.5, 3.4, -1, 'rose'], [1.5, 3.4, 1, 'bleu'], [4.5, 3.4, 3, 'citron'], [-4, -.6, -2.5, 'violet'], [-1.4, -.6, -1, 'corail'], [1.4, -.6, 1, 'rose'], [4, -.6, 2.5, 'bleu']].map(p => [cx + p[0], y + p[1], 6.3, cx + p[2], y + 2.4, .9, p[3]]) }; }

  // ---------- Moteur ----------
  const VSF = `#version 300 es
  layout(location=0) in vec3 aP; layout(location=2) in vec4 aC; uniform mat4 uVP; out vec3 vC; out float vH; void main(){ vC=aC.rgb; vH=aP.y; gl_Position=uVP*vec4(aP,1.); }`;
  const FSF = `#version 300 es
  precision highp float; in vec3 vC; in float vH; uniform float uAlpha; out vec4 o; void main(){ float t=clamp((vH-.8)/5.,0.,1.); o=vec4(vC*vC*uAlpha*(.03+.20*t*t),1.); }`;
  const AMB = {
    jour: { sol: norm([.42, .86, .5]), cs: [1.85, 1.68, 1.4], haut: [.66, .72, .80], bas: [.42, .38, .35], brume: [.72, .86, .95], cielH: '#C4E4F7', cielB: '#DCEFFB', dens: .0016, expo: .92, lampes: 2.2, nuit: 0 },
    soiree: { sol: norm([.3, .9, .35]), cs: [.34, .32, .46], haut: [.20, .22, .36], bas: [.15, .12, .17], brume: [.03, .05, .12], cielH: '#070E20', cielB: '#131D40', dens: .003, expo: 1.15, lampes: 1.0, nuit: 1 }
  };
  // La brume rejoint exactement la couleur basse du ciel : inverse de la courbe de rendu
  const inv = y => { let a = 0, b = 8; for (let i = 0; i < 30; i++) { const x = (a + b) / 2, t = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); t < y ? a = x : b = x; } return a; };
  Object.keys(AMB).forEach(k => { const a = AMB[k], c = hex(a.cielB).map(v => Math.pow(v / 255, 2.2)), m = Math.max(...c), l = inv(m); a.brume = c.map(v => (.65 * v * l / m + .35 * inv(v)) / a.expo); });
  function creer(canvas, opt) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.garder }); if (!gl) return null;
    const P = opt.plan, lieux = opt.lieux || [], num = {}; lieux.forEach((l, i) => num[l.id] = i + 1); const no = id => id == null ? 0 : num[id] || (num[(opt.alias || {})[id]] || 0);
    function prog(v, f) { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }); gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace(/\[0\]$/, ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; }
    const PR = prog(VS, FS), P0 = prog(VS0, FS0), PB = prog(VSE, FSB), PC = prog(VSE, FSC), PF = prog(VSF, FSF);
    const M = monde(P, no, opt.salle, !!opt.interne); if (opt.plus) opt.plus(M, { Maille, hex, C, no });
    const lots = {}; let tri = 0; Object.keys(M).forEach(k => { const m = M[k]; if (!m.idx.length) return; const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(m.buf, 0, m.n * 24), gl.STATIC_DRAW); [[0, 3, gl.FLOAT, false, 0], [1, 3, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 4, gl.UNSIGNED_BYTE, true, 20]].forEach(a => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], a[2], a[3], 24, a[4]); }); const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.idx), gl.STATIC_DRAW); lots[k] = { vao, n: m.idx.length, visible: true, coupe: m.coupe || m.plat, plat: m.plat }; tri += m.idx.length / 3; m.buf = m.f = m.u8 = m.i8 = m.idx = null; }); gl.bindVertexArray(null);
    const vide = gl.createVertexArray();
    function tex(w, h, int, fmt, type, filtre, mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filtre); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
    function cadreT(t, prof) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); if (t) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (prof) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, prof[0], prof[1]); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); f.r = r; } return f; }
    // État par lieu : estompé, mis en avant
    const etat = new Uint8Array(1024), tEtat = tex(256, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST); let etatSale = true;
    const NO = 2048, tOmb = tex(NO, NO, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    const fOmb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fOmb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tOmb, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    const BO = [0, 4, 118, 104];
    function dessiner(n) { const l = lots[n]; if (!l || !l.visible) return; gl.bindVertexArray(l.vao); gl.drawElements(gl.TRIANGLES, l.n, gl.UNSIGNED_INT, 0); }
    const autres = Object.keys(lots).filter(k => !['ext', 'sol', 'tapis', 'socle', 'murs', 'arcs', 'toit', 'tribune', 'objets', 'gens', 'feu'].includes(k));
    // Occlusion simple : hauteurs vues de dessus, floutées deux fois
    const tH = tex(1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), fH = cadreT(tH, [1024, 1024]), tA = tex(1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), fA = cadreT(tA), tB = tex(1024, 1024, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), fB = cadreT(tB), tQ = tex(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), fQ = cadreT(tQ), tR = tex(256, 256, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR), fR = cadreT(tR);
    function occlusion() {
      const vp = mul(ortho(-BO[2] / 2, BO[2] / 2, -BO[3] / 2, BO[3] / 2, .1, 60), regard([BO[0] + BO[2] / 2, 50, BO[1] + BO[3] / 2], [0, -1, 0], [0, 0, -1]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fH); gl.viewport(0, 0, 1024, 1024); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(P0.p); gl.uniformMatrix4fv(P0.u.uVP, false, vp); gl.uniform1f(P0.u.uHm, 2.12); ['objets', 'tribune', 'socle'].forEach(dessiner);
      gl.disable(gl.DEPTH_TEST); gl.useProgram(PB.p); gl.bindVertexArray(vide); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(PB.u.uT, 0);
      [[tH, fA, 1024, 1 / 1024, 0], [tA, fB, 1024, 0, 1 / 1024], [tB, fQ, 256, 1 / 200, 0], [tQ, fR, 256, 0, 1 / 200]].forEach(p => { gl.bindFramebuffer(gl.FRAMEBUFFER, p[1]); gl.viewport(0, 0, p[2], p[2]); gl.bindTexture(gl.TEXTURE_2D, p[0]); gl.uniform2f(PB.u.uD, p[3], p[4]); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    }
    let amb = AMB.jour, mOmb;
    function ombres() {
      const s = amb.sol, c = [58.8, 0, 55], e = [c[0] + s[0] * 120, s[1] * 120, c[2] + s[2] * 120]; mOmb = mul(ortho(-66, 66, -66, 66, 20, 210), regard(e, [-s[0], -s[1], -s[2]], [0, 1, 0]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fOmb); gl.viewport(0, 0, NO, NO); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(P0.p); gl.uniformMatrix4fv(P0.u.uVP, false, mOmb); gl.uniform1f(P0.u.uHm, 99); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); ['objets', 'tribune', 'gens', 'socle'].concat(autres.filter(k => lots[k].visible && !lots[k].coupe)).forEach(dessiner); gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    // ---------- Caméra ----------
    const cam = { t: [58.8, 0, 56], d: 130, az: .35, el: .85, fov: 32 }; let vol = null, fixe = null;
    const oeil0 = () => [cam.t[0] + cam.d * sin(cam.az) * cos(cam.el), cam.t[1] + cam.d * sin(cam.el), cam.t[2] + cam.d * cos(cam.az) * cos(cam.el)];
    const SALLES = {}; P.halls.forEach(h => SALLES[h.id] = [h.r[0], h.r[1], h.r[0] + h.r[2], h.r[1] + h.r[3]]); P.zones.forEach(z => { if (z.type === 'causeries' && z.r) SALLES.C = [z.r[0], z.r[1], z.r[0] + z.r[2], z.r[1] + z.r[3]]; }); SALLES.F = [49.75, 26.7, 60.25, 57.9];
    // À hauteur d'yeux, la caméra ne traverse pas les murs de la salle
    function oeil() { const e = oeil0(), s = SALLES[cam.salle]; if (!s) return e; let k = 1; [[0, s[0], s[2]], [2, s[1], s[3]]].forEach(([i, a, b]) => { const d = e[i] - cam.t[i]; if (d < 0) k = Math.min(k, (a + .7 - cam.t[i]) / d); else if (d > 0) k = Math.min(k, (b - .7 - cam.t[i]) / d); }); k = clamp(k, .05, 1); if (cam.el > .62) { cam.salle = null; cam.d *= k; return oeil0(); } return [cam.t[0] + (e[0] - cam.t[0]) * k, cam.t[1] + (e[1] - cam.t[1]) * k, cam.t[2] + (e[2] - cam.t[2]) * k]; }
    const deVers = (e, t, fov) => { const v = [e[0] - t[0], e[1] - t[1], e[2] - t[2]], d = Math.hypot(...v); return { t, d, az: Math.atan2(v[0], v[2]), el: Math.asin(v[1] / d), fov: fov || 62 }; };
    let L = 1, H = 1, dpr = 1, qual = 1, VP, E, demande = 0, perdu = false, tRef, fRef, wR = 0, hR = 0, mort = false; const temps = [];
    const dansSalle = (x, z) => Object.keys(SALLES).find(k => { const s = SALLES[k]; return x > s[0] + .4 && x < s[2] - .4 && z > s[1] + .4 && z < s[3] - .4; });
    function borner() { cam.el = clamp(cam.el, .015, 1.5); cam.d = clamp(cam.d, 1.2, cam.salle ? 46 : 800);
      if (!cam.salle && !vol && !fixe) { const e = oeil0(); if (e[1] < 12.2) { const a = dansSalle(e[0], e[2]), b = dansSalle(cam.t[0], cam.t[2]); if (a && a === b) cam.salle = a; else { cam.el = Math.max(cam.el, Math.asin(clamp((12.2 - cam.t[1]) / cam.d, 0, .94))); if (cam.d < 13) cam.d = 13; } } } cam.t[0] = clamp(cam.t[0], 0, 118); cam.t[2] = clamp(cam.t[2], 4, 108); cam.t[1] = clamp(cam.t[1], 0, 12); }
    function taille() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; dpr = Math.min(window.devicePixelRatio || 1, 2) * qual; L = Math.round(w * dpr); H = Math.round(h * dpr); if (canvas.width !== L || canvas.height !== H) { canvas.width = L; canvas.height = H; } redessiner(); }
    const CONTOUR = []; P.halls.concat(P.zones.filter(z => z.r)).forEach(h => { const r = h.r; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(k => CONTOUR.push([r[0] + r[2] * k[0], h.id === 'A' || h.id === 'B' ? 3 : 0, r[1] + r[3] * k[1]])); }); const TOUT = [P.bornes[0], P.bornes[1], P.bornes[0] + P.bornes[2], P.bornes[1] + P.bornes[3]];
    // Boîte de vue : la distance s'adapte au format de l'écran
    function cadrage(b, el, az, fov, haut, marge) {
      const asp = L / H || 1, t = Math.tan(fov * PI / 360), M = marge || opt.marge || [.05, .05, .05, .05], c = [(b[0] + b[2]) / 2, 0, (b[1] + b[3]) / 2]; let d = 100; const pts = b === TOUT ? CONTOUR : [].concat(...[b[0], b[2]].map(x => [].concat(...[b[1], b[3]].map(z => [0, haut || 0].map(y => [x, y, z])))));
      for (let i = 0; i < 12; i++) {
        const e = [c[0] + d * sin(az) * cos(el), d * sin(el), c[2] + d * cos(az) * cos(el)], f = norm([c[0] - e[0], -e[1], c[2] - e[2]]), s = norm(cross(f, [0, 1, 0])), u = cross(s, f); let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        pts.forEach(p => { const v = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], w = Math.max(.1, dot(v, f)), X = dot(v, s) / w / t / asp, Y = dot(v, u) / w / t; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); });
        const lx = 2 - 2 * (M[1] + M[3]), ly = 2 - 2 * (M[0] + M[2]), k = Math.max((x1 - x0) / lx, (y1 - y0) / ly), dx = ((x0 + x1) / 2 - (M[3] - M[1])) * t * asp * d, dy = ((y0 + y1) / 2 - (M[2] - M[0])) * t * d / Math.max(.3, sin(el));
        c[0] += dx * cos(az) - dy * sin(az); c[2] += -dx * sin(az) - dy * cos(az); d *= .3 + .7 * k;
      }
      return { t: c, d, az, el, fov };
    }
    const VUES = opt.vues ? opt.vues(P) : {};
    function resoudre(v) { return v.oeil ? deVers(v.oeil, v.cible, v.fov) : cadrage(v.boite || TOUT, v.el, v.az || 0, v.fov || 32, v.h, v.marge); }
    function aller(v, ms) { const b = resoudre(v); cam.salle = null; const salle = v.salle; let da = b.az - cam.az; while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI; if (!ms || opt.calme) { Object.assign(cam, b, { t: b.t.slice() }); vol = null; cam.salle = salle; borner(); redessiner(); return; } vol = { a: { t: cam.t.slice(), d: cam.d, az: cam.az, el: cam.el, fov: cam.fov }, b, da, salle, t0: performance.now(), ms }; redessiner(); }
    // ---------- Rendu ----------
    function programme(vp, e, mir) {
      gl.useProgram(PR.p); const u = PR.u, a = amb; gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniformMatrix4fv(u.uOmb, false, mOmb); gl.uniform3fv(u.uOeil, e); gl.uniform3fv(u.uSol, a.sol); gl.uniform3fv(u.uCSol, a.cs); gl.uniform3fv(u.uHaut, a.haut); gl.uniform3fv(u.uBas, a.bas); gl.uniform3fv(u.uBrume, a.brume); gl.uniform1f(u.uDens, a.dens * (E && E[1] < 12 ? .22 : 1)); gl.uniform1f(u.uLoin, Math.max(35, cam.d * 1.25)); gl.uniform3fv(u.uFond, hex(a.cielB).map(v => v / 255)); gl.uniform1f(u.uDedans, E && E[1] < 12 ? 1 : 0); gl.uniform1f(u.uExpo, a.expo); gl.uniform1f(u.uNuit, a.nuit); gl.uniform1f(u.uLampes, a.lampes); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uMir, mir ? 1 : 0); gl.uniform1f(u.uRefl, 0); gl.uniform4fv(u.uBornes, BO); gl.uniform1f(u.uCoupe, 99);
      const pts = a.nuit ? opt.lampes || LAMPES : []; gl.uniform1i(u.uNp, pts.length); pts.forEach((p, i) => { gl.uniform4f(gl.getUniformLocation(PR.p, 'uPt[' + i + ']'), p[0], p[1], p[2], p[3]); gl.uniform3f(gl.getUniformLocation(PR.p, 'uPc[' + i + ']'), p[4], p[5], p[6]); });
      [[0, u.uEtat, tEtat], [1, u.uTOmb, tOmb], [2, u.uTOcc, tB], [3, u.uTOcc2, tR], [4, u.uTRefl, tRef || tEtat]].forEach(x => { gl.activeTexture(gl.TEXTURE0 + x[0]); gl.bindTexture(gl.TEXTURE_2D, x[2]); gl.uniform1i(x[1], x[0]); });
    }
    function ciel() { gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.useProgram(PC.p); const q = h => hex(h).map(v => v / 255); gl.uniform3fv(PC.u.uA, q(amb.cielH)); gl.uniform3fv(PC.u.uB, q(amb.cielB)); gl.uniform1f(PC.u.uHz, .2); gl.bindVertexArray(vide); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); }
    function rendre() {
      if (perdu || mort || !canvas.clientWidth) return; const t0 = performance.now();
      if (vol) { const q = clamp((t0 - vol.t0) / vol.ms, 0, 1), k = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2, a = vol.a, b = vol.b; cam.t = a.t.map((v, i) => v + (b.t[i] - v) * k); cam.d = Math.exp(Math.log(a.d) + (Math.log(b.d) - Math.log(a.d)) * k); cam.az = a.az + vol.da * k; cam.el = a.el + (b.el - a.el) * k; cam.fov = a.fov + (b.fov - a.fov) * k; if (q >= 1) { cam.salle = vol.salle; vol = null; } }
      borner(); E = fixe ? fixe.e : oeil(); if (!fixe && E[1] < .5) E[1] = .5; if (etatSale) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tEtat); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, etat); etatSale = false; }
      const f = norm([cam.t[0] - E[0], cam.t[1] - E[1], cam.t[2] - E[2]]), asp = L / H, fov = cam.fov * PI / 180, fy = asp < .8 && cam.fov > 45 ? 2 * Math.atan(Math.tan(fov / 2) * Math.min(1.35, .8 / asp)) : fov; VP = mul(perspective(fy, asp, clamp(cam.d * .02, .08, 8), 1900), regard(E, f, [0, 1, 0]));
      if (fixe) VP = mul(perspective(fixe.fov, asp, .02, 420), regard(E, fixe.f, fixe.u)); const dedans = E[1] < 12, coupe = dedans ? 99 : 3.0; gl.disable(gl.BLEND);
      if (dedans) { const w = Math.max(2, L >> 1), h = Math.max(2, H >> 1); if (w !== wR || h !== hR) { if (tRef) { gl.deleteTexture(tRef); gl.deleteRenderbuffer(fRef.r); gl.deleteFramebuffer(fRef); } tRef = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, true); fRef = cadreT(tRef, [w, h]); wR = w; hR = h; }
        gl.bindFramebuffer(gl.FRAMEBUFFER, fRef); gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); ciel(); gl.frontFace(gl.CW); programme(VP, [E[0], -E[1], E[2]], true); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tEtat); ['murs', 'arcs', 'toit', 'tribune', 'objets', 'gens'].concat(autres.filter(k => !lots[k].coupe)).forEach(dessiner); if (amb.nuit) feux(true); gl.frontFace(gl.CCW); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tRef); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, L, H); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); ciel(); programme(VP, E, false); gl.uniform2f(PR.u.uEcran, L, H);
      ['objets', 'tribune', 'gens', 'socle'].forEach(dessiner); autres.forEach(k => { if (!lots[k].coupe) dessiner(k); }); gl.uniform1f(PR.u.uCoupe, coupe); dessiner('murs'); gl.uniform1f(PR.u.uCoupe, 99); if (dedans) { dessiner('arcs'); dessiner('toit'); } gl.uniform1f(PR.u.uRefl, dedans ? 1 : 0); dessiner('sol'); dessiner('tapis'); gl.uniform1f(PR.u.uRefl, 0); dessiner('ext'); if (autres.some(k => lots[k].plat)) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); autres.forEach(k => { if (lots[k].plat) dessiner(k); }); gl.depthMask(true); gl.disable(gl.BLEND); } if (amb.nuit) feux(false);
      gl.bindVertexArray(null); if (opt.surVue) opt.surVue(api); if (vol) redessiner(); temps.push(performance.now() - t0); if (temps.length > 60) temps.shift();
    }
    function feux(mir) { if (!lots.feu || !lots.feu.visible) return; gl.useProgram(PF.p); let v = VP; if (mir) { const m = new Float32Array(16); m[0] = m[10] = m[15] = 1; m[5] = -1; v = mul(VP, m); } gl.uniformMatrix4fv(PF.u.uVP, false, v); gl.uniform1f(PF.u.uAlpha, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.disable(gl.CULL_FACE); dessiner('feu'); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
    // Le soir : lumière de scène, Jardin des Saveurs, Boutique, bars
    const LAMPES = [[27.7, 5.6, 46, 22, 2.6, 2.0, 3.0], [27.7, 3.2, 54, 18, 1.5, .5, 1.0], [8, 3.6, 62, 15, 2.2, 1.6, .8], [8, 3.6, 80, 14, 2.2, 1.6, .8], [46, 3.6, 72, 20, 2.2, 1.6, .7], [90.3, 6.5, 30, 34, 1.9, 1.5, 1.1], [90.3, 6.5, 55, 32, 1.9, 1.5, 1.0], [58, 3, 40, 20, 1.6, 1.3, .9]];
    function redessiner() { if (demande || mort) return; demande = requestAnimationFrame(() => { demande = 0; rendre(); }); }
    function projeter(p) { if (!VP) return null; const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; if (w <= .05) return null; return { x: ((VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w * .5 + .5) * canvas.clientWidth, y: (.5 - (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w * .5) * canvas.clientHeight, w }; }
    // Rayon sous le doigt
    function rayon(px, py) { const f = norm([cam.t[0] - E[0], cam.t[1] - E[1], cam.t[2] - E[2]]), s = norm(cross(f, [0, 1, 0])), u = cross(s, f), asp = L / H, fov = cam.fov * PI / 180, fy = asp < .8 && cam.fov > 45 ? 2 * Math.atan(Math.tan(fov / 2) * Math.min(1.35, .8 / asp)) : fov, t = Math.tan(fy / 2), X = (px / canvas.clientWidth * 2 - 1) * t * asp, Y = (1 - py / canvas.clientHeight * 2) * t; return norm([f[0] + s[0] * X + u[0] * Y, f[1] + s[1] * X + u[1] * Y, f[2] + s[2] * X + u[2] * Y]); }
    function sol(px, py, h) { const d = rayon(px, py); if (d[1] > -.001) return null; const k = ((h || 0) - E[1]) / d[1]; return [E[0] + d[0] * k, h || 0, E[2] + d[2] * k]; }
    function toucher(px, py) { const d = rayon(px, py); let best = null, km = 1e9; lieux.forEach(l => { if (!l.b) return; let a = 0, z = 1e9; if (l.cache) return; const lo = [l.b[0], l.y0 || 0, l.b[1]], hi = [l.b[2], l.h || .3, l.b[3]]; for (let i = 0; i < 3; i++) { const p = (lo[i] - E[i]) / d[i], q = (hi[i] - E[i]) / d[i]; a = Math.max(a, Math.min(p, q)); z = Math.min(z, Math.max(p, q)); } if (z >= a && z > 0) { const s = (l.b[2] - l.b[0]) * (l.b[3] - l.b[1]), k = a + s * .004; if (k < km) { km = k; best = l; } } }); return best; }
    // ---------- Gestes : un doigt tourne, deux doigts déplacent et zooment, la page défile verticalement ----------
    const pt = {}; let geste = null, bouge = 0, lent = 0;
    const liste = () => Object.keys(pt).map(k => pt[k]);
    function depl(dx, dy) { const k = cam.d * Math.tan(cam.fov * PI / 360) * 2 / canvas.clientHeight, c = cos(cam.az), s = sin(cam.az), v = dy * k / Math.max(.35, sin(cam.el)); cam.t[0] -= dx * k * c + v * s; cam.t[2] -= -dx * k * s + v * c; }
    function bas(e) { pt[e.pointerId] = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); const l = liste(); if (l.length === 1) bouge = 0; geste = l.length > 1 ? { d: Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), x: (l[0].x + l[1].x) / 2, y: (l[0].y + l[1].y) / 2 } : null; vol = null; }
    function mv(e) { const p = pt[e.pointerId]; if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; bouge += Math.abs(dx) + Math.abs(dy); if (bouge < 5) return; const l = liste(), t = performance.now();
      if (l.length > 1) { const d = Math.hypot(l[0].x - l[1].x, l[0].y - l[1].y), x = (l[0].x + l[1].x) / 2, y = (l[0].y + l[1].y) / 2; if (geste) { cam.d *= clamp(geste.d / (d || 1), .8, 1.25); depl(x - geste.x, y - geste.y); } geste = { d, x, y }; }
      else if (e.buttons === 2 || e.shiftKey) depl(dx, dy); else { cam.az -= dx * .006; cam.el += dy * .005; }
      if (opt.surGeste) opt.surGeste(); redessiner(); if (lent && t - lent > 70 && temps.length > 6 && qual > .6) { qual = Math.max(.6, qual - .2); taille(); temps.length = 0; } lent = t; }
    function haut(e) { const seul = liste().length === 1, clic = e.type === 'pointerup' && seul && bouge < 8 && pt[e.pointerId]; delete pt[e.pointerId]; geste = null; lent = 0; if (clic && VP) { const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (opt.surPoint && opt.surPoint(sol(x, y), x, y)) return; const l = toucher(x, y); if (opt.surChoix) opt.surChoix(l ? l.id : null); } }
    canvas.addEventListener('pointerdown', bas); canvas.addEventListener('pointermove', mv); ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, haut)); canvas.addEventListener('contextmenu', e => e.preventDefault());
    ['touchstart', 'touchmove'].forEach(n => canvas.addEventListener(n, e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }));
    canvas.addEventListener('wheel', e => { if (!opt.moletteLibre && !e.ctrlKey && !e.metaKey) return; e.preventDefault(); vol = null; cam.d *= Math.exp(clamp(e.deltaY, -60, 60) * (e.ctrlKey ? .012 : .004)); redessiner(); }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .09], ArrowDown: [0, -.09] }[e.key]; if (k && e.shiftKey) depl(-k[0] * 300, k[1] * 460); else if (k) { cam.az += k[0]; cam.el += k[1]; } else if (e.key === '+' || e.key === '=') cam.d *= .85; else if (e.key === '-') cam.d *= 1.18; else return; e.preventDefault(); vol = null; redessiner(); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); perdu = true; if (opt.surPerte) opt.surPerte(); });
    const obs = new ResizeObserver(taille); obs.observe(canvas);
    const api = {
      cam, aller: (v, ms) => aller(typeof v === 'string' ? VUES[v] : v, ms), vues: VUES, projeter, sol, toucher, rayon: (x, y) => ({ o: E, d: rayon(x, y) }), redessiner, rendre, taille,
      etat(f) { lieux.forEach((l, i) => { const s = f(l) || {}; etat[(i + 1) * 4] = s.estompe ? 255 : 0; etat[(i + 1) * 4 + 1] = s.avant ? 255 : 0; }); etatSale = true; redessiner(); },
      ambiance(a) { amb = AMB[a] || AMB.jour; ombres(); redessiner(); }, calque(k, v) { if (lots[k]) { lots[k].visible = v; if (!lots[k].coupe) ombres(); redessiner(); } }, stats: () => ({ triangles: tri, ms: temps.slice(), L, H, qual }), oeil: () => E,
      voirLieu(l, ms) { if (!l || !l.b) return; const w = Math.max(l.b[2] - l.b[0], l.b[3] - l.b[1]), m = Math.max(4, 11 - w * .3); aller({ boite: [l.b[0] - m, l.b[1] - m, l.b[2] + m, l.b[3] + m], el: .72, az: l.az || cam.az, fov: 34 }, ms); },
      poser(f) { fixe = f; redessiner(); }, montrer(l) { Object.keys(l).forEach(k => { if (lots[k]) lots[k].visible = l[k]; }); occlusion(); ombres(); redessiner(); },
      detruire() { mort = true; obs.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
    api.zoom = k => { vol = null; cam.d *= k; redessiner(); };
    gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.depthFunc(gl.LEQUAL); occlusion(); ombres(); taille(); return api;
  }
  // ---------- Page publique : bascule 2D / 3D ----------
  // La page garde ses fiches, ses filtres et sa liste ; la 3D ne fait que montrer les mêmes lieux autrement.
  const VUES_PUBLIQUES = P => { const z = {}; P.zones.forEach(q => z[q.id] = q); const c = q => { const b = boiteDe(q); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; }, sc = z.scene ? c(z.scene) : [27, 46], ca = z.causeries && z.causeries.r; return {
    ensemble: { nom: 'Ensemble', el: .92, az: .32, fov: 30 }, dessus: { nom: 'Dessus', el: 1.5, az: 0, fov: 24 },
    entree: { nom: 'Entrée', salle: 'F', oeil: [52.6, 1.7, 28.2], cible: [55.6, 1.5, 41], fov: 64 },
    scene: { nom: 'Scène', salle: 'A', oeil: [sc[0] - 1.5, 1.7, sc[1] + 21], cible: [sc[0], 3.1, sc[1]], fov: 60 },
    jardin: { nom: 'Jardin des Saveurs', salle: 'A', oeil: [24.5, 1.85, 85.6], cible: [10, 1.5, 73.5], fov: 60 },
    boutique: { nom: 'Boutique', salle: 'B', oeil: [72.6, 1.75, 30.6], cible: [92, 1.8, 24.6], fov: 62 },
    causeries: ca ? { nom: 'Causeries', salle: 'C', oeil: [ca[0] + 3.4, 1.85, ca[1] + 4.6], cible: [ca[0] + 19, 1.35, ca[1] + 7], fov: 60 } : null }; };
  function brancher(o) {
    const { P, items, parId, carte, fiche } = o, calme = matchMedia('(prefers-reduced-motion: reduce)').matches, canvas = document.createElement('canvas'), cale = document.createElement('div'), barre = document.createElement('div'), sel = () => o.selection(), fil = () => o.filtre();
    canvas.className = 'p3-canvas'; canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', 'Plan du festival en 3D. Flèches pour tourner, plus et moins pour zoomer. Les lieux sont aussi dans la liste.'); cale.className = 'p3-etiquettes';
    const boites = {}, ajoute = (id, b, h) => { const q = boites[id]; if (!q) boites[id] = { b: b.slice(), h }; else { q.b = [Math.min(q.b[0], b[0]), Math.min(q.b[1], b[1]), Math.max(q.b[2], b[2]), Math.max(q.b[3], b[3])]; q.h = Math.max(q.h, h); } };
    const H = { gradins: 4, scene: 5, repas: .8, accueil: 1.2, secours: 2, flore: 1.2 }; P.zones.forEach(z => ajoute(z.type === 'repas' ? 'jardin' : z.id, boiteDe(z), H[z.type] || .4)); (P.batiment.toilettes || []).forEach(r => { if (!boites.toilettes) ajoute('toilettes', [r[0], r[1], r[0] + r[2], r[1] + r[3]], 2); });
    P.stands.forEach(s => ajoute(s.type === 'bar' ? 'bar-' + s.hall : s.type === 'partenaire' ? 'part-' + s.num : 'stand-' + s.num, [s.r[0], s.r[1], s.r[0] + s.r[2], s.r[1] + s.r[3]], s.hall === 'A' ? 3.2 : 1.3));
    const lieux = items.map(it => { const q = boites[it.id] || {}; return { id: it.id, it, b: q.b, h: q.h || .4 }; }), parL = {}; lieux.forEach(l => parL[l.id] = l);
    carte.insertBefore(canvas, fiche); carte.insertBefore(cale, fiche);
    // Les étiquettes : de vrais boutons, mêmes pictos que le plan 2D
    const PRIO = ['entree', 'scene', 'jardin', 'boutique', 'causeries', 'bienetre', 'enfants', 'partenaire'], rang = it => { const i = PRIO.indexOf(it.id); return it === sel() ? -1 : i >= 0 ? i : it.pin === 'grand' ? 10 : it.pin === 'petit' ? 20 : 30; };
    const HAUT = { scene: 7.2, gradins: 7, jardin: 1.4, causeries: 3.6, boutique: 1.5, partenaire: 1.2 }, etq = items.filter(it => it.pin).map(it => { const b = document.createElement('button'); b.type = 'button'; b.className = 'p3-et ' + it.pin; b.innerHTML = (it.t.p ? '<img src="' + o.pic(it.t.p) + '" alt="" width="26" height="26">' : o.icone && o.icone(it.t) || '<i></i>') + '<span></span>'; b.querySelector('span').textContent = it.etiquette || it.nom; b.setAttribute('aria-label', it.nom); b.addEventListener('click', () => o.choisir(it.id)); cale.appendChild(b); return { it, b, p: [it.x, HAUT[it.id] || 2, it.y], hall: ou(it.x, it.y) }; });
    function ou(x, y) { const c = P.zones.find(z => z.type === 'causeries'); if (c && x > c.r[0] - .2 && y > c.r[1] - .2 && x < c.r[0] + c.r[2] + .2) return 'C'; for (const h of P.halls) if (x > h.r[0] && x < h.r[0] + h.r[2] && y > h.r[1] && y < h.r[1] + h.r[3]) return h.id; return 'F'; }
    const mIci = document.createElement('div'); mIci.className = 'p3-ici'; mIci.innerHTML = '<b>Vous êtes ici</b><i></i>'; cale.appendChild(mIci);
    function placer(m) {
      const e = m.oeil(), W = carte.clientWidth, h = carte.clientHeight, dedans = e[1] < 9, ici = dedans ? ou(e[0], e[2]) : null, cr = carte.getBoundingClientRect(), pris = (o.poses ? o.poses() : []).concat(note.getBoundingClientRect()).filter(b => b.width).map(b => [b.left - cr.left, b.top - cr.top, b.right - cr.left, b.bottom - cr.top]), d = m.cam.d, f = fil(), s = sel(); const bas = barre.offsetHeight && getComputedStyle(barre).position === 'absolute' ? 58 : 6;
      { const l = o.ici && o.ici(), v = l && m.projeter([l.x, 1.2, l.y]), w = mIci.offsetWidth, k = mIci.offsetHeight; let vu = v && v.x > 16 && v.x < W - 16 && v.y > k + 6 && v.y < h - bas - 4 && (!dedans || ou(l.x, l.y) === ici && v.w > 2);
        if (vu) { const x = clamp(v.x - w / 2, 8, W - w - 8), y = v.y - k, c = [x, y, x + w, y + k]; vu = !pris.some(a => c[0] < a[2] + 4 && c[2] > a[0] - 4 && c[1] < a[3] + 4 && c[3] > a[1] - 4); if (vu) { mIci.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)'; mIci.lastChild.style.marginLeft = Math.round((v.x - x - w / 2) * 2) + 'px'; pris.push(c); } } mIci.classList.toggle('la', !!vu); }
      etq.slice().sort((a, b) => rang(a.it) - rang(b.it)).forEach(q => {
        const it = q.it, voulu = (!f || it.t.g === f) && (it.pin === 'grand' || it === s || f || (it.pin === 'petit' ? d < 95 : d < 60)) && (!dedans || q.hall === ici || (ici === 'F' && it.id === 'entree')); let v = voulu ? m.projeter(q.p) : null; const p = q.b;
        if (v && (v.x < 8 || v.x > W - 8 || v.y < 44 || v.y > h - bas)) v = null; if (v && dedans && v.w < 2.5) v = null;
        let mini = false; if (v) { if (!q.w) { q.w = p.offsetWidth || 90; q.h = p.offsetHeight || 34; } const essai = (w, k) => { const x = clamp(v.x - w * (.5 + (k || 0)), 6, W - w - 6), y = v.y - q.h - 6; return [x, y, x + w, y + q.h]; }, libre = c => !pris.some(a => c[0] < a[2] + 4 && c[2] > a[0] - 4 && c[1] < a[3] + 3 && c[3] > a[1] - 3);
          let c = [0, .3, -.3, .42, -.42].map(k => essai(q.w, k)).find(libre) || essai(q.w); if (!libre(c)) { c = essai(q.h); mini = true; } if (libre(c)) { pris.push(c); p.style.transform = 'translate(' + Math.round(c[0]) + 'px,' + Math.round(c[1]) + 'px)'; } else v = null; }
        p.classList.toggle('mini', mini);
        p.classList.toggle('la', !!v); p.classList.toggle('on', it === s); p.tabIndex = v ? 0 : -1;
      });
    }
    const note = document.createElement('span'); note.className = 'p3-note'; note.textContent = 'Vue d’ambiance, échelle indicative'; carte.insertBefore(note, fiche);
    let M = null, marge = () => innerWidth < 961 ? [.11, .03, .18, .03] : [.09, .05, .1, .05];
    M = creer(canvas, { plan: P, lieux, alias: { repas: 'jardin' }, vues: VUES_PUBLIQUES, calme, marge: marge(), surVue: placer, surGeste: o.geste, surChoix: id => id ? o.choisir(id) : o.fermer(), surPerte: o.perte }); if (!M) { canvas.remove(); cale.remove(); return null; }
    // Vues et ambiance
    barre.className = 'p3-barre'; barre.setAttribute('role', 'toolbar'); barre.setAttribute('aria-label', 'Points de vue en 3D'); let soir = false, vue = 'ensemble';
    const bouton = (t, f) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', f); barre.appendChild(b); return b; }, bV = {}, marquer = v => { vue = v; Object.keys(bV).forEach(k => bV[k].setAttribute('aria-pressed', String(k === v))); };
    const bS = bouton('Soirée', () => { soir = !soir; bS.setAttribute('aria-pressed', String(soir)); carte.classList.toggle('p3-soir', soir); M.ambiance(soir ? 'soiree' : 'jour'); }); bS.className = 'p3-soiree'; bS.setAttribute('aria-pressed', 'false');
    Object.keys(M.vues).forEach(k => { const v = M.vues[k]; if (v) bV[k] = bouton(v.nom, () => { o.fermer(); marquer(k); M.aller(k, 900); }); }); carte.insertBefore(barre, fiche); ['pointerdown', 'dblclick', 'click'].forEach(n => barre.addEventListener(n, e => e.stopPropagation()));
    const maj = () => { const f = fil(), s = sel(); M.etat(l => ({ estompe: f && l.it.t.g !== f, avant: s && (l.it === s || (s.id === 'jardin' || s.id === 'boutique') && l.it.stand && l.it.t === s.t) })); };
    const hallB = P.halls.find(h => h.id === 'B').r, api = {
      M, maj, vue(v, ms) { marquer(v); M.aller(v, ms); }, tout() { marquer('ensemble'); M.aller('ensemble', 700); }, zoom: n => M.zoom(n > 0 ? .7 : 1.42),
      choisir(it, ms) { maj(); marquer(null); const l = parL[it.id], bas = innerWidth < 961, mb = bas && o.cache ? [.11, .03, Math.max(.18, o.cache() + .04), .03] : null; M.aller(it.id === 'boutique' ? { boite: [hallB[0], hallB[1], hallB[0] + hallB[2], hallB[1] + hallB[3]], el: .85, az: .3, fov: 32, marge: mb } : it.id === 'jardin' ? { boite: [5, 55, 49.5, 87.5], el: .8, az: .35, fov: 32, marge: bas ? mb : [.1, .05, .1, .36] } : (() => { const b = l && l.b || [it.x - 1, it.y - 1, it.x + 1, it.y + 1], w = Math.max(b[2] - b[0], b[3] - b[1]), m = Math.max(2.5, 9 - w * .3); return { boite: [b[0] - m, b[1] - m, b[2] + m, b[3] + m], h: Math.min(6, l ? l.h : 1), el: .74, az: it.id === 'scene' ? .25 : .4, fov: 34, marge: bas ? mb : [.1, .05, .1, .36] }; })(), ms == null ? 800 : ms); },
      filtrer(g) { maj(); if (!g) return; let b = null; lieux.forEach(l => { if (l.it.t.g !== g || !l.b) return; b = b ? [Math.min(b[0], l.b[0]), Math.min(b[1], l.b[1]), Math.max(b[2], l.b[2]), Math.max(b[3], l.b[3])] : l.b.slice(); }); if (b) { marquer(null); M.aller({ boite: [b[0] - 3, b[1] - 3, b[2] + 3, b[3] + 3], el: .92, az: .32, fov: 30 }, 700); } },
      ici(ms) { const l = o.ici(), b = l.bb; marquer(null); M.aller({ boite: [b.x, b.y, b.x + b.w, b.y + b.h], el: 1.02, az: l.tour ? PI : 0, fov: 32 }, ms); }, tourner() { M.cam.az += PI; M.redessiner(); },
      montrer(v) { [canvas, cale, barre, note].forEach(e => e.hidden = !v); if (v) M.taille(); }, focus() { canvas.focus({ preventScroll: true }); }
    }; M.aller('ensemble', 0); marquer('ensemble'); maj(); return api;
  }
  window.Plan3D = { creer, brancher, scene, comptoir, chaise, nappe, plante, personne, boiteDe, possible() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } }, sousArc, sousToit, hex };
})();
