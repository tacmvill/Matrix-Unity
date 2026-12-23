/* Modèle 3D détaillé du dos de la matrice HUB75 128x64 (three r128).
   Repère : x droite / y bas = VUE DE DOS en mm (origine coin haut-gauche).
   Scène : X = x - 156.5, Y = 76.5 - y, Z vers l'observateur, plan du bord arrière Z = 0. */
/* vis filetée réelle : filet ISO 60° hélicoïdal (pas p), axe Y centré, pointe chanfreinée en -Y */
window.threadGeo = function (d, p, L, o) { o = o || {}; const R = d / 2, r = R - 0.6134 * p, nT = o.seg || 20, ch = o.ch === undefined ? p * 0.8 : o.ch, y0 = -L / 2, y1 = L / 2;
  const ny = Math.max(4, Math.ceil(L / p * (o.rows || 8))), pos = [], idx = [], prof = f => { const v = (1 - Math.abs(2 * f - 1)) * 1.3 - 0.15; return v < 0 ? 0 : v > 1 ? 1 : v; };
  for (let j = 0; j <= ny; j++) { const y = y0 + (y1 - y0) * j / ny; for (let i = 0; i <= nT; i++) { const a = i / nT * Math.PI * 2; let f = (y / p - i / nT) % 1; if (f < 0) f += 1;
      let rr = r + (R - r) * prof(f); const cl = r * 0.92 + (y - y0) * 1.0; if (ch > 0 && rr > cl) rr = cl; if (o.full && y > y1 - (o.full || 0)) rr = Math.max(rr, R - 0.02);
      pos.push(rr * Math.cos(a), y, -rr * Math.sin(a)); } }
  const W = nT + 1; for (let j = 0; j < ny; j++) for (let i = 0; i < nT; i++) { const a = j * W + i, b = a + 1, c = a + W, e = c + 1; idx.push(a, b, c, b, e, c); }
  const cb = pos.length / 3; pos.push(0, y0, 0); for (let i = 0; i < nT; i++) idx.push(cb, i + 1, i);
  const ct = pos.length / 3; pos.push(0, y1, 0); for (let i = 0; i < nT; i++) idx.push(ct, ny * W + i, ny * W + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
(function () {
  const BW = 317, BH = 157, FD = 11.0, PT = 2.9, FLOOR_DX = 0, INS_OD = 5.9, INS_ID = 4.0, BOSS_D = 8.4;
  const tx = x => x - 156.5, ty = y => 76.5 - y;
  const mats = {};
  function M(key, color, rough, metal, extra) {
    if (!mats[key]) mats[key] = new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: rough, metalness: metal || 0, side: THREE.DoubleSide }, extra || {}));
    return mats[key];
  }
  let GRAIN = null;
  function grain() { /* grain fin du plastique moulé (texture de bosselage) */
    if (GRAIN) return GRAIN;
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), id = g.createImageData(n, n);
    let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n * n; i++) { const v = 110 + r() * 60 + (r() > 0.97 ? 50 : 0); id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0); GRAIN = new THREE.CanvasTexture(c); GRAIN.wrapS = GRAIN.wrapT = THREE.RepeatWrapping; GRAIN.repeat.set(0.25, 0.25); return GRAIN;
  }
  const plastic = () => M('plastic', 0x19191b, 0.78, 0, { bumpMap: grain(), bumpScale: 0.35 });
  const plastic2 = () => M('plastic2', 0x131315, 0.8, 0, { bumpMap: grain(), bumpScale: 0.3 });
  const brass = () => M('brass', 0xd1a32a, 0.32, 0.8);
  const steel = () => M('steel', 0xb9bcc0, 0.3, 0.9);
  const black = () => M('black', 0x121212, 0.6, 0);
  const pcbMat = () => M('pcb', 0x0c0c0d, 0.7, 0);

  /* ---------- chemins ---------- */
  function rrPath(X1, Y1, X2, Y2, r) {
    const p = new THREE.Path();
    if (r > 0) {
      p.moveTo(X1 + r, Y1); p.lineTo(X2 - r, Y1); p.quadraticCurveTo(X2, Y1, X2, Y1 + r);
      p.lineTo(X2, Y2 - r); p.quadraticCurveTo(X2, Y2, X2 - r, Y2); p.lineTo(X1 + r, Y2);
      p.quadraticCurveTo(X1, Y2, X1, Y2 - r); p.lineTo(X1, Y1 + r); p.quadraticCurveTo(X1, Y1, X1 + r, Y1);
    } else { p.moveTo(X1, Y1); p.lineTo(X2, Y1); p.lineTo(X2, Y2); p.lineTo(X1, Y2); p.closePath(); }
    return p;
  }
  const rectMM = (x1, y1, x2, y2, r) => rrPath(tx(x1), ty(y2), tx(x2), ty(y1), r || 0);
  function polyPath(pts) { const p = new THREE.Path(); pts.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; }
  function slab(z0, z1, holes, mat) {
    const s = new THREE.Shape();
    s.moveTo(-BW / 2, -BH / 2); s.lineTo(BW / 2, -BH / 2); s.lineTo(BW / 2, BH / 2); s.lineTo(-BW / 2, BH / 2); s.closePath();
    holes.forEach(h => s.holes.push(h));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }), mat);
    m.position.z = z0; return m;
  }
  function tube(rOut, rIn, z0, z1, mat, seg) {
    const s = new THREE.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false);
    const h = new THREE.Path(); h.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(h);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: seg || 28 }), mat);
    m.position.z = z0; return m;
  }
  function box(w, h, d, mat, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m;
  }

  /* ---------- cavités des bordures ---------- */
  function intervals(occ, lo, hi, minW) {
    occ.sort((a, b) => a[0] - b[0]);
    const merged = [];
    occ.forEach(o => { const l = merged[merged.length - 1]; if (l && o[0] <= l[1]) l[1] = Math.max(l[1], o[1]); else merged.push(o.slice()); });
    const out = []; let cur = lo;
    merged.forEach(o => { if (o[0] - cur >= minW) out.push([cur, o[0]]); cur = Math.max(cur, o[1]); });
    if (hi - cur >= minW) out.push([cur, hi]);
    return out;
  }
  function rimCavities() { /* compartiments réguliers de la bordure, séparés par des nervures de 1,2 mm */
    const I = D.inserts, P = D.plots, S = D.screwsRim, rb = 4.2 + 1.7, rp = 5.0 + 1.5, rs = 3.0 + 1.3, c = [];
    const split = (iv, lo, hi, cuts) => { /* découpe un intervalle libre en compartiments de 16 mm max */
      const out = []; let pts = [iv[0]]; const MX = (cuts && cuts.length) ? 22 : 16; (cuts || []).forEach(x => { if (x > iv[0] + 4 && x < iv[1] - 4) pts.push(x); }); pts.push(iv[1]); pts.sort((a, b) => a - b);
      for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(1, Math.ceil((b - a) / MX)), w = (b - a - (n - 1) * 1.2) / n;
        for (let j = 0; j < n; j++) out.push([a + j * (w + 1.2) + (k ? 0.6 : 0), a + j * (w + 1.2) + w - (k < pts.length - 2 ? 0.6 : 0)]); }
      return out; };
    const band = (occ, lo, hi, cuts) => [].concat(...intervals(occ, lo, hi, 4).map(iv => split(iv, lo, hi, cuts)));
    const top = [], bot = [], left = [], right = [];
    I.forEach(p => { if (p[1] < 20) top.push([p[0] - rb, p[0] + rb]); else if (p[1] > 133) bot.push([p[0] - rb, p[0] + rb]); else if (p[0] < 20) left.push([p[1] - rb, p[1] + rb]); else right.push([p[1] - rb, p[1] + rb]); });
    P.forEach(p => (p[1] < 76 ? top : bot).push([p[0] - rp, p[0] + rp]));
    S.forEach(p => { if (p[1] < 10) top.push([p[0] - rs, p[0] + rs]); else if (p[1] > 143) bot.push([p[0] - rs, p[0] + rs]); else if (p[0] < 10) left.push([p[1] - rs, p[1] + rs]); else right.push([p[1] - rs, p[1] + rs]); });
    band(top, -0.8, 313.8, [140.5, 172.5, 241.5, 263]).forEach(a => c.push([a[0], -0.8, a[1], 13.4]));
    band(bot, -0.8, 313.8, [140.5, 172.5]).forEach(a => c.push([a[0], 139.6, a[1], 153.8]));
    band(left, 14.6, 138.4).forEach(a => c.push([-0.8, a[0], 11.8, a[1]]));
    band(right, 14.6, 138.4).forEach(a => c.push([299.2, a[0], 313.8, a[1]]));
    return c;
  }

  /* ---------- composants ---------- */
  function hub75(sign) {
    const g = new THREE.Group(), L = 27.9, W = 10.2, H = 10.0, wl = 1.4, we = 2.2;   /* connecteur mâle HUB75 : 10 mm de haut (mesuré) */
    const mat = black();
    g.add(box(W, L, 1.4, mat, 0, 0, 0.7));
    [-1, 1].forEach(s => g.add(box(W, we, H, mat, 0, s * (L / 2 - we / 2), H / 2)));
    g.add(box(wl, L - 2 * we, H, mat, -sign * (W / 2 - wl / 2), 0, H / 2));
    const seg = (L - 2 * we - 6.4) / 2;
    [-1, 1].forEach(s => g.add(box(wl, seg, H, mat, sign * (W / 2 - wl / 2), s * (3.2 + seg / 2), H / 2)));
    g.add(box(wl, 6.4, 2.6, mat, sign * (W / 2 - wl / 2), 0, 1.3 + 1.2));
    const pinM = steel();
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) {
      const x = (j ? 1 : -1) * 1.27, y = (i - 3.5) * 2.54;
      g.add(box(0.64, 0.64, 7.2, pinM, x, y, 1.0 + 3.6 - 0.2));
      const dir = j ? 1 : -1;
      g.add(box(2.4, 0.5, 0.28, pinM, dir * (W / 2 + 0.8), y, 0.14));
      g.add(box(0.5, 0.5, 1.2, pinM, dir * (W / 2 - 0.2), y, 0.7));
    }
    return g;
  }
  function power() { /* embase VH 4 points : socle 16 x 6 x 5 mm (mesuré), broches, pattes CMS côté VCC/GND */
    const g = new THREE.Group(), L = 16, W = 6, mat = black(), m = steel();
    g.add(box(W, L, 5, mat, 0, 0, 2.5));
    g.add(box(1.2, L, 9.5, mat, W / 2 - 0.6, 0, 4.75));
    for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 3.96;
      g.add(box(1.14, 0.64, 9.5, m, -0.4, y, 5 + 4.2)); g.add(box(2.6, 1.6, 0.3, m, -(W / 2 + 1.2), y, 0.15)); g.add(box(0.6, 1.6, 1.4, m, -(W / 2 + 0.1), y, 0.7)); }
    return g;
  }
  function elco() {
    const g = new THREE.Group(), s = new THREE.Shape(), a = 3.65, c = 1.1;
    [[-a + c, -a], [a - c, -a], [a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c]].forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]));
    s.closePath();
    g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }), M('elbase', 0x15151a, 0.6, 0)));
    const can = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 3.9, 28), M('elcan', 0x8c8f94, 0.35, 0.85));
    can.rotation.x = Math.PI / 2; can.position.z = 1.5 + 1.95; g.add(can);
    const top = new THREE.Mesh(new THREE.CircleGeometry(2.9, 28), M('eltop', 0xc9ccd0, 0.3, 0.9)); top.position.z = 5.42; g.add(top);
    const pol = new THREE.Mesh(new THREE.CircleGeometry(2.9, 28, Math.PI / 2, Math.PI), M('elpol', 0x101012, 0.6, 0)); pol.position.z = 5.43; g.add(pol);
    return g;
  }


  /* ---------- détails : puces 74HC245, passifs, flèches, logo, étiquettes, sérigraphie ---------- */
  function labelPlane(txt, w, h, x, y, z, rot, col) {
    const c = document.createElement('canvas'), pw = 256, ph = Math.max(32, Math.round(256 * h / w)); c.width = pw; c.height = ph;
    const g = c.getContext('2d'); g.clearRect(0, 0, pw, ph); g.fillStyle = col || '#e8e8e8'; g.font = 'bold ' + Math.round(ph * 0.72) + 'px Arial,sans-serif';
    g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(txt, pw / 2, ph / 2, pw - 6);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.position.set(tx(x), ty(y), z); m.rotation.z = rot || 0; return m;
  }
  function tssop(nLegs, bw, bh, mat) { /* puce verticale : corps bw x bh, pattes sur les côtés gauche/droite */
    const g = new THREE.Group(); g.add(box(bw, bh, 1.0, mat, 0, 0, 0.5 + 0.1));
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), M('chipdot', 0x555558, 0.6, 0)); dot.position.set(-bw / 2 + 0.8, bh / 2 - 0.8, 1.11); g.add(dot);
    const pitch = (bh - 1.2) / (nLegs - 1);
    for (let i = 0; i < nLegs; i++) for (let s = -1; s <= 1; s += 2) {
      g.add(box(0.9, 0.22, 0.2, steel(), s * (bw / 2 + 0.35), bh / 2 - 0.6 - i * pitch, 0.22));
      g.add(box(0.5, 0.2, 0.5, steel(), s * (bw / 2 + 0.08), bh / 2 - 0.6 - i * pitch, 0.4));
    }
    return g;
  }
  function smd(w, h, bodyCol, endCol) { /* condensateur / résistance CMS */
    const g = new THREE.Group(); const e = 0.28 * w;
    g.add(box(w - 2 * e, h, 0.5, M('smd' + bodyCol, bodyCol, 0.6, 0), 0, 0, 0.3));
    [-1, 1].forEach(s => g.add(box(e, h + 0.05, 0.55, M('smdend', endCol, 0.3, 0.8), s * (w / 2 - e / 2), 0, 0.3)));
    return g;
  }
  /* ---- sérigraphie vectorielle nette : texture du fond de carte, 16 px/mm ---- */
  const SC = 16;
  const ESD = new Image(); ESD.onload = () => { if (L.sil) { L.sil.material.map = floorTexture(); L.sil.material.needsUpdate = true; draw(); } }; ESD.src = 'esd.png';
  function floorTexture() {
    const c = document.createElement('canvas'); c.width = BW * SC; c.height = BH * SC; const g = c.getContext('2d');
    g.setTransform(SC, 0, 0, SC, 2 * SC, 2 * SC); /* repère : bord réel du dos à -2 mm (dos 317 x 157) */
    g.fillStyle = '#0c0c0d'; g.fillRect(-2, -2, BW, BH);
    g.strokeStyle = 'rgba(255,255,255,0.028)'; g.lineWidth = 0.12;
    for (let y = 0; y < BH; y += 0.45) { g.beginPath(); g.moveTo(0, y); g.lineTo(BW, y); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.10)';
    for (let x = 3; x < BW; x += 2.54) for (let y = 3; y < BH; y += 2.54) { g.beginPath(); g.arc(x + ((y / 2.54 | 0) % 2) * 1.27, y, 0.1, 0, 7); g.fill(); }
    const W = '#f1f1ef', FONT = '"Arial Narrow","Liberation Sans Narrow","DejaVu Sans Condensed",Arial,sans-serif';
    const T = (t, x, y, sz, rot, al) => { g.save(); g.translate(x, y); g.rotate(rot || 0); g.fillStyle = W; g.font = '600 ' + sz + 'px ' + FONT; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
    const hatch = (path, x0, y0, x1, y1, step) => { g.save(); g.clip(path); g.strokeStyle = W; g.lineWidth = 0.17; for (let y = y0; y < y1; y += step) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); } g.restore(); };
    const capSym = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot || 0); g.strokeStyle = W; g.lineWidth = 0.2; g.beginPath(); g.arc(0, 0, 0.95, 0.5, 5.8); g.stroke(); g.beginPath(); g.moveTo(-1.4, -0.7); g.lineTo(-1.4, 0.7); g.stroke(); g.restore(); };
    const resSym = (x, y) => { g.strokeStyle = W; g.lineWidth = 0.2; g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x - 0.9, y); g.moveTo(x + 0.9, y); g.lineTo(x + 1.5, y); g.stroke(); g.strokeRect(x - 0.9, y - 0.55, 1.8, 1.1); };
    const elSym = (x, y, name, pop) => { /* empreinte de condensateur électrolytique (rond coupé + polarité) */
      g.strokeStyle = W; g.lineWidth = 0.28; g.beginPath(); g.arc(x, y, 3.3, 0.6, 5.7); g.stroke();
      g.beginPath(); g.moveTo(x - 3.4, y - 1.2); g.lineTo(x - 3.4, y + 1.2); g.moveTo(x + 3.4, y - 3.4); g.lineTo(x + 3.4, y + 3.4); g.stroke(); g.lineWidth = 0.22; g.strokeRect(x - 3.3, y - 3.3, 6.6, 6.6);
      g.fillStyle = W; g.fillRect(x - 3, y - 0.2, 6, 0.4); T('+', x - 1.9, y - 1.8, 1.9);
      if (!pop) { g.fillStyle = '#c9783a'; g.fillRect(x - 3.8, y - 0.55, 2.6, 1.1); g.fillRect(x + 1.2, y - 0.55, 2.6, 1.1); }
      T(name, x, y + 5.2, 2.0); };
    /* flèches hachurées (pointe vers le haut) */
    const arrow = (x, y, k, rot) => { g.save(); g.translate(x, y); g.rotate(rot || 0); const p = new Path2D(); [[0, -4.2], [3.6, 0.4], [1.5, 0.4], [1.5, 4.2], [-1.5, 4.2], [-1.5, 0.4], [-3.6, 0.4]].forEach((q, i) => i ? p.lineTo(q[0] * k, q[1] * k) : p.moveTo(q[0] * k, q[1] * k)); p.closePath(); g.lineWidth = 0.26; g.strokeStyle = W; g.stroke(p); hatch(p, -5, -5, 5, 5, 0.38); g.restore(); };
    [[78.5, 31], [238.5, 31], [78, 126], [240.5, 126.5]].forEach(p => arrow(p[0], p[1], 1, 0));
    /* logos ESD */
    const esd = (x, y) => { if (ESD.complete && ESD.naturalWidth) g.drawImage(ESD, x - 7.75, y - 7.05, 15.5, 14.1); };
    esd(81, 66); esd(231.5, 65.5);
    /* empreintes de condensateurs CMS (non soudés) : deux pastilles arrondies */
    const capFp = (x, y) => { g.strokeStyle = W; g.lineWidth = 0.17; g.beginPath(); g.moveTo(x - 0.35, y - 0.55); g.lineTo(x - 0.75, y - 0.55); g.arc(x - 0.75, y, 0.55, -Math.PI / 2, Math.PI / 2, true); g.lineTo(x - 0.35, y + 0.55); g.moveTo(x + 0.35, y - 0.55); g.lineTo(x + 0.75, y - 0.55); g.arc(x + 0.75, y, 0.55, -Math.PI / 2, Math.PI / 2, false); g.lineTo(x + 0.35, y + 0.55); g.stroke(); };
    const resFp = (x, y) => { g.strokeStyle = W; g.lineWidth = 0.17; g.strokeRect(x - 1.05, y - 0.62, 2.1, 1.24); };
    /* 48 drivers FM6124 : 8 colonnes x 6 rangées, repères, condensateur + résistance */
    const rowName = ['UR', 'UR', 'UG', 'UG', 'UB', 'UB'], rowOff = [8, 0, 0, 8, 0, 8], showLbl = [false, true, false, true, false, true];
    D.chipY.forEach((cy, r) => D.chipX.forEach((cx, c) => {
      const n = c + 1 + rowOff[r], nm = rowName[r] + n, cn = 'C' + (r * 8 + c + 1);
      g.strokeStyle = W; g.lineWidth = 0.2;
      [[-2.9, -0.7], [0.7, 2.9]].forEach(s => { g.beginPath(); g.moveTo(cx + s[0], cy + 4.45); g.lineTo(cx + s[1], cy + 4.45); g.moveTo(cx + s[0], cy - 4.45); g.lineTo(cx + s[1], cy - 4.45); g.stroke(); });
      g.fillStyle = W; g.beginPath(); g.arc(cx - 2.9, cy - 4.9, 0.25, 0, 7); g.fill();
      capFp(cx + 4.5, cy - 3.0); resFp(cx + 7.0, cy - 3.0);
      T(cn, cx + 4.55, cy + 0.9, 1.55, Math.PI / 2);
      if (showLbl[r]) { T(nm, cx - 4.6, cy - 5.7, 1.9); T('R' + nm.slice(1), cx + 7.6, cy - 5.0, 1.6); }
    }));
    /* 74HC245 U1..U3 et U4 (SOP-16) */
    [['U1', 60, 71.5, 'C65', 66.6, 67.4], ['U2', 60, 81.5, 'C66', 66.6, 77.4], ['U3', 80.5, 81.5, 'C67', 86.2, 77.4]].forEach(u => {
      T(u[0], u[1] - 4.4, u[2] - 4.8, 1.9); capFp(u[4], u[5]); T(u[3], u[4] + 1.8, u[5], 1.7, 0, 'left');
      g.strokeStyle = W; g.lineWidth = 0.2; g.strokeRect(u[1] - 3.6, u[2] - 2.6, 7.2, 5.2); g.fillStyle = W; g.beginPath(); g.arc(u[1] - 4.3, u[2] + 2.9, 0.25, 0, 7); g.fill(); });
    T('U4', 126.6, 60.6, 1.9, Math.PI / 2); capFp(129.8, 65.5); T('C68', 131.6, 65.5, 1.7, 0, 'left');
    g.strokeStyle = W; g.lineWidth = 0.2; g.strokeRect(115.6, 61.3, 10.8, 4.4);
    /* condensateurs électrolytiques : soudés (repère) et empreintes vides */
    const elFp = (x, y, pads) => { g.strokeStyle = W; g.lineWidth = 0.26; g.beginPath(); g.moveTo(x - 3.4, y - 3.4); g.lineTo(x + 2.2, y - 3.4); g.lineTo(x + 3.4, y - 2.2); g.lineTo(x + 3.4, y - 1.1); g.moveTo(x + 3.4, y + 1.1); g.lineTo(x + 3.4, y + 2.2); g.lineTo(x + 2.2, y + 3.4); g.lineTo(x - 3.4, y + 3.4); g.lineTo(x - 3.4, y + 1.1); g.moveTo(x - 3.4, y - 1.1); g.lineTo(x - 3.4, y - 3.4); g.stroke();
      g.beginPath(); g.arc(x, y, 3.0, 0, 7); g.stroke(); g.save(); g.beginPath(); g.arc(x, y, 3.0, 0, 7); g.clip(); hatch(new Path2D('M' + (x - 3) + ' ' + (y + 0.4) + 'h6v3h-6z'), x - 3, y, x + 3, y + 3.2, 0.33); g.restore();
      T('+', x - 1.8, y - 1.6, 1.8);
      if (pads) { g.fillStyle = pads; g.fillRect(x - 4.3, y - 0.6, 3.0, 1.2); g.fillRect(x + 1.3, y - 0.6, 3.0, 1.2); } };
    const CU = '#c98048', TIN = '#cfd1d3';
    [['CE1', 27.5, 25.5, 32, 30.6, 0], ['CE2', 122, 25.8, 122, 31.4, 0], ['CE4', 288.5, 25.5, 282.4, 30.6, 0], ['CE9', 27.5, 125, 31.6, 120.6, 0], ['CE10', 121.5, 125.5, 121.5, 120.4, 0], ['CE12', 287.5, 126, 283, 121, 0],
     ['CE6', 193.5, 62.5, 193.5, 57.4, Math.PI], ['CE7', 193.5, 88.5, 193.5, 83.6, Math.PI]].forEach(e => { elFp(e[1], e[2], null); T(e[0], e[3], e[4], 2.0, e[5]); });
    [['CE3', 195.5, 25.5, 195.8, 30.8, 0, TIN], ['CE5', 225.5, 77, 225.2, 72.4, 0, CU], ['CE8', 133.5, 77, 133.6, 82.3, 0, CU], ['CE11', 195.5, 126, 195.5, 131.2, Math.PI, TIN], ['CE13', 96, 77, 96, 82.4, 0, CU]].forEach(e => { elFp(e[1], e[2], e[6]); T(e[0], e[3], e[4], 2.0, e[5]); });
    /* marquages divers */
    T('26 10.', 247, 73.6, 3.0); T('S-PV1.0.', 255.5, 83.6, 3.1); g.strokeStyle = W; g.lineWidth = 0.2; g.strokeRect(12.6, 84.2, 1.6, 1.4); T('OE', 15.4, 84.9, 1.6, 0, 'left'); T('HUB75', 30.4, 89.6, 1.8);
    /* connecteurs : IN à gauche, OUT à droite */
    const hubSym = (x, y, name, side) => { g.strokeStyle = W; g.lineWidth = 0.28; g.beginPath(); g.moveTo(x - 6.6 * side, y - 14.8); g.lineTo(x + 5.2 * side, y - 14.8); g.lineTo(x + 5.2 * side, y - 13.2); g.stroke(); g.beginPath(); g.moveTo(x - 6.6 * side, y + 14.8); g.lineTo(x + 5.2 * side, y + 14.8); g.lineTo(x + 5.2 * side, y + 13.2); g.stroke(); g.fillStyle = W; T(name, x + 0.6 * side, y - 16.4, 2.2); };
    hubSym(D.hub[0][0] + 2, D.hub[0][1], 'IN', 1); hubSym(D.hub[1][0] - 2, D.hub[1][1], 'OUT', -1);
    const P = D.power[0]; g.save(); g.strokeStyle = W; g.lineWidth = 0.28; g.beginPath(); g.moveTo(P[0] - 5.6, P[1] - 8.4); g.lineTo(P[0] - 5.6, P[1] + 9.2); g.lineTo(P[0] + 4.8, P[1] + 9.2); g.lineTo(P[0] + 4.8, P[1] + 8.4); g.stroke(); g.restore();
    T('POWER', P[0] + 7.6, P[1], 2.4, Math.PI / 2); T('VCC', P[0] - 8.0, P[1] - 4.6, 2.2, Math.PI / 2); T('GND', P[0] - 8.0, P[1] + 4.6, 2.2, Math.PI / 2);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 16; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
  }
  function decal(w, h, draw, x, y, z, rot) { /* marquage net posé sur une face */
    const c = document.createElement('canvas'); c.width = Math.round(w * 90); c.height = Math.round(h * 90); const g = c.getContext('2d'); g.scale(90, 90); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(x, y, z); m.rotation.z = rot || 0; return m;
  }
  function textTex(lines, w, h, opt) { /* texture nette de texte (marquage de boîtier, etc.) */
    opt = opt || {}; const k = opt.k || 60, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d');
    g.fillStyle = opt.bg || 'rgba(0,0,0,0)'; g.fillRect(0, 0, c.width, c.height); g.scale(k, k);
    g.fillStyle = opt.fg || '#bdbdbd'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((t, i) => { g.font = (opt.weight || '600') + ' ' + (opt.size || h / (lines.length + 0.6)) + 'px ' + (opt.font || 'Arial,sans-serif'); g.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (opt.lh || h / (lines.length + 0.3)), w * 0.96); });
    const t = new THREE.CanvasTexture(c); t.anisotropy = 16; return t;
  }
  function addDetails() {
    const g = new THREE.Group(); L.detail = g; L.floor.add(g); const Z = -FD;
    /* fond de carte vectoriel net */
    const sil = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.72, metalness: 0 }));
    sil.position.z = Z + 0.03; g.add(sil); L.sil = sil;
    const chipM = M('chip74', 0x141416, 0.45, 0), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    /* 48 drivers FM6124 (TSSOP-24) */
    const pos = []; D.chipY.forEach(y => D.chipX.forEach(x => pos.push([x, y])));
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(4.4, 7.8, 1.0), chipM, pos.length);
    const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.24, 0.18), steel(), pos.length * 24);
    const knee = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.24, 0.55), steel(), pos.length * 24);
    const mkT = textTex(['FM 6124HJ', 'C004532'], 4.2, 6.6, { size: 0.62, lh: 0.9, fg: '#9a9a9a', font: '"Arial Narrow",Arial,sans-serif' });
    const mark = new THREE.InstancedMesh(new THREE.PlaneGeometry(6.6, 4.2), new THREE.MeshBasicMaterial({ map: mkT, transparent: true, depthWrite: false }), pos.length);
    const dot = new THREE.InstancedMesh(new THREE.CircleGeometry(0.32, 12), M('chipdot', 0x2c2c2f, 0.7, 0), pos.length);
    const rz = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    let k = 0;
    pos.forEach((p, i) => {
      const X = tx(p[0]), Y = ty(p[1]);
      mm.makeTranslation(X, Y, Z + 0.62); body.setMatrixAt(i, mm);
      mm.compose(new THREE.Vector3(X, Y, Z + 1.125), rz, one); mark.setMatrixAt(i, mm);
      mm.makeTranslation(X - 1.4, Y + 3.1, Z + 1.13); dot.setMatrixAt(i, mm);
      for (let j = 0; j < 12; j++) for (let s = -1; s <= 1; s += 2) { const yy = Y + 3.575 - j * 0.65; mm.makeTranslation(X + s * 2.95, yy, Z + 0.09); legs.setMatrixAt(k, mm); mm.makeTranslation(X + s * 2.4, yy, Z + 0.4); knee.setMatrixAt(k, mm); k++; }
    });
    [body, legs, knee, mark, dot].forEach(m => g.add(m));
    /* résistances 0603 soudées (corps noir + bouts étamés) */
    const rb = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.8, 0.45), M('resmat', 0x121214, 0.5, 0), pos.length), re = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.82, 0.47), M('smdend', 0xcfd0d2, 0.3, 0.85), pos.length * 2);
    const rmT = textTex(['R50'], 0.9, 0.7, { size: 0.42, fg: '#d8d8d8' });
    const rm = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.7), new THREE.MeshBasicMaterial({ map: rmT, transparent: true, depthWrite: false }), pos.length);
    pos.forEach((p, i) => { const X = tx(p[0] + 7.0), Y = ty(p[1] - 3.0); mm.makeTranslation(X, Y, Z + 0.26); rb.setMatrixAt(i, mm); mm.makeTranslation(X, Y, Z + 0.5); rm.setMatrixAt(i, mm); [-1, 1].forEach((s, j) => { mm.makeTranslation(X + s * 0.65, Y, Z + 0.27); re.setMatrixAt(i * 2 + j, mm); }); });
    [rb, re, rm].forEach(m => g.add(m));
    /* 74HC245 (TSSOP-20 horizontaux) */
    [[60, 71.5], [60, 81.5], [80.5, 81.5]].forEach(u => {
      const c = tssop(10, 4.4, 6.5, chipM); c.rotation.z = Math.PI / 2; c.position.set(tx(u[0]), ty(u[1]), Z); g.add(c);
      const d = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.2), new THREE.MeshBasicMaterial({ map: textTex(['HC245', 'KAJ'], 6.2, 4.2, { size: 0.9, lh: 1.15, fg: '#a5a5a5' }), transparent: true, depthWrite: false }));
      d.position.set(tx(u[0]), ty(u[1]), Z + 1.12); g.add(d);
    });
    /* U4 : SOP-16 */
    { const c = new THREE.Group(); c.add(box(9.9, 3.9, 1.5, chipM, 0, 0, 0.85));
      for (let i = 0; i < 8; i++) for (let s = -1; s <= 1; s += 2) { const xx = -4.445 + i * 1.27; c.add(box(0.42, 1.1, 0.2, steel(), xx, s * 2.75, 0.12)); c.add(box(0.42, 0.25, 0.7, steel(), xx, s * 2.1, 0.5)); }
      const d = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 3.4), new THREE.MeshBasicMaterial({ map: textTex(['74HC138', 'T1809'], 9.4, 3.4, { size: 1.0, lh: 1.25, fg: '#a5a5a5' }), transparent: true, depthWrite: false })); d.position.z = 1.61; c.add(d);
      c.position.set(tx(121), ty(63.5), Z); g.add(c); }
    /* étiquette blanche + QR */
    {
      const c = document.createElement('canvas'); c.width = 1620; c.height = 480; const x = c.getContext('2d'); x.fillStyle = '#f4f4f0'; x.fillRect(0, 0, 1620, 480);
      x.fillStyle = '#1a1a1a'; x.font = '82px "Liberation Serif","Times New Roman",serif'; x.textBaseline = 'middle'; x.fillText('AGSP2.5-260706-5000', 380, 150); x.fillText('SN:01787', 380, 340);
      let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, q = 21, qs = 15, qx = 40, qy = 82;
      for (let i = 0; i < q; i++) for (let j = 0; j < q; j++) { const fi = (a, b) => i >= a && i < a + 7 && j >= b && j < b + 7; let on; const f = fi(0, 0) ? [0, 0] : fi(14, 0) ? [14, 0] : fi(0, 14) ? [0, 14] : null; if (f) { const u = i - f[0], v = j - f[1]; on = u === 0 || u === 6 || v === 0 || v === 6 || (u >= 2 && u <= 4 && v >= 2 && v <= 4); } else on = rnd() > 0.5; if (on) x.fillRect(qx + i * qs, qy + j * qs, qs, qs); }
      const t = new THREE.CanvasTexture(c); t.anisotropy = 16;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(40.5, 12), new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 })); m.position.set(tx(215.5 + 20.25), ty(80.5 + 6), Z + 0.1); g.add(m);
    }
  }
  /* ---------- détails moulés du cadre : vis, plots, ergots, textes en relief ---------- */
  function phillips(zTop, rHead, recess) { /* vis cruciforme noire dans son lamage */
    const g = new THREE.Group(), sm = M('screwblk', 0x202022, 0.35, 0.75);
    if (recess) g.add(tube(recess, rHead + 0.25, zTop - 2.2, zTop, plastic2(), 28));
    const h = new THREE.Mesh(new THREE.CylinderGeometry(rHead * 0.82, rHead, 0.9, 24), sm); h.rotation.x = Math.PI / 2; h.position.z = zTop - 2.2 + 0.45; g.add(h);
    const cm = M('slot', 0x050505, 0.9, 0);
    g.add(box(rHead * 1.1, 0.34, 0.04, cm, 0, 0, zTop - 2.2 + 0.92)); g.add(box(0.34, rHead * 1.1, 0.04, cm, 0, 0, zTop - 2.2 + 0.92));
    return g;
  }
  function moldDecal(draw, w, h, x, y, z, rot) { /* relief moulé : texture de bosselage + léger éclaircissement */
    const k = 40, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(k, k); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; draw(g, w, h);
    const bump = new THREE.CanvasTexture(c);
    const c2 = document.createElement('canvas'); c2.width = c.width; c2.height = c.height; const g2 = c2.getContext('2d'); g2.drawImage(c, 0, 0);
    const id = g2.getImageData(0, 0, c2.width, c2.height), d = id.data; for (let i = 0; i < d.length; i += 4) { const v = d[i] / 255; d[i + 3] = Math.round(v * 255); d[i] = d[i + 1] = d[i + 2] = 52; } g2.putImageData(id, 0, 0);
    const col = new THREE.CanvasTexture(c2); col.anisotropy = 8; bump.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: col, bumpMap: bump, bumpScale: 0.9, transparent: true, depthWrite: false, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.position.set(tx(x), ty(y), z); m.rotation.z = rot || 0; return m;
  }
  function addMolding() {
    const g = new THREE.Group(); L.molding = g; L.frame.add(g);
    /* fond plastique des cavités de la bordure */
    /* vis de bordure (au fond des cavités) et des colonnes */
    D.screwsRim.forEach(p => { const s = phillips(-6.3, 1.9, 0); s.position.set(tx(p[0]), ty(p[1]), 0); g.add(s); });
    D.posts.forEach(p => {
      const c = new THREE.Group(); c.position.set(tx(p[0]), ty(p[1]), 0);
      const col = tube(3.3, 2.3, -FD + 0.2, -0.4, plastic(), 32); c.add(col);
      const s = phillips(-1.2, 1.85, 0); c.add(s); c.add(new THREE.Mesh(new THREE.CircleGeometry(2.3, 24), plastic2()).translateZ(-3.4));
      g.add(c);
    });
    /* ergots de centrage */
    D.pegs.forEach(p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 7.2, 20), plastic()); m.rotation.x = Math.PI / 2; m.position.set(tx(p[0]), ty(p[1]), -8.5 + 3.6 + 1.4); g.add(m); const t = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 0.6, 20), plastic()); t.rotation.x = Math.PI / 2; t.position.set(tx(p[0]), ty(p[1]), -8.5 + 7.2 + 1.7); g.add(t); });
    /* textes et logos en relief */
    g.add(moldDecal((c, w, h) => { c.font = '600 4.6px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P2.5-C', w / 2, h / 2 + 0.2); }, 20, 6, 252.2, 6.3, -8.45, 0));
    g.add(moldDecal((c, w, h) => { c.font = '600 3.0px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P2.5-160X320', w / 2, h / 2 + 0.1); }, 26, 4, 147.6, 30, 0.03, Math.PI / 2));
    g.add(moldDecal((c, w, h) => { c.font = '500 4.0px "Noto Sans CJK SC","Microsoft YaHei","PingFang SC","SimHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('铭鼎', w / 2, h / 2); }, 10, 5, 147.8, 117, 0.03, -Math.PI / 2));
    g.add(moldDecal((c, w, h) => { c.font = '500 4.0px "Noto Sans CJK SC","Microsoft YaHei","PingFang SC","SimHei",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('系列', w / 2, h / 2); }, 10, 5, 165.2, 117, 0.03, -Math.PI / 2));
    g.add(moldDecal((c, w, h) => { c.lineWidth = 0.45; c.beginPath(); c.arc(w / 2, h / 2, 3.3, 0, 7); c.stroke(); c.font = '700 4px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('B', w / 2, h / 2 + 0.2); c.beginPath(); c.moveTo(w / 2 - 2.2, h / 2 - 2.3); c.lineTo(w / 2 + 2.2, h / 2 - 2.3); c.stroke(); }, 8, 8, 45.9, 6.3, -8.45, 0));
    /* repère de flèche moulé près des grandes baies */
    [[108.6, 104.5], [204.8, 104.5]].forEach(p => g.add(moldDecal((c, w, h) => { c.lineWidth = 0.35; c.beginPath(); c.moveTo(w / 2, 0.6); c.lineTo(w / 2, h - 1.2); c.moveTo(w / 2 - 1.2, h - 2.6); c.lineTo(w / 2, h - 0.8); c.lineTo(w / 2 + 1.2, h - 2.6); c.stroke(); }, 3.4, 6, p[0], p[1], 0.03, 0)));
  }
  function addFront() { /* face avant : 128 x 64 LED au pas de 2,5 mm */
    const px = 16, c = document.createElement('canvas'); c.width = 128 * px; c.height = 64 * px; const g = c.getContext('2d');
    g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < 128; i++) for (let j = 0; j < 64; j++) { const x = i * px + 3, y = j * px + 3, s = px - 6; g.fillStyle = '#8f8c86'; g.beginPath(); g.moveTo(x + 2, y); g.arcTo(x + s, y, x + s, y + s, 2); g.arcTo(x + s, y + s, x, y + s, 2); g.arcTo(x, y + s, x, y, 2); g.arcTo(x, y, x + s, y, 2); g.fill(); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + 3, y + 3, s - 6, s - 6); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 16;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(320, 160), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); m.rotation.y = Math.PI; m.position.z = -FD - PT - 0.05; L.front = m; G.add(m);
  }


  /* ---------- carte PIXELCORE S3 (importée du projet KiCad / EasyEDA) ---------- */
  const CARTE = { cx: 103, cy: 80.9, z: 9.8, rot: 0, flip: false, loaded: false };
  const BOARD_C = [57.25, 50.5], BOARD_HOLES = [[92.456, 26.67], [22.86, 74.676], [22.86, 32.2], [92.456, 74.676]];
  function usbC() { /* embase USB-C GCT USB4105 (CMS, horizontale) : coque inox en stade, languette noire à contacts dorés */
    const g = new THREE.Group(), st = M('usbshell', 0xd8dbe0, 0.3, 0.55), dk = M('usbin', 0x0a0a0b, 0.8, 0), gold = M('gold', 0xd4a640, 0.3, 0.9), pl = M('usbpl', 0x151517, 0.6, 0);
    const stad = (hw, hh) => { const s = new THREE.Shape(), r = hh; s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.absarc(hw - r, 0, r, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-hw + r, hh); s.absarc(-hw + r, 0, r, Math.PI / 2, Math.PI * 1.5, false); return s; };
    const holeP = (hw, hh) => { const p = new THREE.Path(), r = hh; p.moveTo(-hw + r, -hh); p.absarc(-hw + r, 0, r, Math.PI * 1.5, Math.PI / 2, true); p.lineTo(hw - r, hh); p.absarc(hw - r, 0, r, Math.PI / 2, -Math.PI / 2, true); p.closePath(); return p; };
    const orient = m => { m.rotation.set(0, Math.PI / 2, 0); const w = new THREE.Group(); w.rotation.x = Math.PI / 2; w.add(m); return w; };
    const sh = stad(4.47, 1.63); sh.holes.push(holeP(4.17, 1.33));
    g.add(orient(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 7.35, bevelEnabled: false, curveSegments: 18 }), st)));
    const lip = stad(4.6, 1.76); lip.holes.push(holeP(4.17, 1.33)); g.add(orient(new THREE.Mesh(new THREE.ExtrudeGeometry(lip, { depth: 0.35, bevelEnabled: false, curveSegments: 18 }), st)));
    const backW = orient(new THREE.Mesh(new THREE.ExtrudeGeometry(stad(4.17, 1.33), { depth: 0.6, bevelEnabled: false, curveSegments: 18 }), dk)); backW.position.x = 6.4; g.add(backW);
    g.add(box(4.6, 6.7, 0.62, pl, 4.1, 0, 0));                                   /* languette */
    for (let i = 0; i < 12; i++) [-1, 1].forEach(s => g.add(box(2.6, 0.25, 0.05, gold, 3.2, (i - 5.5) * 0.5, s * 0.33)));
    g.add(box(6.6, 7.6, 0.08, st, 3.8, 0, 1.66));                                /* tôle supérieure emboutie */
    [-1, 1].forEach(s => { g.add(box(1.1, 0.35, 2.6, st, 1.6, s * 4.5, -1.6)); g.add(box(1.1, 0.35, 2.6, st, 5.9, s * 4.5, -1.6)); });   /* pattes de masse */
    for (let i = 0; i < 12; i++) g.add(box(0.9, 0.3, 0.12, gold, 7.9, (i - 5.5) * 0.62, -1.57));                                        /* broches CMS arrière */
    g.position.set(6.4, 41.7, 1.6 + 1.63); return g;
  }
  function addCarte() {
    const g = new THREE.Group(); L.carte = g; G.add(g);
    const inner = new THREE.Group(); inner.position.set(-BOARD_C[0], -BOARD_C[1], 0); g.add(inner);
    /* PCB nu + dessin des Gerber */
    const body = new THREE.Mesh(new THREE.BoxGeometry(100.5, 67, 1.6), new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.6 }));
    body.position.set(57.25, 50.5, 0.8); inner.add(body);
    const tex = new THREE.TextureLoader().load('pcb/top.png'); tex.anisotropy = 16; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(100.754, 67.255), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    top.position.set(57.25, 50.4995, 1.62); inner.add(top);
    /* verso : dessin des Gerber face dessous (image déjà vue de dessous, donc plan retourné) */
    const tb = new THREE.TextureLoader().load('pcb/bot.png'); tb.anisotropy = 16; tb.minFilter = THREE.LinearMipmapLinearFilter;
    const bot = new THREE.Mesh(new THREE.PlaneGeometry(100.754, 67.255), new THREE.MeshStandardMaterial({ map: tb, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    bot.rotation.y = Math.PI; bot.position.set(57.25, 50.4995, -0.02); inner.add(bot);
    /* entretoises sous les 4 trous M2 */
    BOARD_HOLES.forEach(h => { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 1, 20), steel()); c.rotation.x = Math.PI / 2; c.position.set(h[0], h[1], -0.5); c.userData.stand = true; inner.add(c); });
    /* composants 3D */
    const loadBin = (u, T) => fetch(u).then(r => r.arrayBuffer()).then(b => new T(b));
    Promise.all([loadBin('pcb/board_v.bin', Float32Array), loadBin('pcb/board_c.bin', Uint8Array), loadBin('pcb/board_f.bin', Uint32Array)]).then(a => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(a[0], 3)); geo.setAttribute('color', new THREE.BufferAttribute(a[1], 3, true)); { const v = a[0], c = a[1], f = a[2]; /* retire l'ancien bloc gris qui remplaçait l'USB-C */
        const isU = k => c[k * 3] === 190 && c[k * 3 + 1] === 190 && c[k * 3 + 2] === 195 && v[k * 3] > 5.5 && v[k * 3] < 14.5;
        for (let i = 0; i < f.length; i += 3) if (isU(f[i]) && isU(f[i + 1]) && isU(f[i + 2])) f[i] = f[i + 1] = f[i + 2] = 0;
        for (let k2 = 0; k2 < v.length / 3; k2++) { const x = v[k2 * 3], y = v[k2 * 3 + 1], z = v[k2 * 3 + 2]; if (x > 0 && x < 16.5 && y > 20 && y < 35.5 && z > 1.65 && c[k2 * 3] > 150 && c[k2 * 3 + 1] > 150 && c[k2 * 3 + 2] > 150) { c[k2 * 3] = 34; c[k2 * 3 + 1] = 35; c[k2 * 3 + 2] = 38; } } }   /* interrupteur en noir */
      /* composants séparés (pièces connexes) : dessus / dessous / au ras du circuit, pour la vue éclatée */
      const v = a[0], f = a[2], nv = v.length / 3, par = new Int32Array(nv); for (let i = 0; i < nv; i++) par[i] = i;
      const fd = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
      for (let i = 0; i < f.length; i += 3) { const r0 = fd(f[i]), r1 = fd(f[i + 1]), r2 = fd(f[i + 2]); par[r1] = r0; par[fd(r2)] = r0; }
      const zmn = new Float32Array(nv).fill(1e9), zmx = new Float32Array(nv).fill(-1e9);
      for (let i = 0; i < nv; i++) { const r = fd(i), z = v[i * 3 + 2]; if (z < zmn[r]) zmn[r] = z; if (z > zmx[r]) zmx[r] = z; }
      const sets = [[], [], []]; for (let i = 0; i < f.length; i += 3) { if (!f[i] && !f[i + 1] && !f[i + 2]) continue; const r = fd(f[i]); sets[zmx[r] > 1.65 ? 1 : (zmx[r] < 0.1 && zmn[r] < -0.05 ? 2 : 0)].push(f[i], f[i + 1], f[i + 2]); }
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1 }), parts = sets.map(ix => { const g = new THREE.BufferGeometry(); g.setAttribute('position', geo.attributes.position); g.setAttribute('color', geo.attributes.color); g.setIndex(ix);
        const ng = g.toNonIndexed(); ng.computeVertexNormals(); const m = new THREE.Mesh(ng, mat); inner.add(m); return m; });   /* normales plates : arêtes nettes */
      geo.dispose(); parts[1].userData.exc = 38; parts[2].userData.exc = -18; CARTE.loaded = true; draw();
    });
    addCarteCables(inner); { const u = usbC(); u.userData.exc = 38; inner.add(u); }
    placeCarte();
  }
  function applyCarte() {
    L.carte.position.set(tx(CARTE.cx), ty(CARTE.cy), CARTE.z + (L.exT || 0) * 85); L.carte.rotation.z = CARTE.rot * Math.PI / 180; L.carte.rotation.y = CARTE.flip ? Math.PI : 0;
    L.carte.children[0].children.forEach(c => { if (c.userData.stand) { c.visible = false; const h = CARTE.z - 3.4; c.scale.y = Math.max(0.1, h); c.position.z = -h / 2; } });
  }
  function placeCarte() { /* place la carte ; si la position est physiquement impossible, on revient à la dernière position valide */
    if (!L.carte) return; applyCarte();
    let r = updateCables(), msg = '';
    if (r && !r.ok) {
      msg = r.msg;
      if (CARTE.last) { Object.assign(CARTE, CARTE.last); applyCarte(); r = updateCables(); }
      if (!r || !r.ok) { const f = findSpot(); if (f) { Object.assign(CARTE, f); applyCarte(); updateCables(); msg += ' → carte déplacée à la position possible la plus proche'; }
        else { [L.ribbon, ...(L.wires || [])].forEach(m => { if (m) m.visible = false; }); msg += ' — aucune position ne permet ce passage sous la carte : câbles non dessinés'; } }
    }
    if (!CARTE.flip) CARTE.last = { cx: CARTE.cx, cy: CARTE.cy, rot: CARTE.rot };
    buildSupport(); if (L.onBoard) setTimeout(L.onBoard, 0);
    const t = document.getElementById('cpos'); if (t) { t.textContent = 'carte : centre X ' + CARTE.cx.toFixed(1) + ' · Y ' + CARTE.cy.toFixed(1) + ' mm, rotation ' + CARTE.rot + '° (flèches, Maj = 10 mm, R = tourner)' + (msg ? '  ⚠ ' + msg : ''); t.style.color = msg ? '#ffb070' : ''; }
    draw();
  }
  function findSpot() { /* recherche en spirale de la position valide la plus proche */
    const c0 = { cx: CARTE.cx, cy: CARTE.cy, rot: CARTE.rot };
    for (let r = 2; r <= 160; r += 2) for (let a = 0; a < 360; a += Math.max(6, 360 / (r * 1.2))) {
      CARTE.cx = c0.cx + r * Math.cos(a * Math.PI / 180); CARTE.cy = c0.cy + r * Math.sin(a * Math.PI / 180); CARTE.cx = Math.round(CARTE.cx); CARTE.cy = Math.round(CARTE.cy * 10) / 10; applyCarte();
      const p = planCables(); if (p.ribPts) return { cx: CARTE.cx, cy: CARTE.cy, rot: CARTE.rot };
    }
    Object.assign(CARTE, c0); applyCarte(); return null;
  }


  /* ---------- câbles : nappe HUB75 16 fils + cordon d'alimentation 5 V ---------- */
  const CAB = { ribFree: 155, pwrL: 365 }; /* nappe : 15,5 cm visibles entre les douilles (mesurée) ; cordon : 40 cm cosses comprises */
  const ribFree = () => CAB.ribFree + 2 * 6.0; /* longueur du tracé, traversée des deux douilles (6 mm) comprise */
  const greyIDC = () => M('idc', 0x9ea7ad, 0.55, 0), greyIDC2 = () => M('idc2', 0x8f989e, 0.6, 0), whiteVH = () => M('vh', 0xf1f1ec, 0.45, 0);
  const SOCK_RZ = 5.9; /* hauteur de l'axe de la nappe au-dessus du haut du connecteur mâle */
  function idcSocket() { /* douille IDC 2x8 : 25 x 6 x 15 mm (mesuré), face à trous en bas ; z = 0 au haut du connecteur mâle, enfoncée de 7 mm, dépasse de 8 mm */
    const g = new THREE.Group(), m = greyIDC(), m2 = greyIDC2(), d = M('idcdark', 0x15171a, 0.85, 0);
    g.add(box(6.0, 25.0, 12.4, m, 0, 0, -7 + 6.2));                      /* corps */
    for (let i = 0; i < 8; i++) for (let j = -1; j <= 1; j += 2) g.add(box(1.1, 1.1, 0.2, d, j * 1.27, (i - 3.5) * 2.54, -6.95));
    g.add(box(6.0, 23.4, 1.6, m2, 0, 0, 6.4 + 0.8));                     /* capot serre-nappe */
    [-1, 1].forEach(s => { g.add(box(6.0, 0.8, 15.0, m, 0, s * 12.1, 0.5)); g.add(box(2.6, 0.5, 2.6, m2, 0, s * 12.75, 6.6)); g.add(box(1.6, 0.25, 1.2, d, 0, s * 12.95, 6.9)); });
    [-1, 1].forEach(s => g.add(box(0.1, 24.8, 0.25, d, s * 3.02, 0, 5.4)));
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(1.1, 0.65); tri.lineTo(0, 1.3); tri.closePath();
    const t = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.1, bevelEnabled: false }), d); t.position.set(-0.55, 9.6, 8.0); g.add(t);
    return g;
  }
  function vhPlug() { /* fiche VH 4 voies blanche : enfoncée de 13 mm sur le socle de 5 mm ; z = 0 au haut du socle */
    const g = new THREE.Group(), m = whiteVH(), m2 = M('vhg', 0xdcdcd6, 0.5, 0), d = M('hole', 0x020202, 1, 0);
    g.add(box(6.4, 15.8, 11.6, m, -0.2, 0, 5.8));
    g.add(box(6.8, 16.2, 0.8, m, -0.2, 0, 11.2));
    g.add(box(0.9, 4.6, 5.5, m, -3.85, 0, 5.0));
    for (let i = 0; i < 3; i++) g.add(box(0.45, 0.6, 8.0, m2, 2.95, (i - 1) * 3.96, 5.5));
    for (let i = 0; i < 4; i++) { const h = new THREE.Mesh(new THREE.CircleGeometry(1.15, 18), d); h.position.set(-0.4, (i - 1.5) * 3.96, 11.62); g.add(h); }
    return g;
  }
  function forkLug() { /* cosse à fourche M3 étamée + gaine thermo noire ; axe +X vers la vis ; vis au point (3, 0) */
    const g = new THREE.Group(), tin = M('tin', 0xc9ccd0, 0.28, 0.9), hs = M('shrink', 0x101011, 0.5, 0);
    const s = new THREE.Shape(); s.moveTo(0, -1.4); s.lineTo(1.2, -2.85); s.lineTo(7.4, -2.85); s.quadraticCurveTo(8.0, -2.85, 8.0, -2.2); s.lineTo(8.0, -1.65); s.lineTo(3.0, -1.65);
    s.absarc(3.0, 0, 1.65, -Math.PI / 2, Math.PI / 2, true); s.lineTo(8.0, 1.65); s.lineTo(8.0, 2.2); s.quadraticCurveTo(8.0, 2.85, 7.4, 2.85); s.lineTo(1.2, 2.85); s.lineTo(0, 1.4); s.closePath();
    g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false, curveSegments: 16 }), tin));
    const br = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 4.4, 18), tin); br.rotation.z = Math.PI / 2; br.scale.set(1, 1, 0.85); br.position.set(-1.9, 0, 1.45); g.add(br);
    g.add(box(1.4, 2.6, 0.8, tin, 0.3, 0, 0.6));
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 14, 24, 1, true), hs); sh.rotation.z = Math.PI / 2; sh.position.set(-12.2, 0, 1.45); g.add(sh);
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.25, 2.4, 24, 1, true), hs); tp.rotation.z = Math.PI / 2; tp.position.set(-4.0, 0, 1.45); g.add(tp);
    const rim = new THREE.Mesh(new THREE.RingGeometry(1.75, 2.25, 24), hs); rim.rotation.y = -Math.PI / 2; rim.position.set(-19.2, 0, 1.45); g.add(rim);
    return g;
  }
  function m3Screw() { const g = new THREE.Group(), st = steel();
    const w = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 0.5, 28), st); w.rotation.x = Math.PI / 2; w.position.z = 0.25; g.add(w);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.75, 1.9, 28), st); h.rotation.x = Math.PI / 2; h.position.z = 0.5 + 0.95; g.add(h);
    const sl = M('slot', 0x050505, 0.9, 0); [Math.PI / 4, -Math.PI / 4].forEach(a => { const b = box(2.6, 0.45, 0.04, sl, 0, 0, 2.42); b.rotation.z = a; g.add(b); }); return g; }
  function ribbonTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 4096; const g = c.getContext('2d'), wp = 32;
    for (let i = 0; i < 16; i++) { const gr = g.createLinearGradient(i * wp, 0, (i + 1) * wp, 0); gr.addColorStop(0, '#a3a7aa'); gr.addColorStop(0.5, '#d2d5d7'); gr.addColorStop(1, '#a3a7aa'); g.fillStyle = gr; g.fillRect(i * wp, 0, wp, 4096); }
    g.fillStyle = '#c3172a'; g.fillRect(15 * wp + 22, 0, 10, 4096);
    g.save(); g.translate(256, 0); g.rotate(Math.PI / 2); g.fillStyle = 'rgba(25,25,25,0.85)'; g.font = 'bold 62px "Courier New",monospace'; g.textBaseline = 'middle';
    for (let y = 120; y < 4096; y += 2150) g.fillText('2651   AWM   MADE  IN  CHINA   28AWG', y, -40);
    g.restore();
    const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t;
  }
  function wireTexture(red) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = red ? '#d3121f' : '#141416'; g.fillRect(0, 0, 1024, 64);
    g.fillStyle = red ? 'rgba(60,0,0,0.85)' : 'rgba(110,110,110,0.55)'; g.font = 'bold 13px "Courier New",monospace'; g.textBaseline = 'middle';
    g.fillText('XD21502  0.5mm²  18AWG  PVC  300/500V  CABLE  JSY', 20, 32);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function ribbonGeometry(pts, tw) { /* nappe plate à 16 conducteurs bombés ; largeur suivant Y */
    const w = 16 * 1.27, segW = 6, nU = 16 * segW, prof = [];
    for (let i = 0; i <= nU; i++) { const u = -w / 2 + i * w / nU, s = ((u + w / 2) % 1.27) / 0.635 - 1; prof.push([u, 0.18 + 0.42 * Math.sqrt(Math.max(0, 1 - s * s))]); }
    const ring = prof.map(p => [p[0], p[1], (p[0] + w / 2) / w]).concat(prof.slice().reverse().map(p => [p[0], -p[1], (p[0] + w / 2) / w]));
    const R = ring.length, pos = [], uv = [], idx = [], Y = new THREE.Vector3(0, 1, 0);
    let acc = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], T = b.clone().sub(a).normalize();
      if (i) acc += p.distanceTo(pts[i - 1]);
      const th = tw ? tw(i) : 0, Wt = Y.clone().multiplyScalar(Math.cos(th)).add(new THREE.Vector3(0, 0, Math.sin(th))); const Wv = Wt.sub(T.clone().multiplyScalar(T.dot(Wt))).normalize(), N = new THREE.Vector3().crossVectors(T, Wv).normalize();
      ring.forEach(r => { pos.push(p.x + Wv.x * r[0] + N.x * r[1], p.y + Wv.y * r[0] + N.y * r[1], p.z + Wv.z * r[0] + N.z * r[1]); uv.push(r[2], acc / 150); });
    });
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < R; j++) { const a = i * R + j, b = i * R + (j + 1) % R, c = a + R, d = b + R; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const polyLen = a => a.reduce((s, p, i) => i ? s + p.distanceTo(a[i - 1]) : 0, 0);
  const crPts = (arr, n) => new THREE.CatmullRomCurve3(arr, false, 'centripetal').getSpacedPoints(n);
  function toG(obj, v) { G.updateMatrixWorld(true); const w = obj.localToWorld(v.clone()); return G.worldToLocal(w); }
  function addCables() {
    L.cables = new THREE.Group(); G.add(L.cables);
    const s1 = idcSocket(); s1.position.set(tx(D.hub[0][0]), ty(D.hub[0][1]), -FD + 11.0); L.cables.add(s1); L.sockIn = s1;   /* sur l'entrée HUB75 IN */
    const p = D.power[0], vh = vhPlug(); vh.position.set(tx(p[0]), ty(p[1]), -FD + 5.0); L.cables.add(vh); L.vh = vh;   /* sur POWER */
    L.ribMat = new THREE.MeshStandardMaterial({ map: ribbonTexture(), roughness: 0.6, side: THREE.DoubleSide });
    L.wireMat = [wireTexture(true), wireTexture(false)].map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.42 }));
  }
  const TERM = [[103.05, 35.15], [103.05, 23.45]]; /* écrous CMS 5V (U5) et GND (U12) de la carte */
  function addCarteCables(inner) { /* douille sur CN1, cosses vissées sur 5V / GND */
    const s2 = idcSocket(); s2.position.set(100.95, 54.9, 1.6 + 9.0); s2.userData.exc = 62; s2.userData.exk = -30; inner.add(s2); L.sockCN1 = s2;
    TERM.forEach(t => { const f = forkLug(); f.rotation.z = Math.PI; f.position.set(t[0] + 3.0, t[1], 4.6); f.userData.exc = 52; f.userData.exk = -30; inner.add(f); const sc = m3Screw(); sc.position.set(t[0], t[1], 5.4); sc.userData.exc = 70; sc.userData.exk = 40; inner.add(sc); });
  }
  /* ----- géométrie de routage (repère de la scène G) ----- */
  function boardBox(inner, m) { /* emprise XY de la carte (contour Gerber 7..107,5 x 17..84) */
    const c = [[7, 17], [107.5, 17], [7, 84], [107.5, 84]].map(p => toG(inner, new THREE.Vector3(p[0], p[1], 0)));
    return { x0: Math.min(...c.map(v => v.x)) - m, x1: Math.max(...c.map(v => v.x)) + m, y0: Math.min(...c.map(v => v.y)) - m, y1: Math.max(...c.map(v => v.y)) + m };
  }
  const boxHit = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  const boxAt = (x, y, hx, hy) => ({ x0: x - hx, x1: x + hx, y0: y - hy, y1: y + hy });
  function planCables() { /* calcule le routage ; renvoie null + message si la position est impossible */
    const inner = L.carte.children[0], V = (x, y, z) => new THREE.Vector3(x, y, z);
    const bb = boardBox(inner, 0), bTop = CARTE.z + 1.6;
    const sIn = L.sockIn.position, vh = L.vh.position;
    const inBox = boxAt(sIn.x, sIn.y, 3.4, 13.0), vhBox = boxAt(vh.x, vh.y, 4.6, 8.8);
    const lim = { x0: -BW / 2, x1: BW / 2, y0: -BH / 2, y1: BH / 2 };
    if (bb.x0 < lim.x0 || bb.x1 > lim.x1 || bb.y0 < lim.y0 || bb.y1 > lim.y1) return { msg: 'la carte sortirait du dos de la matrice' };
    const high = CARTE.z - 2.4 > (sIn.z + 8.0) + 0.8, inUnder = boxHit(boardBox(inner, 2), inBox);   /* carte surélevée : elle peut passer au-dessus de la douille IN */
    if (inUnder && !high) return { msg: 'la carte toucherait la douille de la nappe (elle dépasse de 1,0 cm)' };
    if (boxHit(boardBox(inner, 2), vhBox)) return { msg: 'la carte toucherait la fiche 5V (elle dépasse de 1,8 cm)' };
    /* --- nappe --- */
    const A = sIn.clone().add(V(0, 0, SOCK_RZ)), B = toG(inner, V(100.95, 54.9, 1.6 + 9.0 + SOCK_RZ));
    const edge = toG(inner, V(107.5 + 3.6, 54.9, 0)), dA = Math.sign(B.x - A.x) || 1, sE = Math.sign(edge.x - B.x) || 1;
    if (sE !== dA) { /* CN1 tourné vers l'entrée IN : la nappe va directement d'une douille à l'autre, en arc souple (torsion si décalage en hauteur) */
      const Bo = V(B.x - 3.0 * dA, B.y, B.z), Bi = V(B.x + 3.0 * dA, B.y, B.z), Ao = V(A.x + 3.0 * dA, A.y, A.z), Ai = V(A.x - 3.0 * dA, A.y, A.z);
      const gx = Bo.x - Ao.x; if (gx * dA < 30) return { msg: 'la carte est trop près de l’entrée IN pour la nappe' };
      const sm = u => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); }, yS = u => A.y + (B.y - A.y) * sm((u - 0.18) / 0.64);
      const route = h => { const zT = Math.max(A.z, B.z) + h; return [Ai].concat(crPts([Ao, V(Ao.x + 6 * dA, A.y, A.z + 0.4), V(A.x + 0.3 * gx, yS(0.3), A.z + 0.75 * (zT - A.z)), V(A.x + 0.5 * gx, yS(0.5), zT), V(A.x + 0.7 * gx, yS(0.7), B.z + 0.75 * (zT - B.z)), V(Bo.x - 6 * dA, B.y, B.z + 0.4), Bo], 260), [Bi]); };
      const tgt = CAB.ribFree + 12; let pts = route(0);
      if (polyLen(pts) > tgt + 0.5) return { msg: 'nappe trop courte (' + (CAB.ribFree / 10).toFixed(1) + ' cm) : il faudrait ≈ ' + ((polyLen(pts) - 12) / 10).toFixed(1) + ' cm pour cette position' };
      { let lo = 0, hi = 160; if (polyLen(route(hi)) < tgt) return { msg: 'nappe trop longue pour un arc propre : éloigne la carte de l’entrée IN' }; for (let it = 0; it < 44; it++) { const m = (lo + hi) / 2; if (polyLen(route(m)) > tgt) hi = m; else lo = m; } pts = route(lo); }
      const k = Math.min(1, Math.abs(B.y - A.y) / 12), np = pts.length;
      var ribPts = pts, ribTw = i => (Math.PI / 2) * k * Math.sin(Math.PI * sm((i / (np - 1) - 0.06) / 0.88));
    } else {
    const near = dA > 0 ? bb.x0 : bb.x1, zU = inUnder ? Math.min(A.z, CARTE.z - 2.4 - 1.6) : (SUP.t + CARTE.z - 2.4) / 2, xa = A.x + 3.0 * dA, xb0 = xa + 14 * dA, xb1 = edge.x - 6 * sE;
    if (!inUnder && (near - xb0) * dA < 2) return { msg: 'la carte est trop près de l’entrée IN pour que la nappe descende dessous' };
    if (boxHit(boxAt(edge.x, B.y, 1.6, 10.8), boxAt(vh.x, vh.y, 4.8, 9.0))) return { msg: 'la nappe remonterait à travers la fiche 5V' };
    const yRun = B.y, yAt = u => A.y + (yRun - A.y) * Math.min(1, u);
    const s1 = Math.abs(A.z - zU) < 1 ? crPts([V(A.x - 3.0 * dA, A.y, A.z), V(xa, A.y, A.z), V(xa + 5 * dA, yAt(0.2), zU), V(xb0, yAt(0.6), zU)], 50) : crPts([V(A.x - 3.0 * dA, A.y, A.z), V(xa, A.y, A.z), V(xa + 4 * dA, A.y, A.z - 0.6), V(xa + 9.5 * dA, yAt(0.3), Math.max(A.z - 0.6, zU) + 0.3), V(xb0, yAt(0.6), zU)], 50);
    const S3 = e => { const ex = edge.x + e * sE; return crPts([V(xb1, yRun, zU), V(ex - 1.2 * sE, yRun, zU + 1.6), V(ex, yRun, zU + 6), V(ex, B.y, B.z - 5), V(ex - 1.6 * sE - e * 0.5 * sE, B.y, B.z - 0.6 + Math.min(2, e * 0.2)), V(B.x + 3.0 * sE, B.y, B.z), V(B.x - 3.0 * sE, B.y, B.z)], 70); };
    let s3 = S3(0);
    const xEnter = near - 4 * dA, uEnter = Math.max(0.05, Math.min(0.95, (xEnter - xb0) / (xb1 - xb0)));
    const run = (n, amp) => { const o = []; for (let i = 1; i < 320; i++) { const u = i / 320, yy = u < uEnter ? s1[s1.length - 1].y + (yRun - s1[s1.length - 1].y) * (u / uEnter) : yRun;
      o.push(V(xb0 + (xb1 - xb0) * u, yy, zU + amp * Math.sin(2 * Math.PI * n * u))); } return o; };
    const lenWith = n => polyLen(s1) + polyLen(s3) + polyLen([s1[s1.length - 1]].concat(run(n, n ? 2.1 : 0), [s3[0]]));
    const Lf = ribFree(), L0 = lenWith(0);
    if (L0 > Lf + 0.5) return { msg: 'nappe trop courte pour passer sous la carte : il faudrait ≈ ' + ((L0 - 12) / 10).toFixed(1) + ' cm, elle fait ' + (CAB.ribFree / 10).toFixed(1) + ' cm (touche R : tourner la carte)' };
    let n = 0; if (Lf - L0 > 0.5) { /* le surplus part d'abord dans la boucle de remontée (cachée sous le capot), puis en accordéon si besoin */
      const lenE = e => polyLen(s1) + polyLen(S3(e)) + polyLen([s1[s1.length - 1]].concat(run(0, 0), [S3(e)[0]]));
      const EM = 32; if (lenE(EM) >= Lf) { let lo = 0, hi = EM; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (lenE(m) > Lf) hi = m; else lo = m; } s3 = S3(lo); CARTE.loopE = lo; } else { s3 = S3(EM); CARTE.loopE = EM; } }
    const lenWith2 = n => polyLen(s1) + polyLen(s3) + polyLen([s1[s1.length - 1]].concat(run(n, n ? 2.1 : 0), [s3[0]]));
    if (Lf - lenWith2(0) > 0.5) { let lo = 0, hi = 90; if (lenWith2(hi) < Lf) return { msg: 'nappe trop longue pour la ranger sous la carte ici' }; for (let it = 0; it < 44; it++) { const m = (lo + hi) / 2; if (lenWith2(m) > Lf) hi = m; else lo = m; } n = lo; }
    CARTE.accN = n; var ribPts = s1.concat(run(n, n ? 2.1 : 0), s3), ribTw = null;
    }
    /* --- cordon 5 V --- */
    const P0 = vh.clone().add(V(-0.4, 0, 11.6));
    const dE = toG(inner, V(-1, 0, 0)).sub(toG(inner, V(0, 0, 0))).normalize(), up = V(0, 0, 1), lat = up.clone().cross(dE).normalize();
    const back = TERM.map(t => toG(inner, V(t[0] + 3 + 32, t[1], 4.6 + 1.45)));
    const E = back[0].clone().add(back[1]).multiplyScalar(0.5), Ec = E.clone().sub(dE.clone().multiplyScalar(28));
    const bc = V((bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2, 0), mid = P0.clone().add(Ec).multiplyScalar(0.5); mid.z = 0;
    const uf = mid.clone().sub(bc); uf.z = 0; if (uf.length() < 1) uf.set(1, 0, 0); uf.normalize();
    const pp = P0.clone().sub(Ec); pp.z = 0; const perp = V(-uf.y, uf.x, 0); if (perp.dot(pp) < 0) perp.negate();
    const clampP = v => { v.x = Math.max(-BW / 2 + 8, Math.min(BW / 2 - 8, v.x)); v.y = Math.max(-BH / 2 + 8, Math.min(BH / 2 - 8, v.y)); return v; };
    const zL = Math.max(17.5, E.z + 3), safe = bTop + 26, bbS = boardBox(inner, 6);
    const lift = pts => pts.map(p => { const inB = p.x > bbS.x0 && p.x < bbS.x1 && p.y > bbS.y0 && p.y < bbS.y1; if (!inB) return p; const dx = Math.min(p.x - bbS.x0, bbS.x1 - p.x), dy = Math.min(p.y - bbS.y0, bbS.y1 - p.y), k = Math.min(1, Math.min(dx, dy) / 6); return V(p.x, p.y, p.z + (Math.max(p.z, safe) - p.z) * k); });
    const pathPts = d => { const C = mid.clone().add(uf.clone().multiplyScalar(16 + 0.45 * d)), A2 = C.clone().add(perp.clone().multiplyScalar(12 + 0.6 * d)), A3 = C.clone().sub(perp.clone().multiplyScalar(12 + 0.6 * d)), F = C.clone().add(uf.clone().multiplyScalar(10 + 0.2 * d));
      [A2, A3, F].forEach(v => { clampP(v); v.z = zL; });
      return lift(crPts([P0, P0.clone().add(V(0, 0, 4)), V(P0.x, P0.y, 12), V(P0.x + uf.x * 6, P0.y + uf.y * 6, 17.3), A2, F, A3, Ec.clone().add(V(0, 0, 3)), E], 300)); };
    const Lw = CAB.pwrL - 23;
    /* --- couloir imprimé : si la fiche 5V est à droite de la carte (cosses vers la gauche), le cordon passe dans le couloir et son surplus s'y range en serpentin vertical --- */
    let duct = null;
    /* --- cordon à plat : si les cosses sont juste à côté de la fiche, le surplus fait une boucle en U à plat sur le dos (sous la coque plate) --- */
    if (dE.x < -0.9 && Math.abs(P0.x - E.x) < 45) {
      const Ecd = E.clone().sub(dE.clone().multiplyScalar(5)), zF = 2.3, y1 = P0.y, y2 = Ecd.y, xs1 = P0.x + 8, xs2 = Ecd.x + 10, xs = Math.max(xs1, xs2), sg = Math.sign(y2 - y1) || -1;
      const loop = (xf, k, a) => { const o = [P0, P0.clone().add(V(0, 0, 1.2)), V(P0.x + 3, P0.y, P0.z + 2.0), V(P0.x + 7, y1, zF + 0.4)];
        for (let i = 0; i <= 120; i++) { const u = i / 120; o.push(V(xs1 + (xf - xs1) * u, y1 - sg * a * Math.sin(Math.PI * 2 * k * u), zF)); }
        const r = Math.abs(y2 - y1) / 2; for (let i = 1; i < 16; i++) { const t = Math.PI * i / 16; o.push(V(xf + r * Math.sin(t), y1 + (y2 - y1) * (1 - Math.cos(t)) / 2, zF)); }
        for (let i = 0; i <= 120; i++) { const u = i / 120; o.push(V(xf + (xs2 - xf) * u, y2 + sg * a * Math.sin(Math.PI * 2 * k * u), zF)); }
        return crPts(o.concat([V(Ecd.x + 6, y2, zF + 0.5), V(Ecd.x + 3, y2, zF + (E.z - zF) * 0.45), V(Ecd.x + 0.8, y2, E.z - 1.2), Ecd, E]), 520); };
      const xmax = BW / 2 - 17 - Math.abs(y2 - y1) / 2; let pwF = null, ok = false;
      if (polyLen(loop(xs + 12, 0, 0)) < Lw) {
        if (polyLen(loop(xmax, 0, 0)) >= Lw) { let lo = xs + 12, hi = xmax; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (polyLen(loop(m, 0, 0)) > Lw) hi = m; else lo = m; } pwF = loop(lo, 0, 0); ok = true; }
        else { const A = Math.min(5.5, Math.abs(y2 - y1) / 2 - 5.5); let lo = 0, hi = A; if (polyLen(loop(xmax, 1, hi)) >= Lw) { for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (polyLen(loop(xmax, 1, m)) > Lw) hi = m; else lo = m; } pwF = loop(xmax, 1, lo); } else pwF = loop(xmax, 1, hi); ok = true; }   /* surplus : une large ondulation douce, jamais d'accordéon */
      }
      if (ok) return { ribPts, ribTw, pw: pwF, vw: null, back, lat, dE, E, duct: null, flat: { xs, Ecd: [Ecd.x, Ecd.y] } };
    }
    if (dE.x < -0.9 && P0.x > bb.x1 + 25) {
      const tY = back.map(v => v.y), xb = bb.x1 + 2.5, yLo = Math.min(P0.y - 10, ...tY.map(y => y - 9), B.y - 12), yHi = Math.max(P0.y + 10, ...tY.map(y => y + 9), B.y + 12);
      const sockTop = toG(inner, V(100.95, 54.9, 1.6 + 9.0 + 8.0)).z;
      duct = { x0: xb, x1: P0.x + 12, y0: yLo, y1: yHi, z: 30, hx0: B.x - 7, hx1: xb + 6 + Math.max(8, CARTE.loopE || 0), hy0: B.y - 13.5, hy1: B.y + 13.5, hz: sockTop + 3.5, plug: [P0.x, P0.y] };
      const zD = E.z, xs0 = P0.x - 9, Ecd = E.clone().sub(dE.clone().multiplyScalar(16)), xs1 = Ecd.x + 4, yS0 = duct.y0 + 5.5, yS1 = duct.y1 - 5.5, yc = (yS0 + yS1) / 2, Ay = (yS1 - yS0) / 2;
      const serp = m => { const o = []; for (let i = 0; i <= 200; i++) { const u = i / 200; o.push(V(xs0 + (xs1 - xs0) * u, yc + Ay * Math.sin(Math.PI * m * u), zD)); } return o; };
      const dpath = m => { const sp = serp(m), last = sp[sp.length - 1];
        const head = crPts([P0, P0.clone().add(V(0, 0, 1.2)), V(P0.x - 2.6, P0.y, P0.z + 3.0), V(P0.x - 7, P0.y + (yc - P0.y) * 0.3, zD), V(xs0 + 2, yc, zD)], 50);
        const tail = crPts([last, V(Ecd.x + 1, (last.y + Ecd.y) / 2, zD), Ecd, E], 40); return head.concat(sp.slice(1), tail.slice(1)); };
      if (xs0 - xs1 > 10 && polyLen(dpath(0)) < Lw) { let lo = 0, hi = Math.min(24, (xs0 - xs1) / 2.7); if (polyLen(dpath(hi)) >= Lw) { for (let it = 0; it < 44; it++) { const m = (lo + hi) / 2; if (polyLen(dpath(m)) > Lw) hi = m; else lo = m; }
          const pwD = dpath(lo), n0 = 50, n1 = 200; const vw = pwD.map((p, i) => i < n0 - 10 ? 0 : i < n0 ? (i - n0 + 10) / 10 : i < n0 + n1 ? 1 : Math.max(0, 1 - (i - n0 - n1) / 15));
          return { ribPts, ribTw, pw: pwD, vw, back, lat, dE, E, duct }; } }
      duct = null;
    }
    const solve = () => { let pw = pathPts(0); if (polyLen(pw) > Lw + 0.5) return null; let lo = 0, hi = 400; if (polyLen(pathPts(hi)) < Lw - 1) return null; for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2, l = polyLen(pathPts(m)); if (l > Lw) hi = m; else lo = m; } return pathPts(lo); };
    const rs = ribPts.filter((p, i) => i % 3 === 0), clear = pw => { for (const p of pw) { for (const q of rs) if (p.distanceToSquared(q) < 13 * 13) return false; if (p.z < 12 && boxHit(boxAt(p.x, p.y, 1, 1), boxAt(sIn.x, sIn.y, 6, 15))) return false; } return true; };
    const ufs = [uf.clone(), V(0, -1, 0), V(0, 1, 0), V(1, 0, 0), V(-1, 0, 0)]; let pw = null;
    for (const u of ufs) { uf.copy(u); perp.set(-uf.y, uf.x, 0); if (perp.dot(pp) < 0) perp.negate(); const c = solve(); if (c && clear(c)) { pw = c; break; } }
    if (!pw) return { msg: 'le cordon 5V ne trouve pas de passage propre (sans toucher la nappe) dans cette position' };
    return { ribPts, ribTw, pw, vw: null, back, lat, dE, E, duct: null };
  }
  function buildCables(plan) {
    [L.ribbon, ...(L.wires || [])].forEach(m => { if (m) { L.cables.remove(m); m.geometry.dispose(); } });
    L.ribbon = new THREE.Mesh(ribbonGeometry(plan.ribPts, plan.ribTw), L.ribMat); L.ribMat.color.set(0xffffff); L.cables.add(L.ribbon);
    /* 4 fils en nappe plate qui ne se croisent jamais : repère sans torsion, rotation douce si l'ordre doit s'inverser */
    const pw = plan.pw, N = pw.length - 1, Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), T = [], Lt = [];
    for (let i = 0; i <= N; i++) { const t = pw[Math.min(N, i + 1)].clone().sub(pw[Math.max(0, i - 1)]).normalize(); T.push(t); }
    let prev = Y.clone();
    for (let i = 0; i <= N; i++) { let l = T[i].clone().cross(Z); if (l.length() < 0.3) l = Y.clone().sub(T[i].clone().multiplyScalar(T[i].dot(Y))); if (plan.vw && plan.vw[i] > 0) { l.normalize(); if (l.dot(prev) < 0) l.negate(); l.lerp(Z.clone().multiplyScalar(Math.sign(prev.z || 1) || 1), plan.vw[i]); } l.normalize(); if (l.dot(prev) < 0) l.negate(); l.lerp(prev, i ? 0.7 : 0).sub(T[i].clone().multiplyScalar(0)).normalize(); l.sub(T[i].clone().multiplyScalar(l.dot(T[i]))).normalize(); Lt.push(l); prev = l; }
    if (Lt[0].dot(Y) < 0) Lt.forEach(l => l.negate());
    const sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    const nrm = i => T[i].clone().cross(Lt[i]).normalize();
    const lE = Lt[N], nE = nrm(N), order = plan.back[0].clone().sub(plan.back[1]).dot(lE) >= 0 ? 0 : Math.PI;
    const startO = [5.94, 1.98, -1.98, -5.94], flat = [3.15, 1.05, -1.05, -3.15];
    L.wires = [];
    for (let w = 0; w < 4; w++) {
      const pair = w < 2 ? 0 : 1, side = w % 2 ? -1 : 1, tgt = plan.back[pair].clone().add(plan.lat.clone().multiplyScalar(side * 0.75)), vo = tgt.clone().sub(plan.E), eo = [vo.dot(lE), vo.dot(nE)], out = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N, kS = sm(t / 0.06), kE = plan.vw ? sm((t - 0.9) / 0.1) : sm((t - 0.84) / 0.16), ph = plan.vw ? 0 : order * sm((t - 0.2) / 0.5);
        const r = startO[w] * (1 - kS) + flat[w] * (plan.vw ? 1.0 : 1) * kS;
        let ol = r * Math.cos(ph), on = r * Math.sin(ph);
        ol = ol * (1 - kE) + eo[0] * kE; on = on * (1 - kE) + eo[1] * kE;
        out.push(pw[i].clone().add(Lt[i].clone().multiplyScalar(ol)).add(nrm(i).multiplyScalar(on)));
      }
      [6, 12, 17, 23].forEach(k => out.push(tgt.clone().add(plan.dE.clone().multiplyScalar(k))));
      const cv = new THREE.CatmullRomCurve3(out, false, 'centripetal'), mat = L.wireMat[pair].clone(); mat.map = L.wireMat[pair].map.clone(); mat.map.needsUpdate = true; mat.map.repeat.set(cv.getLength() / 95, 1);
      const m = new THREE.Mesh(new THREE.TubeGeometry(cv, 420, 1.0, 10, false), mat); L.cables.add(m); L.wires.push(m);
    }
  }
  function updateCables() {
    if (!L.cables || !L.sockCN1) return null;
    const vis = L.carte.visible && !CARTE.flip && !L.cablesOff; L.cables.visible = vis;
    if (!vis) return { ok: true };
    const plan = planCables(); if (!plan.ribPts) return plan;
    L.plan = plan; buildCables(plan); return { ok: true };
  }

  /* ---------- coque arrière, pied pivotant, câble USB (pièces générées en CSG, identiques aux STL) ---------- */
  function loadPart(name, mat, parent, cb) {
    const ld = (u, T) => fetch('parts/' + name + '_' + u + '.wasm').then(r => r.arrayBuffer()).then(b => new T(b));
    Promise.all([ld('v', Float32Array), ld('n', Float32Array), ld('f', Uint32Array)]).then(a => {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a[0], 3)); g.setAttribute('normal', new THREE.BufferAttribute(a[1], 3)); g.setIndex(new THREE.BufferAttribute(a[2], 1));
      const m = new THREE.Mesh(g, mat); parent.add(m); if (cb) cb(m); draw();
    });
  }
  function addEnclosure() { /* coque plate en 2 pièces + capot bombé au-dessus de la carte */
    L.housing = new THREE.Group(); G.add(L.housing);
    L.housMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.72, metalness: 0.03, side: THREE.DoubleSide });
    L.capMat = new THREE.MeshStandardMaterial({ color: 0x33363c, roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide });
    /* la coque est dessinée par l'Atelier coque (atelier.js) */
  }
  function addUsbCable(P) { /* câble USB-C branché par l'ouverture du capot */
    if (L.usbPlug) { [L.usbPlug, L.usbA].forEach(o => { L.housing.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); }); L.usbPlug = L.usbA = null; }
    if (L.usbB) { L.usbB.parent.remove(L.usbB); L.usbB.geometry.dispose(); L.usbB = null; }
    if (L.usbL) { Gc.remove(L.usbL); L.usbL.geometry.dispose(); L.usbL = null; } L.linkRz = null;
    if (!P || L.usbHide) { draw(); return; }
    const V = (x, y, z) => new THREE.Vector3(x, y, z), cm = M('usbcable', 0x1b1c1f, 0.5, 0), mo = M('usbmold', 0x232428, 0.45, 0), st = M('usbshell', 0xd8dbe0, 0.3, 0.55);
    const [ux, uy, uz] = P.usb, xf = ux + 6.1, g = new THREE.Group(); g.position.set(0, uy, uz); g.userData.z0 = uz; L.housing.add(g); L.usbPlug = g;
    { /* fiche USB-C réelle : coque inox en stade 8,25 × 2,4 × 6,6, surmoulage fin 10,5 × 5,2 × 14 arrondi, manchon conique, câble Ø3,5 */
      const PX = new THREE.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);
      const rrs = (w, h, r) => { const sh = new THREE.Shape(), x = w / 2, y = h / 2; sh.moveTo(-x + r, -y); sh.lineTo(x - r, -y); sh.absarc(x - r, -y + r, r, -Math.PI / 2, 0); sh.lineTo(x, y - r); sh.absarc(x - r, y - r, r, 0, Math.PI / 2); sh.lineTo(-x + r, y); sh.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); sh.lineTo(-x, -y + r); sh.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return sh; };
      const ex = (sh, d, bv, m, x0) => { const geo = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: 4, curveSegments: 24 }).applyMatrix4(PX); const o = new THREE.Mesh(geo, m); o.position.x = x0; o.castShadow = true; g.add(o); return o; };
      ex(rrs(8.25, 2.4, 1.2), 6.6, 0, st, xf - 6.6);                                       /* coque métal */
      ex(rrs(6.7, 0.9, 0.45), 0.05, 0, M('usbhole', 0x050506, 0.9, 0), xf + 0.001);        /* ouverture de la fiche */
      ex(rrs(8.9, 3.0, 1.5), 0.8, 0, st, xf - 7.2);                                        /* collerette */
      ex(rrs(10.5 - 1.6, 5.2 - 1.6, 1.6), 14 - 1.6, 0.8, mo, xf - 7.2 - 13.2);              /* surmoulage */
      const lp = [[0, 0], [2.7, 0], [2.7, 1.2], [2.2, 6], [1.95, 9], [0, 9]].map(q => new THREE.Vector2(q[0], q[1]));
      const sr = new THREE.Mesh(new THREE.LatheGeometry(lp, 32).rotateZ(Math.PI / 2), mo); sr.position.x = xf - 7.2 - 14; g.add(sr);   /* manchon anti-pliage */
      [3, 5, 7].forEach(d => { const rg = new THREE.Mesh(new THREE.TorusGeometry(2.25 - d * 0.04, 0.12, 8, 32).rotateY(Math.PI / 2), mo); rg.position.x = xf - 7.2 - 14 - d; g.add(rg); }); }
    const a = P.route ? [V(xf - 30.5, uy, uz)].concat(P.route.map(q => V(q[0], q[1], q[2]))) : [V(xf - 30.5, uy, uz), V(xf - 45, uy, uz - 0.5), V(-150, uy - 6, 12.5), V(-166, uy - 14, 8), V(-172, uy - 40, -4), V(-176, uy - 120, -6)];
    if (P.armRoute && L.arm) { L.usbB = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.armRoute.map(q => V(q[0], q[1], q[2])), false, 'centripetal'), 160, 1.75, 16, false), cm); L.arm.add(L.usbB); }
    L.usbA = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a, false, 'centripetal'), 240, 1.75, 16, false), cm); L.housing.add(L.usbA);
  }
  function updLink() {   /* câble USB : de l'embout (tourne et s'incline avec la matrice) jusqu'au trou de la colonne (fixe), puis derrière le pied */
    const d = L.usbLinkD; if (!d || L.usbHide || !L.usbA) { if (L.usbL) L.usbL.visible = false; return; }
    const et = L.exT || 0, sx = -40 * et, sz = 85 * et, fy = 0, fz = (L.exCap || 0) + 170 * et;   /* en vue éclatée : la fiche suit la carte et sort du port, le bout côté table suit le trépied */
    const key = rz.toFixed(4) + '|' + (L.tiltA || 0).toFixed(4) + '|' + et.toFixed(3); if (L.usbL && L.linkRz === key) { L.usbL.visible = true; return; } L.linkRz = key;
    const V = (x, y, z) => new THREE.Vector3(x, y, z); S.updateMatrixWorld(true);
    const toGc = (p, dir) => { const w = G.localToWorld(V(p[0], p[1], p[2])); if (!dir) return Gc.worldToLocal(w); const w2 = G.localToWorld(V(p[0] + dir[0], p[1] + dir[1], p[2] + dir[2])); return Gc.worldToLocal(w2).sub(Gc.worldToLocal(w.clone())).normalize(); };
    const a = toGc([d.a[0] + sx, d.a[1], d.a[2] + sz]), da = toGc(d.a, d.da), b = V(d.b[0], d.b[1] + fy, d.b[2] + fz), a1 = a.clone().add(da.clone().multiplyScalar(14));
    const b0 = V(b.x, b.y, b.z - 22), m = a1.clone().add(b0).multiplyScalar(0.5); m.y = Math.min(a1.y, b0.y) - 18;
    const pts = [a, a1, m, b0, b].concat(d.tail.map(q => V(q[0], q[1] + fy, q[2] + fz)));
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    if (L.usbL) { Gc.remove(L.usbL); L.usbL.geometry.dispose(); }
    L.usbL = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 1.75, 14, false), M('usbcable', 0x1b1c1f, 0.5, 0)); Gc.add(L.usbL);
  }
  function animRot(target) {   /* piston d'indexage : on tire (sort du trou), la matrice tourne de 90°, on relâche (le doigt rentre dans l'autre trou) */
    const r0 = rz, t0 = performance.now(), D = 2600, ez = x => x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, LIFT = 6;
    const step = t => { const k = Math.min(1, (t - t0) / D); L.plLift = LIFT * (k < 0.5 ? ez(k / 0.18) : ez((1 - k) / 0.18)); rz = r0 + (target - r0) * ez((k - 0.22) / 0.56); draw(); if (k < 1) requestAnimationFrame(step); else { L.plLift = 0; draw(); } }; requestAnimationFrame(step); }
  /* ---------- scène ---------- */
  let R, S, cam, G, Gc, inited = false, rx = 0.55, ry = 0.0, rz = 0, dist = 430, pan = [0, 0];
  const L = {};
  function build() {
    Gc = new THREE.Group(); S.add(Gc); L.tilt = new THREE.Group(); Gc.add(L.tilt); G = new THREE.Group(); L.tilt.add(G); L.standF = new THREE.Group(); Gc.add(L.standF);
    /* cadre noir */
    L.frame = new THREE.Group(); G.add(L.frame);
    const pk = D.pockets.map(p => rectMM(p[0], p[1], p[2], p[3], p[4]));
    const cav = rimCavities().map(c => rectMM(c[0], c[1], c[2], c[3], 1));
    const scl = (pts, k) => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; return pts.map(p => [cx + (p[0] - cx) * k, cy + (p[1] - cy) * k]); };
    const chevPts = D.chev.map(c => { const x = tx(c[0]), y = ty(c[1]), d = c[2]; return [[-1.5, -2.5], [0.5, -2.5], [2.5, 0], [0.5, 2.5], [-1.5, 2.5], [0.5, 0]].map(q => c[3] ? [x + q[1] * (c[4] || 1.3), y - d * q[0]] : [x + d * q[0], y + q[1]]); });
    const diaPts = [30, 60, 93, 123].map(yc => [[0, 12], [8, 0], [0, -12], [-8, 0]].map(q => [q[0], ty(yc) + q[1]]));
    chevPts.forEach((p, i) => { if (THREE.ShapeUtils.isClockWise(p.map(q => new THREE.Vector2(q[0], q[1])))) chevPts[i] = p.slice().reverse(); });
    const chev = chevPts.map(p => polyPath(scl(p, 1.28))), dia = diaPts.map(p => polyPath(scl(p, 1.12)));
    [].concat(chevPts, diaPts).forEach(pts => { const sh = new THREE.Shape(); pts.forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); sh.closePath(); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 1.0, bevelEnabled: false }), plastic()); m.position.z = -1.2; L.frame.add(m); });
    const ih = () => D.inserts.map(p => { const h = new THREE.Path(); h.absarc(tx(p[0]), ty(p[1]), 4.25, 0, Math.PI * 2, true); return h; }).concat(D.screwsRim.map(p => { const h = new THREE.Path(); h.absarc(tx(p[0]), ty(p[1]), 3.0, 0, Math.PI * 2, true); return h; }));
    L.frame.add(slab(-8.5, -1.2, D.pockets.map(p => rectMM(p[0], p[1], p[2], p[3], p[4])).concat(cav.map(c => c), ih()), plastic()));
    L.frame.add(slab(-1.2, 0, D.pockets.map(p => rectMM(p[0], p[1], p[2], p[3], p[4])).concat(cav, chev, dia, ih()), plastic()));
    /* jupe évasée (arrière 313x153 -> avant 318x158) */
    const sk = []; const a = [[-BW / 2, -BH / 2, 0], [BW / 2, -BH / 2, 0], [BW / 2, BH / 2, 0], [-BW / 2, BH / 2, 0]];
    const b = [[-160, -80, -FD], [160, -80, -FD], [160, 80, -FD], [-160, 80, -FD]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4;[a[i], a[j], b[j], a[i], b[j], b[i]].forEach(v => sk.push(v[0], v[1], v[2])); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3)); sg.computeVertexNormals();
    L.frame.add(new THREE.Mesh(sg, plastic()));
    /* inserts + plots du cadre */
    L.inserts = new THREE.Group(); G.add(L.inserts);
    D.inserts.forEach(p => {
      const x = tx(p[0]), y = ty(p[1]), g = new THREE.Group(); g.position.set(x, y, 0);
      g.add(tube(BOSS_D / 2, INS_OD / 2, -8.5, -0.5, plastic2()));
      g.add(tube(INS_OD / 2, INS_ID / 2, -6.5, -0.2, brass()));
      for (let k = 0; k < 5; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(INS_ID / 2, 0.17, 6, 20), brass()); t.position.z = -1.0 - k * 1.0; g.add(t); }
      const bt = new THREE.Mesh(new THREE.CircleGeometry(INS_ID / 2, 20), black()); bt.position.z = -6.45; g.add(bt);
      L.inserts.add(g);
    });
    /* fond plastique des cavités de la bordure */
    L.frame.add(slab(-9.6, -8.5, D.pockets.map(p => rectMM(p[0], p[1], p[2], p[3], p[4])), plastic2()));
    /* plots ronds de la bordure : lamage, épaulement, trou central */
    D.plots.forEach((p, i) => {
      const g = new THREE.Group(); g.position.set(tx(p[0]), ty(p[1]), 0);
      g.add(tube(5.6, 4.7, -6.2, -0.1, plastic2(), 40));
      g.add(tube(4.7, 1.1, -6.6, -5.9, plastic(), 40));
      g.add(tube(3.4, 1.1, -5.9, -5.2, plastic2(), 40));
      g.add(tube(1.6, 1.1, -5.2, -4.3, plastic(), 24));
      const h = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), M('hole', 0x020202, 1, 0)); h.position.z = -6.55; g.add(h);
      L.frame.add(g);
    });
    /* fond des poches : photo + circuit imprimé */
    L.pcb = new THREE.Group(); G.add(L.pcb);
    L.pcb.add(box(320, 160, PT, pcbMat(), 0, 0, -FD - PT / 2));
    L.floor = new THREE.Group(); L.floor.position.x = FLOOR_DX; G.add(L.floor);
    const tex = new THREE.TextureLoader().load('photo.jpg', () => draw()); tex.anisotropy = 8;
    L.photo = new THREE.Mesh(new THREE.PlaneGeometry(313, 153), new THREE.MeshBasicMaterial({ map: tex, color: 0xcfcfcf }));
    L.photo.position.z = -FD + 0.01; L.floor.add(L.photo); L.photo.visible = false;
    L.hub = new THREE.Group(); L.floor.add(L.hub);
    D.hub.forEach((p, i) => { const h = hub75(i === 0 ? 1 : -1); h.position.set(tx(p[0]), ty(p[1]), -FD); L.hub.add(h); });
    D.power.forEach(p => { const h = power(); h.position.set(tx(p[0]), ty(p[1]), -FD); L.hub.add(h); });
    L.elco = new THREE.Group(); L.floor.add(L.elco);
    D.elco.forEach(p => { const e = elco(); e.position.set(tx(p[0]), ty(p[1]), -FD); L.elco.add(e); });
    addDetails(); addMolding(); addFront();
    /* support imprimé 3D */
    L.support = new THREE.Group(); G.add(L.support);
    L.plateMat = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.72, metalness: 0.03 });   /* même noir que toutes les pièces imprimées */
    L.coverMat = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.7, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false });
    addCables(); addCarte(); addEnclosure();
    update();
  }
  /* ---------- support imprimé 3D : treillis de 3 mm vissé sur les inserts M3 de la matrice, 4 colonnes à inserts M2 pour la carte ---------- */
  const SUP = { t: 3.0, bar: 6, arm: 8, padR: 6.5, m3: 3.4, bossD: 6.5, insD: 3.0, insH: 4.5, maxArm: 70 };
  const HOLES = [[92.456, 26.67], [22.86, 74.676], [22.86, 32.2], [92.456, 74.676]];
  const toModel = v => [v.x + 156.5, 76.5 - v.y];
  function supportSpec() { /* tout en coordonnées "dos" (mm) */
    const inner = L.carte.children[0], V = (x, y, z) => new THREE.Vector3(x, y, z);
    const bosses = HOLES.map(h => toModel(toG(inner, V(h[0], h[1], 0))));
    const cor = [[9.5, 19.5], [105, 19.5], [105, 81.5], [9.5, 81.5]].map(c => toModel(toG(inner, V(c[0], c[1], 0))));   /* cadre sous la carte, en retrait de 2,5 mm */
    const xs = cor.map(c => c[0]), ys = cor.map(c => c[1]), R = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
    const bars = [], pads = [], P = a => [a[0], a[1]];
    for (let i = 0; i < 4; i++) bars.push([cor[i], cor[(i + 1) % 4], SUP.bar]);
    const ord = bosses.slice().sort((a, b) => Math.atan2(a[1] - (R.y0 + R.y1) / 2, a[0] - (R.x0 + R.x1) / 2) - Math.atan2(b[1] - (R.y0 + R.y1) / 2, b[0] - (R.x0 + R.x1) / 2));
    bars.push([ord[0], ord[2], 5], [ord[1], ord[3], 5]);
    bosses.forEach(b => { let best = null, bd = 1e9; cor.forEach((c, i) => { const q = cor[(i + 1) % 4], t = Math.max(0, Math.min(1, ((b[0] - c[0]) * (q[0] - c[0]) + (b[1] - c[1]) * (q[1] - c[1])) / ((q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2))), p = [c[0] + (q[0] - c[0]) * t, c[1] + (q[1] - c[1]) * t], d = Math.hypot(p[0] - b[0], p[1] - b[1]); if (d < bd) { bd = d; best = p; } }); bars.push([b, best, 6]); });
    /* inserts de la matrice à portée, en évitant la douille IN, la fiche 5V et leur zone de câbles */
    const avoid = [[D.hub[0][0], D.hub[0][1], 9, 18], [D.power[0][0] - 1.8, D.power[0][1], 9, 13]];
    const segHit = (a, b, bx) => { for (let k = 0; k <= 20; k++) { const x = a[0] + (b[0] - a[0]) * k / 20, y = a[1] + (b[1] - a[1]) * k / 20; if (Math.abs(x - bx[0]) < bx[2] && Math.abs(y - bx[1]) < bx[3]) return true; } return false; };
    const cand = D.inserts.map(p => { const cx = Math.max(R.x0, Math.min(R.x1, p[0])), cy = Math.max(R.y0, Math.min(R.y1, p[1])); return { p, q: [cx, cy], d: Math.hypot(p[0] - cx, p[1] - cy) }; })
      .filter(c => c.d <= SUP.maxArm && !avoid.some(bx => segHit(c.q, c.p, bx) || Math.abs(c.p[0] - bx[0]) < bx[2] + 6 && Math.abs(c.p[1] - bx[1]) < bx[3] + 6)).sort((a, b) => a.d - b.d).slice(0, 4);
    const screws = [];
    cand.forEach(c => {
      if (c.d > 0.1) bars.push([c.q, c.p, SUP.arm]);
      else { let best = null, bd = 1e9; bosses.forEach(b => { const d = Math.hypot(b[0] - c.p[0], b[1] - c.p[1]); if (d < bd) { bd = d; best = b; } }); bars.push([c.p, best, 6]); }
      pads.push([c.p, SUP.padR]); screws.push(c.p);
    });
    const inB = [D.hub[0][0], D.hub[0][1], 4.4 + 3.5, 12.7 + 3.5];   /* les barres ne passent pas sur la douille IN qui dépasse */
    const bars2 = bars.filter(b => !segHit(b[0], b[1], [inB[0], inB[1], inB[2] + b[2] / 2, inB[3] + b[2] / 2]));
    let duct = null; const dd = L.plan && L.plan.duct;
    if (dd) { const m = (x, y) => [x + 156.5, 76.5 - y];
      const a = m(dd.x0, dd.y1), b = m(dd.x1, dd.y0), ha = m(dd.hx0, dd.hy1), hb = m(dd.hx1, dd.hy0);
      duct = { x0: a[0], x1: b[0], y0: a[1], y1: b[1], z: dd.z, hx0: ha[0], hx1: hb[0], hy0: ha[1], hy1: hb[1], hz: dd.hz, plug: m(dd.plug[0], dd.plug[1]), baseX0: R.x1 };
      duct.tabs = [[duct.x0 + 7, duct.y0 - 4.5], [duct.x1 - 7, duct.y0 - 4.5], [duct.x0 + 7, duct.y1 + 4.5], [duct.x1 - 7, duct.y1 + 4.5]]; }
    return { bars: bars2, pads, screws, bosses, h: CARTE.z, R, duct };
  }
  function stadium(a, b, w) { /* barre à bouts ronds, en coordonnées scène */
    const ax = tx(a[0]), ay = ty(a[1]), bx = tx(b[0]), by = ty(b[1]), ang = Math.atan2(by - ay, bx - ax), r = w / 2, s = new THREE.Shape();
    s.absarc(ax, ay, r, ang + Math.PI / 2, ang + Math.PI * 1.5, false); s.absarc(bx, by, r, ang - Math.PI / 2, ang + Math.PI / 2, false); s.closePath(); return s;
  }
  function buildSupport() {
    if (!L.support) return;
    while (L.support.children.length) { const c = L.support.children.pop(); c.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    if (!L.carte || CARTE.flip) return;
    const sp = supportSpec(); L.supSpec = sp; const mat = L.plateMat, t = SUP.t;
    const holeAt = p => { const h = new THREE.Path(); h.absarc(tx(p[0]), ty(p[1]), SUP.m3 / 2, 0, Math.PI * 2, true); return h; };
    const near = (a, b, p) => { const t2 = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) || 1))); return Math.hypot(a[0] + (b[0] - a[0]) * t2 - p[0], a[1] + (b[1] - a[1]) * t2 - p[1]); };
    sp.bars.forEach(br => { const s = stadium(br[0], br[1], br[2]); sp.screws.forEach(p => { if (near(br[0], br[1], p) < br[2] / 2 + SUP.m3 / 2 - 0.2) s.holes.push(holeAt(p)); });
      L.support.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 }), mat)); });
    sp.pads.forEach(pd => { const s = new THREE.Shape(); s.absarc(tx(pd[0][0]), ty(pd[0][1]), pd[1], 0, Math.PI * 2, false); s.holes.push(holeAt(pd[0])); L.support.add(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 28 }), mat)); });
    sp.bosses.forEach(b => { /* colonne : plein en bas, trou Ø3,2 pour insert M2 en haut */
      const g = new THREE.Group(); g.position.set(tx(b[0]), ty(b[1]), 0);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(SUP.bossD / 2 + 1.5, SUP.bossD / 2 + 1.5, t, 28), mat); base.rotation.x = Math.PI / 2; base.position.z = t / 2; g.add(base);
      const lo = new THREE.Mesh(new THREE.CylinderGeometry(SUP.bossD / 2, SUP.bossD / 2, sp.h - t - SUP.insH, 28), mat); lo.rotation.x = Math.PI / 2; lo.position.z = t + (sp.h - t - SUP.insH) / 2; g.add(lo);
      g.add(tube(SUP.bossD / 2, SUP.insD / 2, sp.h - SUP.insH, sp.h, mat, 28));
      { const ins = tube(SUP.insD / 2 + 0.05, 1.0, sp.h - SUP.insH + 0.6, sp.h - 0.4, brass(), 20); ins.userData.ex = 'ins'; g.add(ins); }          /* insert laiton M2 */
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.9, 1.4, 20), panM()); sc.rotation.x = Math.PI / 2; sc.position.z = sp.h + 1.6 + 0.7; sc.userData.ex = 'm2'; g.add(sc);   /* vis M2 × 5 tête cylindrique cruciforme (coffret) */
      { const sk = new THREE.Mesh(threadGeo(2, 0.4, 5.6), panM()); sk.rotation.x = Math.PI / 2; sk.position.z = sp.h + 1.6 - 2.8; sk.userData.ex = 'm2'; g.add(sk); }   /* tige M2 */
      [0, Math.PI / 2].forEach(r => { const cr = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.3), hexM()); cr.rotation.z = r; cr.position.z = sp.h + 1.6 + 1.42; cr.userData.ex = 'm2'; g.add(cr); });
      L.support.add(g);
    });
    buildExtra();
    sp.screws.forEach(p => { if (L.supExtra && L.supExtra.skip && L.supExtra.skip.some(q => Math.hypot(q[0] - tx(p[0]), q[1] - ty(p[1])) < 1)) return; const g = new THREE.Group(); g.position.set(tx(p[0]), ty(p[1]), t); /* vis M3 tête cylindrique dans les inserts de la matrice */
      const h = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 2.0, 1.85, 32), panM()); h.rotation.x = Math.PI / 2; h.position.z = -0.93; g.add(h);   /* vis M4 x 8 tête fraisée, au ras du support */
      { const sk = new THREE.Mesh(threadGeo(4, 0.7, 6.2), panM()); sk.rotation.x = Math.PI / 2; sk.position.z = -1.8 - 3.1; g.add(sk); }
      [0, Math.PI / 2].forEach(r => { const cr = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 0.4), hexM()); cr.rotation.z = r; cr.position.z = -0.15; g.add(cr); }); g.userData.ex = 'm3'; L.support.add(g); });
  }
  function visM() { return M('visnoire', 0x16171a, 0.32, 0.55); }
  function hexM() { return M('vishex', 0x030303, 0.95, 0); }
  function panM() { return M('visinox', 0xc3c7ce, 0.33, 0.6); }
  function buildExtra() {   /* colonnes à insert M3 ajoutées au support pour visser le capot */
    const x = L.supExtra; if (!x) return; const mat = L.plateMat;
    x.arms.forEach(a => { const ang = Math.atan2(a[3] - a[1], a[2] - a[0]), r = a[4] / 2, sh = new THREE.Shape(); sh.absarc(a[0], a[1], r, ang + Math.PI / 2, ang + Math.PI * 1.5, false); sh.absarc(a[2], a[3], r, ang - Math.PI / 2, ang + Math.PI / 2, false); sh.closePath();
      L.support.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: SUP.t, bevelEnabled: false, curveSegments: 14 }), mat)); });
    (x.boxes || []).forEach(b => L.support.add(box(b[1] - b[0], b[3] - b[2], b[5] - b[4], mat, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[4] + b[5]) / 2)));
    x.bosses.forEach(b => { const g = new THREE.Group(); g.position.set(b[0], b[1], 0);
      const lo = new THREE.Mesh(new THREE.CylinderGeometry(x.od / 2, x.od / 2, x.top - 5, 32), mat); lo.rotation.x = Math.PI / 2; lo.position.z = (x.top - 5) / 2; g.add(lo);
      g.add(tube(x.od / 2, x.ins / 2, x.top - 5, x.top, mat, 32)); { const ins = tube(x.ins / 2 + 0.05, 1.5, x.top - 4.4, x.top - 0.3, brass(), 24); ins.userData.ex = 'ins'; g.add(ins); } L.support.add(g); });
  }
  function buildDuct(sp) { /* couloir : semelle (même pièce que le support) + capot vissé (2e pièce) */
    const d = sp.duct; if (!d) return; const t = SUP.t, mat = L.plateMat, cm = L.coverMat;
    const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(tx(x0), ty(y0)); s.lineTo(tx(x1), ty(y0)); s.lineTo(tx(x1), ty(y1)); s.lineTo(tx(x0), ty(y1)); s.closePath(); return s; };
    const hole = (x0, y0, x1, y1) => { const h = new THREE.Path(); h.moveTo(tx(x0), ty(y0)); h.lineTo(tx(x0), ty(y1)); h.lineTo(tx(x1), ty(y1)); h.lineTo(tx(x1), ty(y0)); h.closePath(); return h; };
    const base = rect(d.baseX0, d.y0 - 9, d.x1 + 1, d.y1 + 9); base.holes.push(hole(d.plug[0] - 6.0, d.plug[1] - 10.2, d.plug[0] + 6.0, d.plug[1] + 10.2));
    L.support.add(new THREE.Mesh(new THREE.ExtrudeGeometry(base, { depth: t, bevelEnabled: false }), mat));
    d.tabs.forEach(p => { const k = tube(4.5, 1.6, 0, 6, mat, 24); k.position.set(tx(p[0]), ty(p[1]), 0); L.support.add(k); });
    const C = new THREE.Group(); L.cover = C; L.support.add(C);
    const bx = (x0, x1, y0, y1, z0, z1) => box(Math.abs(x1 - x0), Math.abs(y1 - y0), z1 - z0, cm, tx((x0 + x1) / 2), ty((y0 + y1) / 2), (z0 + z1) / 2);
    const W = 2;
    const roof = rect(d.x0, d.y0, d.x1, d.y1); roof.holes.push(hole(d.x0 - 0.01 + 0.02, d.hy0 + W, d.hx1 - W, d.hy1 - W));
    const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(roof, { depth: W, bevelEnabled: false }), cm); rm.position.z = d.z - W; C.add(rm);
    C.add(bx(d.x0, d.x1, d.y0, d.y0 + W, t, d.z)); C.add(bx(d.x0, d.x1, d.y1 - W, d.y1, t, d.z)); C.add(bx(d.x1 - W, d.x1, d.y0, d.y1, t, d.z));
    C.add(bx(d.hx0, d.hx1, d.hy0, d.hy1, d.hz - W, d.hz));                                       /* toit du capot de la nappe */
    C.add(bx(d.hx0, d.hx1, d.hy0, d.hy0 + W, d.z - W, d.hz)); C.add(bx(d.hx0, d.hx1, d.hy1 - W, d.hy1, d.z - W, d.hz));
    C.add(bx(d.hx1 - W, d.hx1, d.hy0, d.hy1, d.z - W, d.hz)); C.add(bx(d.hx0, d.hx0 + W, d.hy0, d.hy1, d.hz - 4, d.hz));
    C.add(bx(d.hx0, d.x0, d.hy0, d.hy1, d.z - W, d.z));                                          /* rebord au-dessus de la carte */
    d.tabs.forEach(p => { C.add(bx(p[0] - 4.5, p[0] + 4.5, p[1] < d.y0 ? p[1] - 4.5 : d.y1 - W, p[1] < d.y0 ? d.y0 + W : p[1] + 4.5, 6, 8));
      const sc = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.0, 1.4, 20), steel()); sc.rotation.x = Math.PI / 2; sc.position.set(tx(p[0]), ty(p[1]), 8.7); C.add(sc); });
  }
  function update() { if (!inited) return; buildSupport(); draw(); }
  function light(o) {   /* az/el en radians : direction de la lumière principale ; int, rim, amb : intensités */
    const P = Object.assign(L.lp || { az: 0.55, el: 0.62, int: 1.35, rim: 1, amb: 0.45, warm: 0.55 }, o); L.lp = P; if (!L.key) return;
    const r = 1100; L.key.position.set(r * Math.cos(P.el) * Math.sin(P.az), r * Math.sin(P.el), r * Math.cos(P.el) * Math.cos(P.az)); L.key.intensity = P.int;
    if (L.rimC) { L.rimC.intensity = 0.9 * P.rim; L.rimW.intensity = P.warm * P.rim; } if (L.amb) L.amb.intensity = P.amb; if (L.fill) L.fill.intensity = 0.5 * Math.min(1, P.amb / 0.45); }
  function enhance(o) { if (o.userData._enh) return; o.userData._enh = 1; if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
    let solid = true; ms.forEach(m => { if (!m) return; if (m.map) { m.map.anisotropy = L.maxAniso || 8; m.map.needsUpdate = true; } if (m.transparent || m.isMeshBasicMaterial || m.isLineBasicMaterial) solid = false;
      if (m.isMeshStandardMaterial && !m.userData._env) { m.userData._env = 1; m.envMapIntensity = m.metalness > 0.4 ? 1.1 : 0.55; } });
    if (solid) { o.castShadow = true; o.receiveShadow = true; } }
  function draw() {
    if (!inited) return; if ((L.enhN = (L.enhN || 0) + 1) % 15 === 1) S.traverse(enhance);
    const c = R.domElement, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * R.getPixelRatio()) || c.height !== Math.round(h * R.getPixelRatio())) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (L.comp) { L.comp.setPixelRatio(R.getPixelRatio()); L.comp.setSize(w, h); } if (L.floorR) { const rt = L.floorR.getRenderTarget(); rt.setSize(Math.round(w * R.getPixelRatio() * 0.6), Math.round(h * R.getPixelRatio() * 0.6)); } }
    Gc.rotation.set(rx, ry, 0, 'YXZ'); Gc.position.set(pan[0], pan[1], 0); G.rotation.set(0, 0, rz);
    { const hp = L.hinge || [0, 0, 0]; L.tilt.position.set(hp[0], hp[1], hp[2]); L.tilt.rotation.set(L.tiltA || 0, 0, 0);
      const [px, py] = L.pivot || [0, 0], c = Math.cos(rz), sn = Math.sin(rz); G.position.set(px - (c * px - sn * py) - hp[0], py - (sn * px + c * py) - hp[1], -hp[2]);
      if (L.arm) L.arm.position.set(-hp[0], -hp[1], -hp[2] + (L.exCap || 0)); const t = L.exT || 0;
      if (L.stParts) { if (L.stParts.rotor) L.stParts.rotor.position.z = 95 * t; if (L.stParts.rotor) L.stParts.rotor.children.forEach(c => { if (c.userData.exr === undefined) return; if (c.userData.z0 === undefined) c.userData.z0 = c.position.z; c.position.z = c.userData.z0 + c.userData.exr * t; }); if (L.stParts.rotor) L.stParts.rotor.traverse(c => { if (!c.userData.plg) return; if (c.userData.pz0 === undefined) c.userData.pz0 = c.position.z; c.position.z = c.userData.pz0 + (L.plLift || 0); }); if (L.stParts.head) L.stParts.head.position.z = 75 * t; [L.stParts.column, L.stParts.base].forEach(P0 => P0 && P0.children.forEach(c => { const u = c.userData; if (u.exx === undefined && u.exy === undefined) return; if (u.p0 === undefined) u.p0 = [c.position.x, c.position.y]; c.position.x = u.p0[0] + (u.exx || 0) * t; c.position.y = u.p0[1] + (u.exy || 0) * t; })); } L.standF.position.z = (L.exCap || 0) + 170 * t; L.standF.position.y = 0; if (L.stParts && L.stParts.base) L.stParts.base.position.y = -70 * t; }
    updLink();
    { const nr = Math.max(0.2, Math.min(8, dist / 60)), fr = Math.max(2500, dist * 6); if (cam.near !== nr || cam.far !== fr) { cam.near = nr; cam.far = fr; cam.updateProjectionMatrix(); } } cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
    if (L.sfloor) { L.sfloor.position.y = L.floorY - 182 * (L.exT || 0); L.sfloor.visible = L.floorOn !== false && !!L.stParts; }
    if (!L.rq && !L.hold) { L.rq = true; requestAnimationFrame(renderNow); }
  }
  function renderNow() { L.rq = false; if (L.hold) return; if (L.custom) { L.custom(); return; } R.shadowMap.needsUpdate = true; if (L.comp && L.fxOn !== false) { if (L.grade) L.grade.uniforms.time.value = performance.now() / 1000 % 100; L.comp.render(); } else R.render(S, cam); }
  function init(canvas) {
    if (inited) return; inited = true;
    R = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, preserveDrawingBuffer: true });
    R.setPixelRatio(Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)));   /* sur-échantillonnage x1,5 mini : arêtes nettes */
    S = new THREE.Scene();
    { const bc = document.createElement('canvas'); bc.width = bc.height = 512; const gx = bc.getContext('2d'), gr = gx.createRadialGradient(256, 190, 10, 256, 240, 360); gr.addColorStop(0, '#0d0e10'); gr.addColorStop(0.55, '#060708'); gr.addColorStop(1, '#020203'); gx.fillStyle = gr; gx.fillRect(0, 0, 512, 512); S.background = new THREE.CanvasTexture(bc); }
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = true;
    { /* environnement studio (reflets) : boîte sombre + softbox */ const es = new THREE.Scene(), bm = new THREE.MeshBasicMaterial({ color: 0x2a2e33, side: THREE.BackSide }); es.add(new THREE.Mesh(new THREE.BoxGeometry(100, 60, 100), bm));
      const lb = (w, h, x, y, z, c, ry, rx) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); es.add(m); };
      lb(40, 10, 0, 29, 0, 0xffffff, 0, Math.PI / 2); lb(30, 20, 49, 8, 10, 0xcfd8ff, -Math.PI / 2); lb(30, 20, -49, 5, -10, 0x9fb0c8, Math.PI / 2); lb(60, 6, 0, 10, -49, 0xffffff, 0); lb(20, 30, 10, 5, 49, 0xe8e8e8, Math.PI);
      const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); }
    cam = new THREE.PerspectiveCamera(30, 1, 8, 2500);
    S.add(new THREE.HemisphereLight(0xffffff, 0x30343a, 0.45));
    const k = new THREE.DirectionalLight(0xffffff, 1.35); k.position.set(480, 660, 780); k.castShadow = true; k.shadow.mapSize.set(4096, 4096);
    Object.assign(k.shadow.camera, { left: -750, right: 750, top: 750, bottom: -750, near: 100, far: 2600 }); k.shadow.bias = -0.0009; k.shadow.normalBias = 1.4; k.shadow.radius = 3; S.add(k); S.add(k.target);
    const f = new THREE.DirectionalLight(0xbfd4ff, 0.5); f.position.set(-220, -80, 160); S.add(f);
    const r = new THREE.DirectionalLight(0xffffff, 0.3); r.position.set(40, -200, 120); S.add(r);
    L.maxAniso = R.capabilities.getMaxAnisotropy(); L.key = k; L.fill = f; L.back = r; R.shadowMap.autoUpdate = false;
    /* éclairage studio : deux contre-jours (froid / chaud) qui découpent les silhouettes */
    L.rimC = new THREE.DirectionalLight(0x8fb8ff, 0.9); L.rimC.position.set(-500, 300, -700); S.add(L.rimC);
    L.rimW = new THREE.DirectionalLight(0xffc48a, 0.55); L.rimW.position.set(600, 120, -500); S.add(L.rimW);
    L.amb = S.children.find(o => o.isHemisphereLight); light({});
    /* sol de studio : miroir noir brillant qui se fond dans le fond */
    if (THREE.Reflector) { const w = canvas.clientWidth || 1200, h = canvas.clientHeight || 800, pr = R.getPixelRatio();
      const fl = new THREE.Group(); L.sfloor = fl; L.floorY = 0;
      const mir = new THREE.Reflector(new THREE.PlaneGeometry(9000, 9000), { clipBias: 0.003, textureWidth: Math.round(w * pr * 0.6), textureHeight: Math.round(h * pr * 0.6), color: 0x707276 });
      mir.rotation.x = -Math.PI / 2; mir.castShadow = mir.receiveShadow = false; fl.add(mir); L.floorR = mir;
      const fc = document.createElement('canvas'); fc.width = fc.height = 512; const fx = fc.getContext('2d'), fg = fx.createRadialGradient(256, 256, 0, 256, 256, 256); fg.addColorStop(0, 'rgba(255,255,255,0.12)'); fg.addColorStop(0.3, 'rgba(255,255,255,0.32)'); fg.addColorStop(0.8, 'rgba(255,255,255,0.97)'); fg.addColorStop(1, 'rgba(255,255,255,1)'); fx.fillStyle = fg; fx.fillRect(0, 0, 512, 512);
      const veil = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), new THREE.MeshBasicMaterial({ color: 0x050607, transparent: true, alphaMap: new THREE.CanvasTexture(fc), depthWrite: false }));
      veil.rotation.x = -Math.PI / 2; veil.position.y = 0.3; veil.renderOrder = -1; fl.add(veil);
      const cap = new THREE.Mesh(new THREE.RingGeometry(2090, 6000, 64), new THREE.MeshBasicMaterial({ color: 0x050607, side: THREE.DoubleSide })); cap.rotation.x = -Math.PI / 2; cap.position.y = 0.35; fl.add(cap);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(4200, 4200), new THREE.ShadowMaterial({ opacity: 0.55 })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.5; sh.receiveShadow = true; fl.add(sh);
      fl.traverse(o => { o.userData._enh = 1; }); sh.receiveShadow = true; L.floorPending = fl; }
    /* post-production : halo des LEDs et reflets forts (bloom), vignette, grain, léger étalonnage */
    if (THREE.EffectComposer && THREE.UnrealBloomPass) { const w = canvas.clientWidth || 1200, h = canvas.clientHeight || 800, pr = R.getPixelRatio();
      const rt = R.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget ? (() => { const t = new THREE.WebGLMultisampleRenderTarget(w * pr, h * pr, { format: THREE.RGBAFormat, stencilBuffer: true }); t.samples = Math.min(8, R.capabilities.maxSamples || 4); return t; })() : new THREE.WebGLRenderTarget(w * pr, h * pr, { stencilBuffer: true });
      const C = new THREE.EffectComposer(R, rt); C.setPixelRatio(pr); C.setSize(w, h); C.addPass(new THREE.RenderPass(S, cam));
      L.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.45, 0.82); C.addPass(L.bloom);
      L.grade = new THREE.ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, vig: { value: 1.0 }, grain: { value: 0.035 }, lift: { value: 0 } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: 'uniform sampler2D tDiffuse;uniform float time,vig,grain,lift;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;col=mix(col,col*col*(3.0-2.0*col),0.25);float d=distance(vUv,vec2(0.5));col*=mix(1.0,smoothstep(0.85,0.25,d),0.65*vig);col+=lift;col+=(h(vUv*vec2(1731.0,977.0)+time)-0.5)*grain;gl_FragColor=vec4(col,1.0);}' });
      L.grade.uniforms.vig.value = 0; L.grade.uniforms.grain.value = 0; L.comp = C; }   /* sans grain ni vignette */
    build(); if (L.floorPending && L.standF) L.standF.add(L.floorPending);
    let dr = null; const ptrs = new Map(); canvas.style.touchAction = 'none'; const pd = () => { const p = [...ptrs.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1; }, pc = () => { const p = [...ptrs.values()]; return [(p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2]; };
    const rayG = e => { const r = canvas.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), cam);
      G.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(G.matrixWorld).invert(); return { rc, o: rc.ray.origin.clone().applyMatrix4(inv), d: rc.ray.direction.clone().transformDirection(inv) }; };
    canvas.addEventListener('pointerdown', e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { dr = { pinch: pd(), d0: dist, c: pc() }; canvas.setPointerCapture(e.pointerId); return; } if (L.picker && L.picker.down(e, rayG(e))) { dr = { pick: true }; canvas.setPointerCapture(e.pointerId); return; } dr = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 2 || !!window.SIM_PAN }; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; });
    canvas.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); dr = null; });
    canvas.addEventListener('pointerup', e => { ptrs.delete(e.pointerId); if (dr && dr.pinch) { dr = null; return; } if (dr && dr.pick && L.picker) L.picker.up(e); dr = null; if (canvas.style.cursor === 'grabbing') canvas.style.cursor = 'grab'; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('pointermove', e => {
      if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (!dr) return; if (dr.pinch) { if (ptrs.size >= 2) { dist = Math.max(8, Math.min(8000, dr.d0 * dr.pinch / pd())); const c = pc(); pan[0] += (c[0] - dr.c[0]) * dist / 700; pan[1] -= (c[1] - dr.c[1]) * dist / 700; dr.c = c; draw(); } return; } if (dr.pick) { L.picker.move(e, rayG(e)); return; } const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.x = e.clientX; dr.y = e.clientY;
      if (dr.pan) { pan[0] += dx * dist / 700; pan[1] -= dy * dist / 700; } else { ry += dx * 0.008; rx = Math.max(-1.55, Math.min(1.55, rx + dy * 0.008)); }
      draw();
    });
    canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.max(8, Math.min(8000, dist * Math.exp(Math.max(-0.5, Math.min(0.5, e.deltaY * 0.0012))))); draw(); }, { passive: false });
    window.addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === '+' || e.key === '=') { dist = Math.max(8, dist / 1.25); draw(); } else if (e.key === '-' || e.key === '_') { dist = Math.min(8000, dist * 1.25); draw(); } });
    window.addEventListener('resize', draw);
    draw();
  }
  window.Model3D = {
    init: init, update: update, draw: draw,
    show(k, on) { if (L[k]) { L[k].visible = on; if (k === 'carte') updateCables(); draw(); } },
    carte: CARTE, place: placeCarte,
    verso(on) { CARTE.flip = on; ['frame', 'inserts', 'pcb', 'floor', 'support', 'photo', 'front'].forEach(k => { if (L[k]) L[k].visible = !on; }); if (!on) { L.support.visible = false; L.photo.visible = false; } L.carte.visible = true; placeCarte(); return on; },
    rotate() { if (CARTE.flip) return; CARTE.rot = (CARTE.rot + 180) % 360; placeCarte(); },
    move(dx, dy) { if (CARTE.flip) return; CARTE.cx += dx; CARTE.cy += dy; placeCarte(); },
    cables(on) { L.cablesOff = !on; updateCables(); if (L.cablesOff) L.cables.visible = false; draw(); },
    toggle(k) { if (L[k]) { L[k].visible = !L[k].visible; if (k === 'carte') updateCables(); draw(); return L[k].visible; } },
    frameOpacity(o) { ['plastic', 'plastic2'].forEach(n => { mats[n].transparent = o < 1; mats[n].opacity = o; }); draw(); },
    photoOpacity(o) { L.photo.visible = o > 0; L.sil.visible = !(o > 0); L.photo.material.transparent = o < 1; L.photo.material.opacity = o; draw(); },
    plateOpacity(o) { L.plateMat.opacity = o; draw(); },
    view(n) {
      pan = [0, 0];
      if (n === 'back') { rx = 0; ry = 0; dist = 430; }
      else if (n === 'verso') { rx = 0.55; ry = -0.4; dist = 230; }
      else if (n === 'obl') { rx = 0.6; ry = -0.55; dist = 450; }
      else if (n === 'pied') { rx = 0.1; ry = 2.55; dist = 1400; pan = [0, 200]; }
      else if (n === 'piedar') { rx = 0.3; ry = -0.6; dist = 1400; pan = [0, 200]; }
      else if (n === 'side') { rx = 0.25; ry = 1.45; dist = 420; }
      else if (n === 'hub') { rx = 0.75; ry = 0.55; dist = 120; pan = [-(tx(34.2)) * 0.9 - 6, -ty(76.5) - 2]; }
      else if (n === 'pow') { rx = 0.8; ry = -0.3; dist = 110; pan = [-tx(188.5) - 4, 0]; }
      draw();
    },
    focus(P, a, b, d) { rx = a; ry = b; const v = new THREE.Vector3(P[0], P[1], P[2]).applyEuler(new THREE.Euler(a, b, 0, 'YXZ')); pan = [-v.x, -v.y]; dist = d + v.z; draw(); },
    setView(a, b, d, px, py) { rx = a; ry = b; dist = d; pan = [px || 0, py || 0]; draw(); },
    supportSpec() { return L.supSpec; }, supportGroup() { return L.support; }, supportMat() { return L.plateMat; },
    plan() { const P = L.plan; if (!P) return null; const a = v => [v.x, v.y, v.z]; return { rib: P.ribPts.map(a), pw: P.pw.map(a), back: P.back.map(a), E: a(P.E) }; },
    coverOpacity(o) { L.coverMat.opacity = o; L.coverMat.transparent = o < 1; L.coverMat.depthWrite = o >= 1; draw(); },
    portrait(on) { animRot(on ? Math.PI / 2 : 0); },
    rot(deg) { rz = deg * Math.PI / 180; draw(); },
    housing(mode) { if (!L.housing) return; L.housing.visible = mode !== 'off'; [L.housMat, L.capMat].forEach(m => { m.transparent = mode === 'tr'; m.opacity = mode === 'tr' ? 0.28 : 1; m.depthWrite = mode !== 'tr'; m.needsUpdate = true; }); draw(); },
    stand(on) { if (L.stand) { L.stand.visible = on; draw(); } },
    group() { return G; },
    fixedGroup() { return L.standF; },
    rotZ() { return rz; },
    tiltA() { return L.tiltA || 0; },
    redraw() { draw(); },
    housingGroup() { return L.housing; }, housingMat() { return L.housMat; },
    obstacleGroups() { return [L.carte, L.cables, L.hub, L.support].filter(Boolean); },
    feature(gx, gy, gz) { const v = toG(L.carte.children[0], new THREE.Vector3(gx, gy, gz)); return [v.x, v.y, v.z]; },
    usbCable(p, route, armRoute, link) { L.usbLast = p; L.usbRoute = route; L.usbArm = armRoute; L.usbLinkD = link || null; L.linkRz = null; addUsbCable(p ? { usb: p, route, armRoute } : null); if (L.usbPlug) { L.usbPlug.position.z += 85 * (L.exT || 0); L.usbA.position.z = 85 * (L.exT || 0); L.usbPlug.position.x = L.usbA.position.x = -40 * (L.exT || 0); } draw(); },
    usbShow(on) { L.usbHide = !on; addUsbCable(L.usbLast ? { usb: L.usbLast, route: L.usbRoute, armRoute: L.usbArm } : null); draw(); return on; },
    setPivot(x, y) { L.pivot = [x, y]; draw(); },
    dbgLink() { if (!L.usbL) return null; L.usbL.geometry.computeBoundingBox(); const b = L.usbL.geometry.boundingBox; return [b.min.toArray().map(v => +v.toFixed(1)), b.max.toArray().map(v => +v.toFixed(1)), L.usbL.visible, L.usbLinkD]; },
    setStand(parts, hinge) { if (!L.arm) { L.arm = new THREE.Group(); L.tilt.add(L.arm); } [L.arm, L.standF].forEach(g => { [...g.children].forEach(o => { if (o === L.usbB || o === L.sfloor) return; g.remove(o); if (o.geometry) o.geometry.dispose(); }); });
      L.stParts = parts || null; L.hinge = parts ? hinge : null; if (parts) { [parts.rotor, parts.head].forEach(o => o && L.arm.add(o)); [parts.column, parts.base].forEach(o => o && L.standF.add(o)); } draw(); },
    tilt(deg) { L.tiltA = deg * Math.PI / 180; draw(); },
    setArm() { },
    plunger(v) { L.plLift = v; draw(); },
    light(o) { light(o || {}); draw(); }, lightState() { return Object.assign({}, L.lp); },
    fx(o) { if (o.bloom !== undefined && L.bloom) L.bloom.strength = o.bloom; if (o.vig !== undefined && L.grade) L.grade.uniforms.vig.value = o.vig; if (o.lift !== undefined && L.grade) L.grade.uniforms.lift.value = o.lift; if (o.on !== undefined) L.fxOn = o.on; draw(); },
    setFloor(y) { L.floorY = y; draw(); }, floor(on) { L.floorOn = on; draw(); },
    _int() { return { S, cam, R, G, Gc, L, CARTE }; },
    _floor() { return L.sfloor; },
    view3() { return { rx, ry, dist, pan: pan.slice() }; },
    carteDz() { return L.carte ? L.carte.position.z - CARTE.z : 0; },
    attachCarte(o) { const C = L.carte; if (!C) return false; const z = C.position.z; C.position.z = CARTE.z; C.updateMatrix(); const inv = C.matrix.clone().invert(); C.position.z = z; C.updateMatrix();
      o.updateMatrix(); const m = inv.multiply(o.matrix); if (o.parent !== C) { if (o.parent) o.parent.remove(o); C.add(o); } m.decompose(o.position, o.quaternion, o.scale); return true; },
    exInfo() { return L.supSpec ? { sp: L.supSpec, t: SUP.t } : null; },
    explode(t, cap) { L.exT = t; L.exCap = cap; if (L.support) L.support.position.z = 30 * t; if (L.carte) L.carte.position.z = CARTE.z + 85 * t; if (L.cables) L.cables.position.z = 55 * t;
      if (L.carte) L.carte.children[0].children.forEach(o => { const k = o.userData.exk || 0; if (o.userData.exc === undefined) return; if (k === undefined) return; if (o.userData.cz0 === undefined) o.userData.cz0 = o.position.z; o.position.z = o.userData.cz0 + k * t; });
      const lift = { m3: 22, m2: 75, ins: 9 }; if (L.support) L.support.traverse(o => { const k = o.userData.ex; if (!k) return; if (o.userData.z0 === undefined) o.userData.z0 = o.position.z; o.position.z = o.userData.z0 + lift[k] * t; });
      if (L.usbPlug) { L.usbPlug.position.z = L.usbPlug.userData.z0 + 85 * t; L.usbA.position.z = 85 * t; L.usbPlug.position.x = -40 * t; L.usbA.position.x = -40 * t; } if (L.usbB) L.usbB.visible = t < 0.01; draw(); },
    onBoard(f) { L.onBoard = f; },
    supportGroup() { return L.support; },
    supportExtra(x) { L.supExtra = x; buildSupport(); draw(); },
    setPicker(p) { L.picker = p; },
    toLocal(v) { G.updateMatrixWorld(true); return G.worldToLocal(v.clone()); },
    board() { return { cx: CARTE.cx, cy: CARTE.cy, z: CARTE.z, rot: CARTE.rot }; },
    shot() { draw(); return R.domElement.toDataURL('image/png'); }
  };
})();
