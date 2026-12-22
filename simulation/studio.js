/* Studio : rendu linéaire HDR (accumulation multi-passes : flou de mouvement, profondeur de champ, anticrénelage), lumières rasantes blanches,
   fond uni + léger halo central, matières réalistes (PA12 noir profond, câble mat), câble USB-C redessiné. Partagé par le film et par la simulation. */
(function () {
  let S, R, G, Gc, L; const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ST = { ready: false, exposure: 1.0, bloom: 0.12, bg: 0.0085, glow: 0.047, glowR: 0.58, glowC: [0.5, 0.52], fade: 1 };
  THREE.RectAreaLightUniformsLib.init();

  /* ---------- matières ---------- */
  /* grain de surface MJF : texture (relief dx, dy, hauteur) projetée selon l'axe dominant, en millimètres ; les mipmaps l'effacent avec la distance → aucun scintillement */
  let GT = null; function grainTex() { if (GT) return GT; const n = 512, h = new Float32Array(n * n); let sd = 12345; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const add = (c, amp) => { const g = new Float32Array(c * c); for (let i = 0; i < g.length; i++) g[i] = rn(); const q = n / c; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / q, Y = y / q, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const i1 = (i + 1) % c, j1 = (j + 1) % c; h[y * n + x] += amp * ((g[j * c + i] * (1 - u) + g[j * c + i1] * u) * (1 - v) + (g[j1 * c + i] * (1 - u) + g[j1 * c + i1] * u) * v - 0.5); } };
    add(128, 1); add(256, 0.7); add(64, 0.35); const d = new Uint8Array(n * n * 4), cl = v => Math.max(0, Math.min(255, Math.round(127.5 + 127.5 * v)));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, a = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], b = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]; d[k * 4] = cl(a); d[k * 4 + 1] = cl(b); d[k * 4 + 2] = cl(h[k]); d[k * 4 + 3] = 255; }
    GT = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); GT.wrapS = GT.wrapT = THREE.RepeatWrapping; GT.minFilter = THREE.LinearMipmapLinearFilter; GT.magFilter = THREE.LinearFilter; GT.generateMipmaps = true; GT.anisotropy = 4; GT.needsUpdate = true; return GT; }
  function grainy(m, scale, bump, rvar) { const s = (scale / 128).toFixed(4);
    m.onBeforeCompile = sh => { sh.uniforms.grT = { value: grainTex() };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOP=position;vON=normal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP;varying vec3 vON;uniform sampler2D grT;')
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          vec3 gan=abs(vON); int gax=gan.z>=max(gan.x,gan.y)?2:(gan.x>gan.y?0:1); vec2 guv=(gax==2?vOP.xy:(gax==0?vOP.yz:vOP.xz))*${s}; vec3 gt=texture2D(grT,guv).rgb*2.0-1.0;
          roughnessFactor=clamp(roughnessFactor+${rvar.toFixed(3)}*gt.b,0.05,1.0);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 gg=gax==2?vec3(gt.xy,0.0):(gax==0?vec3(0.0,gt.xy):vec3(gt.x,0.0,gt.y)); vec3 gv=(viewMatrix*vec4(gg,0.0)).xyz; normal=normalize(normal-${bump.toFixed(3)}*(gv-dot(gv,normal)*normal));`);
    }; m.customProgramCacheKey = () => 'grain' + scale + bump + rvar; m.needsUpdate = true; }
  const lin = m => { if (!m || m.userData.lin) return; m.userData.lin = 1; if (m.color) m.color.convertSRGBToLinear(); if (m.map) { m.map.encoding = THREE.sRGBEncoding; m.map.anisotropy = 8; m.map.needsUpdate = true; } m.needsUpdate = true; };
  const set = (m, hex, r, me, env) => { m.userData.lin = 1; m.userData.set = 1; m.color.setHex(hex).convertSRGBToLinear(); m.roughness = r; m.metalness = me; m.envMapIntensity = env; m.userData._env = 1; m.needsUpdate = true; };
  function materials() {
    [L.housMat, L.capMat].forEach((m, i) => { if (m && !m.userData.set) { grainy(m, 7.5, 0.17, 0.12); set(m, 0x070707, 0.50, 0, 1.0); } });
    S.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m || m.userData.lin) return; if (m.isShaderMaterial) { m.userData.lin = 1; return; } lin(m);
      if (m.isMeshStandardMaterial) { m.userData._env = 1; m.envMapIntensity = 1; if (m.metalness > 0.4) { m.metalness = 1; m.roughness = Math.max(0.2, m.roughness * 0.85); } else if (m.map) m.envMapIntensity = 0.7; if (m.clearcoat > 0) { m.color.setHex(0x070708).convertSRGBToLinear(); } } }); });
  }

  /* ---------- environnement : plateau noir, longues boîtes à lumière blanches ---------- */
  function envMap() { const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.BoxGeometry(100, 70, 100), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.035, 0.036, 0.038), side: THREE.BackSide })));
    const sb = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 1.02), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
    sb(46, 5, 0, 32, 14, 7); sb(46, 5, 0, 32, -14, 7); sb(4, 44, 47, 6, 12, 6); sb(4, 44, -47, 6, -12, 6); sb(3, 40, -20, 4, 47, 3.5); sb(3, 40, 20, 4, -47, 3.5); sb(60, 2, 0, -30, 0, 0.6);
    const pm = new THREE.PMREMGenerator(R), t = pm.fromScene(es, 0.012, 0.1, 200).texture; pm.dispose(); return t; }

  /* ---------- lumières ---------- */
  const LT = {}; function lights(sc, share) {
    const o = {}; o.key = new THREE.DirectionalLight(0xffffff, 2.2); o.key.castShadow = true; o.key.shadow.mapSize.set(4096, 4096); o.key.shadow.bias = -0.0006; o.key.shadow.normalBias = 0.35; o.key.shadow.radius = 2; sc.add(o.key); sc.add(o.key.target);
    o.a = new THREE.RectAreaLight(0xffffff, 10, 90, 900); o.b = new THREE.RectAreaLight(0xf3f7ff, 8, 90, 900); sc.add(o.a); sc.add(o.b); o.amb = new THREE.HemisphereLight(0xffffff, 0x202224, 0.05); sc.add(o.amb); return o; }
  const pol = (c, az, el, d) => V3(c[0] + d * Math.cos(el) * Math.sin(az), c[1] + d * Math.sin(el), c[2] + d * Math.cos(el) * Math.cos(az));
  /* s : { c:[x,y,z] centre, key:[az,el,int], a:[az,el,dist,int,w,h], b:[…], r : rayon de la zone d'ombre } */
  function setLights(o, s) { const c = s.c, k = o.key; k.position.copy(pol(c, s.key[0], s.key[1], 1400)); k.target.position.set(c[0], c[1], c[2]); k.target.updateMatrixWorld(); k.intensity = s.key[2];
    const q = k.shadow.camera, r = s.r || 420; if (q.right !== r) { q.left = -r; q.right = r; q.top = r; q.bottom = -r; q.near = 200; q.far = 2600; q.updateProjectionMatrix(); }
    [['a', s.a], ['b', s.b]].forEach(([n, p]) => { const l = o[n]; l.visible = p[3] > 0.001; l.position.copy(pol(c, p[0], p[1], p[2])); l.lookAt(c[0], c[1], c[2]); l.intensity = p[3]; l.width = p[4]; l.height = p[5]; }); o.amb.intensity = s.amb === undefined ? 0.05 : s.amb; }

  /* ---------- câble USB-C : fiche surmoulée + manchon souple annelé + gaine mate Ø3,6, tombé naturel ---------- */
  const CB = { mat: null, mold: null, mesh: null, key: '' };
  function cableMats() { if (CB.mat) return; CB.mat = new THREE.MeshPhysicalMaterial({ side: THREE.FrontSide }); set(CB.mat, 0x0b0b0c, 0.5, 0, 0.9); CB.mat.clearcoat = 0.12; CB.mat.clearcoatRoughness = 0.55; grainy(CB.mat, 9, 0.10, 0.10);
    CB.mold = new THREE.MeshPhysicalMaterial({ side: THREE.FrontSide }); set(CB.mold, 0x0c0c0d, 0.42, 0, 1); CB.mold.clearcoat = 0.18; CB.mold.clearcoatRoughness = 0.4; grainy(CB.mold, 11, 0.12, 0.10); }
  function plug() { const g = L.usbPlug; if (!g || g.userData.st) return; cableMats(); g.userData.st = 1; let mn = 1e9; g.children.forEach(o => { if (o.geometry.type === 'LatheGeometry' || o.geometry.type === 'TorusGeometry') { o.visible = false; if (o.geometry.type === 'LatheGeometry') mn = o.position.x; } });
    g.children.forEach(o => { if (o.visible && o.material.color && o.material.metalness < 0.4 && o.geometry.type === 'ExtrudeGeometry' && o.material.name !== 'hole') { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b.max.x - b.min.x > 5) o.material = CB.mold; } });
    /* manchon : profil conique à 7 gorges fines, section légèrement ovale près de la fiche */
    const pr = [[0, -0.4], [2.55, -0.4], [2.75, 0.1]], N = 7; for (let i = 0; i < N; i++) { const y0 = 0.9 + i * 1.75, r = q => 2.75 - 0.75 * Math.pow(q / 14, 0.9); pr.push([r(y0), y0], [r(y0 + 1.05), y0 + 1.05], [r(y0 + 1.2) - 0.28, y0 + 1.22], [r(y0 + 1.6) - 0.28, y0 + 1.58]); } pr.push([1.98, 13.4], [1.86, 14.2], [0, 14.2]);
    const geo = new THREE.LatheGeometry(pr.map(q => new THREE.Vector2(q[0], q[1])), 48).rotateZ(Math.PI / 2), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const k = Math.max(0, 1 + P.getX(i) / 9); P.setY(i, P.getY(i) * (1 + 0.55 * k)); } geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, CB.mold); m.position.x = mn + 0.35; m.castShadow = m.receiveShadow = true; g.add(m); g.userData.end = mn - 13.6; }
  function cable(slack) {   /* reconstruit la gaine depuis le bout du manchon jusqu'au sol, puis hors champ (repère Gc) */
    if (!L.usbPlug || !L.usbPlug.userData) return; plug(); [L.usbA, L.usbB, L.usbL].forEach(o => { if (o) o.visible = false; });
    G.updateMatrixWorld(true); const a = Gc.worldToLocal(L.usbPlug.localToWorld(V3(L.usbPlug.userData.end + 0.6, 0, 0))), b0 = Gc.worldToLocal(L.usbPlug.localToWorld(V3(L.usbPlug.userData.end - 30, 0, 0))), d = b0.sub(a).normalize();
    const key = [a.x, a.y, a.z, d.x, d.y, L.floorY, L.exT || 0].map(v => v.toFixed(2)).join(); if (key === CB.key && CB.mesh) { CB.mesh.visible = L.usbPlug.visible; return; } CB.key = key;
    const qx = a.x + d.x * 42 - 16, C1 = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(d, 46), V3(qx, a.y - 22 + d.y * 34, a.z + 3), V3(qx - 1, a.y - 120 + d.y * 50, a.z + 8)),
      C2 = new THREE.CubicBezierCurve3(C1.v3, V3(qx - 2.6, C1.v3.y - 160, C1.v3.z + 8.2), V3(qx + 10, C1.v3.y - 330, C1.v3.z + 26), V3(qx + 6, C1.v3.y - 560, C1.v3.z + 34)), C3 = new THREE.CubicBezierCurve3(C2.v3, V3(qx + 2, C2.v3.y - 230, C2.v3.z + 42), V3(qx - 10, C2.v3.y - 600, C2.v3.z + 40), V3(qx - 10, C2.v3.y - 1100, C2.v3.z + 40));
    const pts = []; [C1, C2, C3].forEach((C, i) => { const n = [40, 30, 24][i]; for (let k = i ? 1 : 0; k <= n; k++) pts.push(C.getPoint(k / n)); });
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 420, 1.8, 24, false); cableMats();
    if (!CB.mesh) { CB.mesh = new THREE.Mesh(geo, CB.mat); CB.mesh.castShadow = CB.mesh.receiveShadow = true; CB.mesh.userData._enh = 1; CB.mesh.frustumCulled = false; Gc.add(CB.mesh); } else { CB.mesh.geometry.dispose(); CB.mesh.geometry = geo; if (CB.mesh.parent !== Gc) Gc.add(CB.mesh); } CB.mesh.visible = L.usbPlug.visible; }

  /* ---------- dalle LED : puces rondes procédurales, nettes à toute distance ---------- */
  const LED_VS = 'varying vec2 vUv;void main(){vUv=uv;vec4 mvPosition=vec4(position,1.0);mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;}';
  const LED_FS = `uniform sampler2D map;uniform float gain;uniform float off;varying vec2 vUv;
    void main(){ vec2 g=vUv*vec2(128.0,64.0),c=floor(g),f=fract(g)-0.5; vec2 fw=fwidth(g); float w=max(fw.x,fw.y);
      vec3 t=texture2D(map,(c+0.5)/vec2(128.0,64.0)).rgb; t=pow(t,vec3(2.2));
      float d=length(f),r=0.34,m=smoothstep(r+0.05+w*0.6,r-0.10-w*0.6,d); float core=exp(-d*d*16.0);
      float near=1.0-smoothstep(0.30,0.75,w); vec3 e=t*mix(0.36,m*(0.55+1.1*core),near);
      vec2 q=abs(f); float pk=smoothstep(0.42+w,0.40-w,max(q.x,q.y)); vec3 body=vec3(0.0010)+vec3(0.0026)*pk*near+vec3(0.0050)*m*near;
      gl_FragColor=vec4(body*off+e*gain,1.0); }`;
  function ledMat(cv) { const t = new THREE.CanvasTexture(cv); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; const m = new THREE.ShaderMaterial({ uniforms: { map: { value: t }, gain: { value: 3.2 }, off: { value: 1 } }, vertexShader: LED_VS, fragmentShader: LED_FS, extensions: { derivatives: true } }); m.userData.lin = 1; m.toneMapped = false; return m; }

  /* ---------- chaîne de rendu ---------- */
  const HF = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  let W = 0, H = 0, rtLo = null, rtS, rtA, rtL, bl = [], quad, qs, qc; const mats = {};
  const FSQ = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}';
  const mk = (fs, u, extra) => new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: FSQ, fragmentShader: 'varying vec2 vUv;' + fs, depthTest: false, depthWrite: false }, extra || {}));
  function init() { ({ S, R, G, Gc, L } = Model3D._int()); quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); quad.frustumCulled = false; qs = new THREE.Scene(); qs.add(quad); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    mats.add = mk('uniform sampler2D t;uniform float k;uniform vec2 of;void main(){vec4 c=texture2D(t,vUv+of);c=min(max(c,0.0),vec4(24.0));gl_FragColor=c*k;}', { t: { value: null }, k: { value: 1 }, of: { value: new THREE.Vector2() } }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
    mats.down = mk('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0);s+=texture2D(t,vUv).rgb*4.0;s+=texture2D(t,vUv+px*vec2(-1,-1)).rgb;s+=texture2D(t,vUv+px*vec2(1,-1)).rgb;s+=texture2D(t,vUv+px*vec2(-1,1)).rgb;s+=texture2D(t,vUv+px*vec2(1,1)).rgb;s/=8.0;float l=max(s.r,max(s.g,s.b));s*=max(0.0,l-th)/max(l,1e-4);gl_FragColor=vec4(s,1.0);}', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0 } });
    mats.up = mk('uniform sampler2D t,b;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0);s+=texture2D(t,vUv+px*vec2(-2,0)).rgb;s+=texture2D(t,vUv+px*vec2(2,0)).rgb;s+=texture2D(t,vUv+px*vec2(0,2)).rgb;s+=texture2D(t,vUv+px*vec2(0,-2)).rgb;s+=2.0*(texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb);gl_FragColor=vec4(texture2D(b,vUv).rgb+k*s/12.0,1.0);}', { t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.9 } });
    mats.fin = mk(`uniform sampler2D t,b;uniform float ex,bk,bg,gl,gr,fd,asp,seed,shp,ovk;uniform vec2 px;uniform sampler2D ov;uniform vec2 gc;
      vec3 tm(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);} float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+seed)*43758.5453);}
      void main(){vec4 c=texture2D(t,vUv);if(shp>0.0){vec3 n=(texture2D(t,vUv+vec2(px.x,0.0)).rgb+texture2D(t,vUv-vec2(px.x,0.0)).rgb+texture2D(t,vUv+vec2(0.0,px.y)).rgb+texture2D(t,vUv-vec2(0.0,px.y)).rgb)*0.25;c.rgb=max(vec3(0.0),c.rgb+clamp(c.rgb-n,-0.12,0.12)*shp);}vec2 d=(vUv-gc)*vec2(asp,1.0);float g=exp(-dot(d,d)/(gr*gr));vec3 back=vec3(0.98,0.99,1.02)*(bg+gl*g);
        vec3 col=c.rgb+(1.0-clamp(c.a,0.0,1.0))*back+texture2D(b,vUv).rgb*bk;col=tm(col*ex)*fd;col=mix(col*12.92,1.055*pow(col,vec3(1.0/2.4))-0.055,step(0.0031308,col));
        if(ovk>0.0){vec4 o=texture2D(ov,vUv)*ovk;col=o.rgb+col*(1.0-o.a);}col+=(h(gl_FragCoord.xy)+h(gl_FragCoord.xy+17.3)-1.0)/255.0;gl_FragColor=vec4(col,1.0);}`, { t: { value: null }, b: { value: null }, ex: { value: 1 }, bk: { value: 0 }, bg: { value: 0 }, gl: { value: 0 }, gr: { value: 0.6 }, fd: { value: 1 }, asp: { value: 1.78 }, seed: { value: 0 }, shp: { value: 0 }, ovk: { value: 0 }, ov: { value: null }, px: { value: new THREE.Vector2() }, gc: { value: new THREE.Vector2(0.5, 0.5) } });
    ST.env = envMap(); S.environment = ST.env; S.background = null; Object.assign(LT, lights(S)); [L.key, L.fill, L.back, L.rimC, L.rimW, L.amb].forEach(l => { if (l) { l.visible = false; l.castShadow = false; } });
    R.shadowMap.type = ST.shadowType || THREE.PCFShadowMap; if (L.sfloor) L.sfloor.visible = false; L.floorOn = false; materials(); ST.ready = true; }
  function size(w, h, msaa) { if (w === W && h === H && rtS) return; W = w; H = h; [rtS, rtA, ...bl].forEach(r => r && r.dispose()); const so = Object.assign({ stencilBuffer: true, depthBuffer: true }, HF);
    rtS = msaa ? new THREE.WebGLMultisampleRenderTarget(w, h, so) : new THREE.WebGLRenderTarget(w, h, so); if (msaa) rtS.samples = Math.min(msaa, R.capabilities.maxSamples || 4);
    rtA = new THREE.WebGLRenderTarget(w, h, Object.assign({ depthBuffer: false, stencilBuffer: false }, HF, { type: msaa ? THREE.HalfFloatType : THREE.FloatType })); bl = []; let a = w, b = h; for (let i = 0; i < 6; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); bl.push(new THREE.WebGLRenderTarget(a, b, Object.assign({ depthBuffer: false }, HF)), new THREE.WebGLRenderTarget(a, b, Object.assign({ depthBuffer: false }, HF))); } }
  const pass = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(qs, qc); };
  /* pré-passe de profondeur : chaque pixel n'est ombré qu'une fois */
  let PZ = null, pn = 0; function prepass(q) { R.autoClear = false; if (ST.noPre) return; if (!PZ) PZ = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    if (ST.liveScan || ST.rescan || pn++ % 40 === 0 || q.scene !== prepass.s) { ST.rescan = false; prepass.s = q.scene; q.scene.traverse(o => { if (o.isMesh) { const t = [].concat(o.material).some(m => m && (m.transparent || m.isShadowMaterial)); if (t) o.layers.set(1); else o.layers.set(0); } else if (o.isLine || o.isPoints || o.isSprite) o.layers.set(1); }); }
    const su = R.shadowMap.needsUpdate, au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = false; q.scene.overrideMaterial = PZ; q.cam.layers.set(0); R.render(q.scene, q.cam); q.scene.overrideMaterial = null; q.cam.layers.enable(1); R.shadowMap.needsUpdate = su; R.shadowMap.autoUpdate = au; }
  /* rend N sous-images : step(i, n) prépare l'état (temps, caméra) et renvoie { scene, cam } */
  function render(N, step, target, sc) { const lo = sc && sc < 1 && N > 1; if (lo) { const a = Math.round(W * sc), b = Math.round(H * sc); if (!rtLo || rtLo.width !== a) { if (rtLo) rtLo.dispose(); rtLo = new THREE.WebGLRenderTarget(a, b, Object.assign({ stencilBuffer: true, depthBuffer: true }, HF)); } } const rs = lo ? rtLo : rtS; const ac = R.autoClear, tmo = R.toneMapping, cc = new THREE.Color(); R.getClearColor(cc); const ca = R.getClearAlpha(); R.toneMapping = THREE.NoToneMapping; R.outputEncoding = THREE.LinearEncoding; R.setClearColor(0x000000, 0);
    const src = N === 1 && rtS.isWebGLMultisampleRenderTarget ? rtS : rtA; if (src === rtA) { R.setRenderTarget(rtA); R.clear(); }
    for (let i = 0; i < N; i++) { const q = step(i, N); R.setRenderTarget(rs); R.clear(); prepass(q); R.render(q.scene, q.cam); if (src === rtA) { mats.add.uniforms.t.value = rs.texture; mats.add.uniforms.of.value.set(lo ? -(q.jx || 0) / W : 0, lo ? (q.jy || 0) / H : 0); mats.add.uniforms.k.value = 1 / N; pass(mats.add, rtA); } }
    R.autoClear = true; let s = src, n = bl.length / 2; for (let i = 0; i < n; i++) { const d = bl[i * 2]; mats.down.uniforms.t.value = s.texture; mats.down.uniforms.px.value.set(1 / (s.width), 1 / (s.height)); mats.down.uniforms.th.value = i ? 0 : 0.55; pass(mats.down, d); s = d; }
    let u = bl[(n - 1) * 2]; for (let i = n - 2; i >= 0; i--) { const d = bl[i * 2 + 1]; mats.up.uniforms.t.value = u.texture; mats.up.uniforms.b.value = bl[i * 2].texture; mats.up.uniforms.px.value.set(0.5 / u.width, 0.5 / u.height); pass(mats.up, d); u = d; }
    const f = mats.fin.uniforms; f.t.value = src.texture; f.b.value = u.texture; f.ex.value = ST.exposure; f.bk.value = ST.bloom; f.bg.value = ST.bg; f.gl.value = ST.glow; f.gr.value = ST.glowR; f.fd.value = ST.fade; f.asp.value = W / H; f.ovk.value = ST.ov ? 1 : 0; f.ov.value = ST.ov || null; f.shp.value = lo ? 0.7 : 0; f.px.value.set(1 / W, 1 / H); f.seed.value = (ST.seed || 0) % 10; f.gc.value.set(ST.glowC[0], ST.glowC[1]); pass(mats.fin, target || null);
    R.setRenderTarget(null); R.autoClear = ac; R.toneMapping = tmo; R.setClearColor(cc, ca); }
  Object.assign(ST, { init, size, render, lights: s => setLights(LT, s), LT, mkLights: lights, setLights, materials, cable, ledMat, pol, set, grainy, CB, get w() { return W; }, get h() { return H; } });
  window.STUDIO = ST;
})();
