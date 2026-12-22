/* Simulation de la matrice LED 128×64 : applications (heure + météo, métro, F1, bourse, musique, assistant IA, photos) et effets,
   qui s'adaptent à l'orientation (horizontal 128×64 / vertical 64×128), et afficheur 7 segments FJ3361AH qui montre le courant estimé. */
(function () {
  const PW = 128, PH = 64, PX = 12;
  const small = document.createElement('canvas'); small.width = PW; small.height = PH; const sc = small.getContext('2d', { willReadFrequently: true });
  const big = document.createElement('canvas'); big.width = PW * PX; big.height = PH * PX; const bc = big.getContext('2d');
  let glowM = null, segDz = 7.26;
  const mask = document.createElement('canvas'); mask.width = big.width; mask.height = big.height;
  { const m = mask.getContext('2d'); m.fillStyle = '#010102'; m.fillRect(0, 0, mask.width, mask.height); m.globalCompositeOperation = 'destination-out';
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) { const g = m.createRadialGradient(x * PX + PX / 2, y * PX + PX / 2, 0.5, x * PX + PX / 2, y * PX + PX / 2, PX * 0.46); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.75, 'rgba(0,0,0,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(x * PX, y * PX, PX, PX); } }
  /* toile logique : 128×64 en horizontal, 64×128 en vertical */
  const LC = { l: document.createElement('canvas'), p: document.createElement('canvas') }; LC.l.width = 128; LC.l.height = 64; LC.p.width = 64; LC.p.height = 128;
  const CTX = { l: LC.l.getContext('2d', { willReadFrequently: true }), p: LC.p.getContext('2d', { willReadFrequently: true }) }, IMG = { l: CTX.l.createImageData(128, 64), p: CTX.p.createImageData(64, 128) };
  let c = CTX.l, w = 128, h = 64, D = IMG.l.data, ori = 'l';
  const hsv = (hh, s, v) => { hh = ((hh % 1) + 1) % 1; const i = Math.floor(hh * 6), f = hh * 6 - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s); const r = [v, q, p, p, t, v][i], g = [t, v, v, q, p, p][i], b = [p, p, t, v, v, q][i]; return [r * 255, g * 255, b * 255]; };
  const rgb = a => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
  const put = (x, y, col) => { const i = (y * w + x) * 4; D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2]; D[i + 3] = 255; };
  const flush = () => c.putImageData(ori === 'l' ? IMG.l : IMG.p, 0, 0);
  const cls = (col = '#000') => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
  /* texte net « pixel » : rendu une fois hors écran puis seuillé (pas d'anticrénelage), comme une vraie police bitmap de matrice LED */
  const FPX = sz => sz <= 9 ? 10 : sz <= 13 ? 15 : sz <= 24 ? 20 : 30, FONT = (size, wt) => `${FPX(size)}px Tiny5, Verdana, "DejaVu Sans", sans-serif`,   /* Tiny5 : police pixel (OFL) dessinée sur la grille de 5 px, nette à 10 / 20 / 30 px */ scr = document.createElement('canvas'), sx = scr.getContext('2d', { willReadFrequently: true }), tcache = new Map();
  const TW = (s, size, wt = 'bold') => { sx.font = FONT(size, wt); return Math.ceil(sx.measureText(s).width); };
  function glyphs(s, size, col, wt) { const key = s + '|' + size + '|' + col + '|' + wt; let g = tcache.get(key); if (g) return g;
    const tw = TW(s, size, wt) + 4, th = Math.ceil(size * 1.45) + 2; scr.width = tw; scr.height = th; sx.font = FONT(size, wt); sx.textBaseline = 'top'; sx.fillStyle = col; sx.fillText(s, 1, 1);
    const id = sx.getImageData(0, 0, tw, th), d = id.data; for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 105 ? 255 : 0; g = document.createElement('canvas'); g.width = tw; g.height = th; g.getContext('2d').putImageData(id, 0, 0);
    if (tcache.size > 600) tcache.clear(); tcache.set(key, g); return g; }
  const T = (s, x, y, size, col, al = 'left', wt = 'bold') => { if (!s) return; const g = glyphs(String(s), size, col, wt), tw = g.width - 4; const xl = al === 'center' ? x - tw / 2 : al === 'right' ? x - tw : x; c.drawImage(g, Math.round(xl) - 1, Math.round(y) - 1); };
  const rect = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); };
  const circ = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 2 * Math.PI); c.fill(); };
  let MQ = null;
  const marquee = (s, x, y, ww, size, col, t, sp = 18, wt = 'bold') => { const tw = TW(s, size, wt); c.save(); c.beginPath(); c.rect(x, y - 1, ww, size + 3); c.clip(); if (tw <= ww) T(s, x, y, size, col, 'left', wt); else { const off = Math.round((Math.max(0, MQ === null ? t : t - MQ) * sp) % (tw + 20)); T(s, x - off, y, size, col, 'left', wt); T(s, x - off + tw + 20, y, size, col, 'left', wt); } c.restore(); };

  /* ---------- audio synthétique + FFT (ce que capterait le micro I2S de la carte) ---------- */
  function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr; re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi; const tt = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = tt; } } } }
  const FS = 22050, N = 1024, notes = [[110, 220, 277, 330], [98, 196, 247, 294], [87, 175, 220, 262], [98, 196, 247, 294]];
  function audioFrame(t) { const re = new Float32Array(N), im = new Float32Array(N), beat = 60 / 118, ch = notes[Math.floor(t / (4 * beat)) % 4];
    for (let i = 0; i < N; i++) { const s = t + i / FS, pb = s % beat, k = Math.exp(-pb * 18) * Math.sin(2 * Math.PI * (55 + 90 * Math.exp(-pb * 30)) * pb) * 0.9, hh = ((s / (beat / 2)) % 1 < 0.06) ? (Math.random() - 0.5) * 0.35 : 0;
      const bass = 0.35 * Math.sin(2 * Math.PI * ch[0] * s) * (0.6 + 0.4 * Math.exp(-pb * 4)), pad = 0.12 * (Math.sin(2 * Math.PI * ch[1] * s) + Math.sin(2 * Math.PI * ch[2] * s) + Math.sin(2 * Math.PI * ch[3] * s));
      const lead = 0.1 * Math.sin(2 * Math.PI * ch[3] * 2 * s * (1 + 0.003 * Math.sin(2 * Math.PI * 5 * s))) * ((s / beat) % 2 < 1.2 ? 1 : 0.2); re[i] = (k + hh + bass + pad + lead) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1))); }
    fft(re, im); const mag = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i]); return mag; }
  let LEV = null, NOW = null;   /* LEV(t, n) : spectre réel de la musique du film (0..1) */
  const bars = new Float32Array(128), peaks = new Float32Array(128);
  function spectrumReal(t, x0, y0, ww, hh, nb) { const v = LEV(t, nb), bw = ww / nb;
    for (let b = 0; b < nb; b++) { const n = Math.max(1, Math.round(v[b] * (hh - 2))); peaks[b] = Math.max(v[b], peaks[b] - 0.014);
      for (let y = 0; y < n; y++) { const q = y / hh; rect(x0 + b * bw, y0 + hh - 1 - y, bw > 2 ? bw - 1 : Math.max(1, bw), 1, rgb(hsv(0.56 + 0.40 * q, 0.95 - 0.55 * Math.pow(q, 3), 0.55 + 0.45 * q))); }
      rect(x0 + b * bw, y0 + hh - 2 - Math.round(peaks[b] * (hh - 2)), bw > 2 ? bw - 1 : Math.max(1, bw), 1, '#ffffff'); } }
  function spectrum(t, x0, y0, ww, hh, nb, vertical) { if (LEV && !vertical) return spectrumReal(t, x0, y0, ww, hh, nb); const m = audioFrame(t), bw = (vertical ? hh : ww) / nb;
    for (let b = 0; b < nb; b++) { const f0 = 40 * Math.pow(9000 / 40, b / nb), f1 = 40 * Math.pow(9000 / 40, (b + 1) / nb); let s = 0; for (let k = Math.floor(f0 / FS * N); k <= Math.ceil(f1 / FS * N); k++) s = Math.max(s, m[k] || 0);
      const v = Math.max(0, Math.min(1, (20 * Math.log10(s + 1e-6) + 12) / 50)); bars[b] = Math.max(v, bars[b] - 0.05); peaks[b] = Math.max(bars[b], peaks[b] - 0.012);
      const L = vertical ? ww : hh, n = Math.round(bars[b] * (L - 2));
      for (let y = 0; y < n; y++) { const col = rgb(hsv(0.33 - 0.33 * (y / L), 1, 1)); if (vertical) rect(x0 + y, y0 + b * bw, 1, Math.max(1, bw - (bw > 2 ? 1 : 0)), col); else rect(x0 + b * bw, y0 + hh - 1 - y, Math.max(1, bw - (bw > 2 ? 1 : 0)), 1, col); }
      const pk = Math.round(peaks[b] * (L - 2)); if (vertical) rect(x0 + pk, y0 + b * bw, 1, Math.max(1, bw - 1), '#fff'); else rect(x0 + b * bw, y0 + hh - 2 - pk, Math.max(1, bw - (bw > 2 ? 1 : 0)), 1, '#fff'); } }

  /* ---------- icônes ---------- */
  function sun(x, y, r, t) { c.strokeStyle = '#ffc21a'; c.lineWidth = 1.2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + t * 0.6; c.beginPath(); c.moveTo(x + Math.cos(a) * (r + 2), y + Math.sin(a) * (r + 2)); c.lineTo(x + Math.cos(a) * (r + 4.5), y + Math.sin(a) * (r + 4.5)); c.stroke(); } circ(x, y, r, '#ffd23a'); }
  function cloud(x, y, s, col = '#cfd6df') { circ(x, y, 4 * s, col); circ(x + 5 * s, y - 2 * s, 5 * s, col); circ(x + 10 * s, y, 4 * s, col); rect(x, y, 10 * s, 4 * s, col); }
  function rain(x, y, t) { for (let i = 0; i < 4; i++) { const yy = (t * 14 + i * 5) % 9; rect(x + i * 3, y + yy, 1, 2, '#4aa3ff'); } }
  function badge(x, y, r, col, txt, fg = '#000') { circ(x, y, r, col); T(txt, x, y - r * 0.72, Math.round(r * 1.45), fg, 'center'); }

  /* ---------- données simulées ---------- */
  const tzNow = () => { if (NOW) return NOW(); const d = new Date(); return new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Paris' })); };
  const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const METRO = [{ l: '1', c: '#FFCD00', d: 'La Défense', p: 3.1, o: 1.2 }, { l: '4', c: '#C04191', d: 'Mairie de Montrouge', p: 3.6, o: 2.4, fg: '#fff' }, { l: '7', c: '#F59EB3', d: 'Villejuif', p: 4.8, o: 0.7 },
    { l: '11', c: '#8D5E2A', d: 'Rosny-Bois-Perrier', p: 5.5, o: 3.9, fg: '#fff' }, { l: '14', c: '#62259D', d: 'Aéroport d’Orly', p: 2.2, o: 0.4, fg: '#fff' }, { l: 'A', c: '#E3051C', d: 'Marne-la-Vallée', p: 6, o: 4.4, fg: '#fff' }];
  const F1 = [['NOR', '#FF8000'], ['VER', '#3671C6'], ['PIA', '#FF8000'], ['LEC', '#E8002D'], ['RUS', '#27F4D2'], ['HAM', '#E8002D'], ['ANT', '#27F4D2'], ['HAD', '#3671C6'], ['ALO', '#229971'], ['SAI', '#64C4FF'],
    ['ALB', '#64C4FF'], ['GAS', '#FF87BC'], ['HUL', '#52E252'], ['LAW', '#6692FF'], ['STR', '#229971'], ['BEA', '#B6BABD'], ['OCO', '#B6BABD'], ['LIN', '#6692FF'], ['BOR', '#52E252'], ['COL', '#FF87BC'], ['PER', '#C9B26B'], ['BOT', '#C9B26B']];
  const f1 = { order: F1.map((d, i) => ({ code: d[0], col: d[1], gap: i * 1.4 + Math.random() * 0.8, pit: false })), lap: 31, lastSwap: 0, flash: -1, fl: 3 };
  function f1Step(t) { f1.order.forEach((d, i) => { if (i) d.gap = Math.max(f1.order[i - 1].gap + 0.25, d.gap + (Math.random() - 0.5) * 0.06); }); f1.order[0].gap = 0;
    if (t - f1.lastSwap > 3.5) { f1.lastSwap = t; const i = 1 + Math.floor(Math.random() * 12), a = f1.order[i], b = f1.order[i + 1]; if (b && b.gap - a.gap < 1.2) { f1.order[i] = b; f1.order[i + 1] = a; const g = a.gap; a.gap = b.gap; b.gap = g; f1.flash = i; f1.ft = t; } }
    f1.lap = 31 + Math.floor(t / 15) % 27; }
  const MKT = { cand: [], tick: [['CAC 40', 7612, 0.6], ['NVDA', 186.4, 1.9], ['BTC', 98250, 2.8], ['AAPL', 241.1, 1.1], ['EUR/$', 1.0842, 0.15], ['OR', 2688, 0.7]], t: 0 };
  { let v = 7600; for (let i = 0; i < 40; i++) { const o = v, cl = v + (Math.random() - 0.48) * 18; MKT.cand.push({ o, c: cl, h: Math.max(o, cl) + Math.random() * 8, l: Math.min(o, cl) - Math.random() * 8 }); v = cl; } }
  function mktStep(t) { if (t - MKT.t > 1.2) { MKT.t = t; const last = MKT.cand[MKT.cand.length - 1], o = last.c, cl = o + (Math.random() - 0.48) * 18; MKT.cand.push({ o, c: cl, h: Math.max(o, cl) + Math.random() * 8, l: Math.min(o, cl) - Math.random() * 8 }); if (MKT.cand.length > 60) MKT.cand.shift();
      MKT.tick.forEach(k => { k[3] = (k[3] || 0) + (Math.random() - 0.5) * k[2] * 0.4; k[3] = Math.max(-k[2] * 2, Math.min(k[2] * 2, k[3])); }); } }
  const SONG = { t: 'Dissolving Girl', a: 'Rosaliedu38, Lili Castiglioni', dur: 210, cover: null };
    const QA = [{ q: 'C’est quoi les 4 équations de Maxwell ?', a: ['1. Gauss : ∇·E = ρ/ε₀', '2. Gauss (magn.) : ∇·B = 0', '3. Faraday : ∇×E = −∂B/∂t', '4. Ampère-Maxwell :', '   ∇×B = μ₀J + μ₀ε₀ ∂E/∂t', 'Elles décrivent toute', 'l’électromagnétisme.'] },
    { q: 'Pourquoi le ciel est bleu ?', a: ['La lumière du Soleil est', 'diffusée par l’air.', 'Le bleu (courte longueur', 'd’onde) est diffusé', '~5× plus que le rouge :', 'c’est la diffusion', 'Rayleigh.'] },
    { q: 'Combien consomme ma matrice ?', a: ['Environ 0,5 A éteinte et', 'jusqu’à ~8 A tout blanc.', 'En ce moment : voir', 'l’afficheur 7 segments', 'de la carte.'] }];
  const AI = { live: null, busy: false, key: '' };
  /* photos : 4 « photos » de démonstration dessinées, remplaçables par les vôtres */
  const photos = [];
  function demoPhoto(kind) { const cv = document.createElement('canvas'); cv.width = 160; cv.height = 160; const g = cv.getContext('2d');
    if (kind === 0) { const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#ff7e5f'); gr.addColorStop(0.55, '#feb47b'); gr.addColorStop(0.56, '#1f6f8b'); gr.addColorStop(1, '#0b3954'); g.fillStyle = gr; g.fillRect(0, 0, 160, 160); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(80, 88, 22, Math.PI, 0); g.fill(); g.fillStyle = '#111'; [[30, 1], [44, 0.8]].forEach(([x, s]) => { g.fillRect(x, 110 - 30 * s, 4 * s, 30 * s); g.beginPath(); g.arc(x + 2 * s, 106 - 34 * s, 6 * s, 0, 7); g.fill(); }); }
    if (kind === 1) { g.fillStyle = '#7fb3d5'; g.fillRect(0, 0, 160, 160); g.fillStyle = '#e8a25a'; g.beginPath(); g.ellipse(80, 95, 52, 46, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(36, 70); g.lineTo(44, 20); g.lineTo(72, 55); g.fill(); g.beginPath(); g.moveTo(124, 70); g.lineTo(116, 20); g.lineTo(88, 55); g.fill();
      g.fillStyle = '#2c7a3f'; g.beginPath(); g.ellipse(62, 88, 9, 11, 0, 0, 7); g.ellipse(98, 88, 9, 11, 0, 0, 7); g.fill(); g.fillStyle = '#000'; g.fillRect(60, 82, 4, 13); g.fillRect(96, 82, 4, 13); g.fillStyle = '#f28fb1'; g.beginPath(); g.moveTo(74, 106); g.lineTo(86, 106); g.lineTo(80, 113); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; [[-1], [1]].forEach(([s]) => { for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(80 + s * 14, 112 + i * 4); g.lineTo(80 + s * 48, 106 + i * 9); g.stroke(); } }); }
    if (kind === 2) { g.fillStyle = '#9bd17a'; g.fillRect(0, 0, 160, 160); g.fillStyle = '#c98b4b'; g.beginPath(); g.ellipse(80, 92, 48, 50, 0, 0, 7); g.fill(); g.fillStyle = '#7a4b25'; g.beginPath(); g.ellipse(36, 80, 14, 34, 0.25, 0, 7); g.ellipse(124, 80, 14, 34, -0.25, 0, 7); g.fill();
      g.fillStyle = '#f2e1c4'; g.beginPath(); g.ellipse(80, 116, 26, 20, 0, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(64, 82, 6, 0, 7); g.arc(96, 82, 6, 0, 7); g.fill(); g.beginPath(); g.ellipse(80, 104, 9, 6, 0, 0, 7); g.fill(); g.fillStyle = '#e85a6a'; g.beginPath(); g.ellipse(80, 126, 7, 9, 0, 0, Math.PI); g.fill(); }
    if (kind === 3) { const gr = g.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#3a6ea5'); gr.addColorStop(1, '#c3dff5'); g.fillStyle = gr; g.fillRect(0, 0, 160, 160); g.fillStyle = '#5b6b7a'; g.beginPath(); g.moveTo(0, 120); g.lineTo(50, 50); g.lineTo(90, 110); g.lineTo(125, 60); g.lineTo(160, 115); g.lineTo(160, 160); g.lineTo(0, 160); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(50, 50); g.lineTo(62, 67); g.lineTo(40, 64); g.fill(); g.beginPath(); g.moveTo(125, 60); g.lineTo(136, 76); g.lineTo(114, 75); g.fill(); g.fillStyle = '#2f6b3a'; g.fillRect(0, 130, 160, 30); g.fillStyle = '#ffd34d'; [[54, 120], [70, 118], [86, 122]].forEach(([x, y], i) => { g.fillStyle = ['#ffd34d', '#ff6b6b', '#6bc5ff'][i]; g.fillRect(x, y, 8, 14); g.beginPath(); g.arc(x + 4, y - 5, 5, 0, 7); g.fill(); }); }
    return { img: cv, name: ['Coucher de soleil', 'Le chat', 'Le chien', 'Rando en famille'][kind] }; }
  ['chien', 'tigre', 'rafale'].forEach(n => { const im = new Image(); im.onload = () => photos.push({ img: im, name: '' }); im.src = 'photos/' + n + '.jpg'; }); const demos = [0, 1, 2, 3].map(demoPhoto);
  /* guitare : préréglages simulés (sur la vraie carte : MIDI/BLE de l'ampli ou du pédalier), riff original de démonstration */
  const GTR = { knobs: ['GN', 'DR', 'BS', 'MD', 'TR', 'PR', 'RV', 'DL'], fx: ['OD', 'DS', 'CH', 'DL', 'RV', 'NG'],
    presets: [{ slot: 'A1', name: 'CLEAN SPARKLE', amp: 'Clean US', v: [2.5, 0, 5, 6, 7, 6, 4, 2], fx: ['CH', 'RV'] }, { slot: 'A2', name: "CRUNCH '59", amp: 'Brit Plexi', v: [6.5, 4.5, 6, 7, 6.5, 5, 2.5, 1], fx: ['OD', 'RV', 'NG'] },
      { slot: 'B1', name: 'LEAD SOLO', amp: 'Hi-Gain', v: [8.5, 7.5, 5.5, 4.5, 7, 6.5, 3, 4.5], fx: ['OD', 'DL', 'RV', 'NG'] }, { slot: 'B3', name: 'METAL RIFF', amp: 'High Gain US', v: [9.5, 8, 7, 3, 7.5, 7, 1, 0], fx: ['DS', 'NG'] }],
    tab: (() => { const out = [], r = [[0, 5, 0], [0.5, 5, 3], [1, 5, 5], [1.5, 4, 2], [2, 4, 5], [2.5, 3, 2], [3, 4, 5], [3.5, 5, 3]]; for (let b = 0; b < 60; b++) r.forEach(([p, st, f]) => out.push([b * 4 + p, st, f + (b % 4 === 3 ? 2 : 0)])); return out; })() };
  function guitarFrame(t, P) { const re = new Float32Array(N), im = new Float32Array(N), g = P.v[0] / 10, beat = 60 / 96 / 2, root = [82.4, 110, 98, 73.4][Math.floor(t / (beat * 8)) % 4];
    for (let i = 0; i < N; i++) { const s2 = t + i / FS, pb = s2 % beat, env = Math.exp(-pb * (3 + (1 - g) * 6)); let x = 0; [1, 1.5, 2].forEach((m, k2) => { for (let hh = 1; hh < 9; hh++) x += Math.sin(2 * Math.PI * root * m * hh * s2) / (hh * (1.2 - g * 0.6)) * (k2 ? 0.6 : 1); });
      x = Math.tanh(x * env * (1 + g * 8)) * 0.7; re[i] = x * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1))); } fft(re, im); const mag = new Float32Array(N / 2); for (let i = 0; i < N / 2; i++) mag[i] = Math.hypot(re[i], im[i]); return mag; }

  function cover(im, x, y, ww, hh, z, px, py) { const iw = im.width, ih = im.height, s = Math.max(ww / iw, hh / ih) * z, dw = iw * s, dh = ih * s; c.drawImage(im, x + (ww - dw) * px, y + (hh - dh) * py, dw, dh); }
  function albumArt(ix, x, y, s, t) { if (SONG.cover) { cover(SONG.cover, x, y, s, s, 1, 0.5, 0.5); return; } const k = 0.83; const gr = c.createLinearGradient(x, y, x + s, y + s); gr.addColorStop(0, rgb(hsv(k, 0.8, 0.9))); gr.addColorStop(1, rgb(hsv(k + 0.3, 0.9, 0.35))); c.fillStyle = gr; c.fillRect(x, y, s, s);
    c.globalAlpha = 0.85; circ(x + s * 0.62, y + s * 0.4, s * 0.22, rgb(hsv(k + 0.55, 0.6, 1))); c.globalAlpha = 0.6; rect(x, y + s * (0.72 + 0.04 * Math.sin(t)), s, s * 0.1, rgb(hsv(k + 0.15, 0.5, 1))); c.globalAlpha = 1; }

  /* ---------- applications ---------- */
  const APPS = {
    clock: { n: 'Heure + météo Paris', f(t) { cls(); const d = tzNow(), hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0'), sec = d.getSeconds(), col = '#e8f1ff', blink = (t % 1) < 0.5;
      if (ori === 'l') { T(hh + (blink ? ':' : ' ') + mm, 3, 4, 20, col); rect(4, 31, Math.round(60 * sec / 59), 1, '#2f9bff'); T(JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()], 4, 35, 9, '#9fb3c8', 'left', '600');
        sun(98, 14, 5, t); cloud(96, 18, 1.1); T('8°C', 112, 27, 10, '#fff', 'center'); T('Nuageux', 112, 39, 7, '#9fb3c8', 'center', '600');
        const fc = [['lun.', 'r', 9, 4], ['mar.', 's', 11, 3], ['mer.', 'c', 7, 2]]; fc.forEach(([j, k, mx, mn], i) => { const x = 4 + i * 30; T(j, x, 48, 7, '#7f93a8', 'left', '600'); if (k === 's') sun(x + 21, 52, 2.5, t); else { cloud(x + 15, 53, 0.55); if (k === 'r') rain(x + 16, 55, t); } T(mx + '°', x + 2, 56, 7, '#ffb86b', 'left'); T(mn + '°', x + 13, 56, 7, '#7fc4ff', 'left'); });
        T('↑ 3,4 A', 126, 56, 7, '#555', 'right', '600'); }
      else { T(hh, 32, 4, 30, col, 'center'); T(mm, 32, 34, 30, col, 'center'); rect(8, 66, Math.round(48 * sec / 59), 1, '#2f9bff'); T(JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()], 32, 70, 8, '#9fb3c8', 'center', '600');
        sun(24, 92, 5, t); cloud(22, 96, 1.1); T('8°C', 50, 88, 11, '#fff', 'center'); T('Nuageux', 32, 106, 8, '#9fb3c8', 'center', '600'); T('9° / 4°', 32, 117, 8, '#ffb86b', 'center'); } } },
    metro: { n: 'Métro Paris — Châtelet', f(t) { cls(); const now = t / 60;
      const rows = METRO.map(m => { const nx = (m.p - ((now + m.o) % m.p)), nx2 = nx + m.p; return { ...m, a: nx, b: nx2 }; });
      if (ori === 'l') { rect(0, 0, 128, 9, '#0b2d6b'); T('Châtelet', 3, 1, 8, '#fff'); const d = tzNow(); T(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), 125, 1, 8, '#ffd23a', 'right');
        rows.slice(0, 5).forEach((m, i) => { const y = 11 + i * 10.6; badge(6, y + 4, 4.3, m.c, m.l, m.fg || '#000'); marquee(m.d, 13, y + 0.5, 64, 7, '#dfe7f1', t, 12); const a = Math.floor(m.a), arr = m.a < 1;
          T(arr ? (t % 1 < 0.6 ? 'quai' : '') : a + ' min', 113, y + 0.5, 8, '#ffd23a', 'right'); T(Math.floor(m.b) + '', 126, y + 0.5, 8, '#8fa3b8', 'right'); }); }
      else { rect(0, 0, 64, 12, '#0b2d6b'); T('Châtelet', 32, 2, 8, '#fff', 'center'); rows.forEach((m, i) => { const y = 15 + i * 19; badge(7, y + 5, 5, m.c, m.l, m.fg || '#000'); marquee(m.d, 15, y, 48, 7, '#dfe7f1', t, 10); const arr = m.a < 1;
          T(arr ? (t % 1 < 0.6 ? 'à quai' : '') : Math.floor(m.a) + ' min', 15, y + 9, 8, '#ffd23a'); T('puis ' + Math.floor(m.b), 62, y + 10, 6, '#8fa3b8', 'right', '600'); }); } } },
    f1: { n: 'Formule 1 — classement en direct (simulé)', f(t) { cls(); f1Step(t); const rows = ori === 'p' ? 16 : 10;
      if (ori === 'p') { rect(0, 0, 64, 11, '#e10600'); T('F1  TOUR ' + f1.lap + '/58', 32, 2, 7, '#fff', 'center'); }
      else { rect(0, 0, 128, 9, '#e10600'); T('F1 · GP SIMULÉ', 3, 1, 7, '#fff'); T('TOUR ' + f1.lap + '/58', 125, 1, 7, '#fff', 'right'); }
      for (let i = 0; i < rows; i++) { const d = f1.order[i], col = ori === 'p' ? 0 : Math.floor(i / 5), r = ori === 'p' ? i : i % 5, x = col * 64, y = (ori === 'p' ? 13 : 11) + r * (ori === 'p' ? 7 : 10.5);
        const hl = f1.flash === i && t - f1.ft < 2; if (hl) rect(x, y - 1, 64, ori === 'p' ? 7 : 9, '#1f5a1f');
        T(String(i + 1).padStart(2, ' '), x + 9, y, 7, i < 3 ? '#ffd23a' : '#cfd6df', 'right'); rect(x + 11, y, 2, 6, d.col); T(d.code, x + 15, y, 7, '#fff');
        T(i ? '+' + d.gap.toFixed(1) : '', x + 62, y, 6, i === f1.fl ? '#b56cff' : '#9fb3c8', 'right', '600'); } } },
    market: { n: 'Marché financier', f(t) { cls(); mktStep(t); const cd = MKT.cand, lo = Math.min(...cd.map(k => k.l)), hi = Math.max(...cd.map(k => k.h)), last = cd[cd.length - 1], ch = (last.c / cd[0].o - 1) * 100;
      const chart = (x, y, ww, hh) => { const n = Math.floor(ww / 3), sub = cd.slice(-n), Y = v => y + hh - 1 - (v - lo) / (hi - lo) * (hh - 2);
        sub.forEach((k, i) => { const col = k.c >= k.o ? '#22d36b' : '#ff4d4d', xx = x + i * 3; rect(xx + 1, Y(k.h), 1, Math.max(1, Y(k.l) - Y(k.h)), col); rect(xx, Math.min(Y(k.o), Y(k.c)), 2, Math.max(1, Math.abs(Y(k.o) - Y(k.c))), col); }); };
      if (ori === 'l') { T('CAC 40', 2, 1, 8, '#fff'); T(last.c.toFixed(0), 50, 1, 8, '#fff'); T((ch >= 0 ? '▲' : '▼') + Math.abs(ch).toFixed(2) + '%', 78, 1, 7, ch >= 0 ? '#22d36b' : '#ff4d4d'); chart(2, 11, 70, 42);
        MKT.tick.slice(1, 6).forEach((k, i) => { const y = 11 + i * 8.6, up = (k[3] || 0) >= 0; T(k[0].replace('/$', ''), 75, y, 6, '#9fb3c8', 'left', '600'); T(((up ? '+' : '') + (k[3] || 0).toFixed(1)), 127, y, 6, up ? '#22d36b' : '#ff4d4d', 'right'); });
        rect(0, 55, 128, 9, '#101418'); marquee(MKT.tick.map(k => k[0] + ' ' + (k[1] * (1 + (k[3] || 0) / 100)).toFixed(k[1] < 10 ? 4 : 1) + ' ' + ((k[3] || 0) >= 0 ? '▲' : '▼')).join('   '), 0, 56, 128, 7, '#ffd23a', t, 16); }
      else { T('CAC 40', 32, 2, 9, '#fff', 'center'); T(last.c.toFixed(0), 32, 13, 11, '#fff', 'center'); T((ch >= 0 ? '▲ ' : '▼ ') + Math.abs(ch).toFixed(2) + '%', 32, 26, 8, ch >= 0 ? '#22d36b' : '#ff4d4d', 'center'); chart(2, 37, 60, 40);
        MKT.tick.slice(1).forEach((k, i) => { const y = 82 + i * 9, up = (k[3] || 0) >= 0; T(k[0], 2, y, 7, '#9fb3c8', 'left', '600'); T(((up ? '+' : '') + (k[3] || 0).toFixed(1)) + '%', 62, y, 7, up ? '#22d36b' : '#ff4d4d', 'right'); }); } } },
    music: { n: 'Musique en cours (type Spotify) + spectre', f(t) { cls(); const dur = SONG.dur, pos = t % dur, mmss = v => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0');
      const mirror = (x0, y0, ww, hh, nb) => { const m = LEV ? [] : audioFrame(t + 3), bw = ww / nb, mid = y0 + hh / 2;   /* spectre symétrique, centré */
        for (let b = 0; b < nb; b++) { const f0 = 50 * Math.pow(8000 / 50, b / nb), f1 = 50 * Math.pow(8000 / 50, (b + 1) / nb); let sv = 0; for (let kk = Math.floor(f0 / FS * N); kk <= Math.ceil(f1 / FS * N); kk++) sv = Math.max(sv, m[kk] || 0);
          const v = LEV ? LEV(t, nb)[b] : Math.max(0, Math.min(1, (20 * Math.log10(sv + 1e-6) + 6) / 46)); bars[b] = LEV ? v : Math.max(v, bars[b] - 0.06); const L = Math.max(1, Math.round(bars[b] * (hh / 2 - 1)));
          for (let y = 0; y < L; y++) { const col = rgb(hsv(0.36 - 0.28 * (y / (hh / 2)), 0.85, 1)); rect(Math.round(x0 + b * bw), mid - 1 - y, Math.max(1, Math.round(bw) - 1), 1, col); rect(Math.round(x0 + b * bw), mid + y, Math.max(1, Math.round(bw) - 1), 1, col); } } };
      const logo = (x, y) => { circ(x, y, 6, '#1ed760'); c.strokeStyle = '#000'; c.lineWidth = 1.1; [[4.3, 0], [3.1, 2.2], [1.9, 4.2]].forEach(([r2, dy]) => { c.beginPath(); c.arc(x, y + 4 + dy * 0.35 - dy, r2 + 1.2, 1.18 * Math.PI, 1.82 * Math.PI); c.stroke(); }); };
      if (ori === 'l') { mirror(1, 2, 63, 60, 21); albumArt(0, 66, 2, 32, t); logo(116, 10);
        marquee(SONG.t, 66, 36, 61, 8, '#ffffff', t, 14); marquee(SONG.a, 66, 46, 61, 6, '#a7b3bf', t, 11, 'normal');
        const px = Math.round(61 * pos / dur); rect(66, 56, 61, 1, '#3a3f45'); rect(66, 56, px, 1, '#1ed760'); rect(65 + px, 55, 2, 3, '#fff'); T(mmss(pos), 66, 58, 5, '#a7b3bf', 'left', 'normal'); T('-' + mmss(dur - pos), 127, 58, 5, '#a7b3bf', 'right', 'normal'); }
      else { albumArt(0, 6, 3, 52, t); marquee(SONG.t, 2, 59, 60, 8, '#fff', t, 14); marquee(SONG.a, 2, 69, 60, 6, '#a7b3bf', t, 11, 'normal'); rect(2, 79, 60, 1, '#3a3f45'); rect(2, 79, Math.round(60 * pos / dur), 1, '#1ed760');
        T(mmss(pos), 2, 81, 5, '#a7b3bf', 'left', 'normal'); T('-' + mmss(dur - pos), 62, 81, 5, '#a7b3bf', 'right', 'normal'); mirror(1, 90, 62, 37, 21); } } },
    ai: { n: 'ChatGPT (assistant)', f(t) { cls(); const cyc = 22, i = Math.floor(t / cyc), item = AI.live || QA[i % QA.length], tt = AI.live ? t - AI.live.t0 : t % cyc, think = AI.busy || tt < 1.6;
      const orb = (cx, cy, R) => { for (let kk = 0; kk < 3; kk++) { c.globalAlpha = 0.55; c.beginPath(); for (let q = 0; q <= 48; q++) { const a = q / 48 * 2 * Math.PI, rr = R * (0.8 + 0.12 * Math.sin(a * 3 + t * (1.6 + kk * 0.5) + kk) + (think ? 0.1 * Math.sin(a * 5 - t * 8) : 0.03)); const x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a); q ? c.lineTo(x, y) : c.moveTo(x, y); }
        const g = c.createRadialGradient(cx - R * 0.3, cy - R * 0.3, 1, cx, cy, R); g.addColorStop(0, '#fff'); g.addColorStop(0.4, rgb(hsv(0.48 + kk * 0.06 + t * 0.02, 0.6, 1))); g.addColorStop(1, rgb(hsv(0.62 + kk * 0.05, 0.9, 0.55))); c.fillStyle = g; c.fill(); } c.globalAlpha = 1; };
      const lines = item.a, nch = Math.max(0, Math.floor((tt - 1.6) * 22)), total = lines.join('').length; let left = nch; const typed = lines.map(l => { const sv = l.slice(0, Math.max(0, left)); left -= l.length; return sv; });
      const L = ori === 'l' ? 4 : 9, last = typed.reduce((a2, l, k2) => l ? k2 : a2, 0), top = Math.max(0, last - L + 1), cur = (k2) => (k2 === last && t % 1 < 0.5 && nch < total) ? '_' : '';
      if (ori === 'l') { orb(9, 8, 7); T('ChatGPT', 20, 1, 7, '#e8f1ff'); if (think) T('réfléchit…', 126, 2, 5, '#9fb3c8', 'right', 'normal'); marquee('> ' + item.q, 20, 10, 106, 6, '#74d4ff', t, 16, 'normal'); rect(0, 19, 128, 1, '#20303d');
        typed.slice(top, top + L).forEach((l, k2) => T(l + cur(k2 + top), 2, 22 + k2 * 10.5, 7, '#f2f6fb', 'left', 'normal')); }
      else { orb(32, 15, 12); T('ChatGPT', 32, 30, 7, '#e8f1ff', 'center'); rect(2, 41, 60, 1, '#20303d'); const qw = []; let ln = '>'; item.q.split(' ').forEach(wd => { const tt2 = ln + ' ' + wd; if (TW(tt2, 6, 'normal') > 58) { qw.push(ln); ln = wd; } else ln = tt2; }); qw.push(ln);
        qw.slice(0, 3).forEach((l, k2) => T(l, 2, 43 + k2 * 8, 6, '#74d4ff', 'left', 'normal')); typed.slice(top, top + L).forEach((l, k2) => T(l + cur(k2 + top), 1, 70 + k2 * 6.4, 5, '#f2f6fb', 'left', 'normal')); } } },
    photos: { n: 'Galerie photos', f(t) { cls(); const list = photos.length ? photos : demos, per = 6, i = Math.floor(t / per) % list.length, j = (i + 1) % list.length, kk = (t % per) / per, fade = Math.max(0, (kk - 0.85) / 0.15);
      const draw = (ph, q) => cover(ph.img, 0, 0, w, h, 1.06 + 0.08 * q, 0.5 + 0.25 * Math.sin(q * 2 + list.indexOf(ph)), 0.5); draw(list[i], kk); if (fade > 0) { c.globalAlpha = fade; draw(list[j], 0); c.globalAlpha = 1; } } },
    guitar: { n: 'Guitare — préréglages ampli en direct', f(t) { cls(); const P = GTR.presets[Math.floor(t / 9) % GTR.presets.length], kn = GTR.knobs.map((nm, i) => [nm, Math.max(0, Math.min(10, P.v[i] + (i === 1 ? 0.6 * Math.sin(t * 0.7) : 0)))]);
      const knob = (x, y, r, nm, v, col) => { c.lineWidth = 2; c.strokeStyle = '#2a2f36'; c.beginPath(); c.arc(x, y, r, 0.75 * Math.PI, 2.25 * Math.PI); c.stroke(); c.strokeStyle = col; c.beginPath(); c.arc(x, y, r, 0.75 * Math.PI, (0.75 + 1.5 * v / 10) * Math.PI); c.stroke();
        T(v.toFixed(0), x, y - 3, 6, '#fff', 'center', 'bold'); T(nm, x, y + r - 1, 5, '#9fb3c8', 'center', 'normal'); };
      const ped = (xx, yy, f) => { const onp = P.fx.includes(f); rect(xx, yy, 19, 7, onp ? '#183018' : '#16181b'); rect(xx + 2, yy + 2, 3, 3, onp ? '#3cff6a' : '#3a1515'); T(f, xx + 7, yy, 5, onp ? '#e8ffe8' : '#5a5f66', 'left', 'normal'); };
      const mini = (x0, y0, ww, hh, nb) => { const m = guitarFrame(t, P), bw = ww / nb; for (let b = 0; b < nb; b++) { const f0 = 70 * Math.pow(6000 / 70, b / nb), f1 = 70 * Math.pow(6000 / 70, (b + 1) / nb); let sv = 0; for (let k2 = Math.floor(f0 / FS * N); k2 <= Math.ceil(f1 / FS * N); k2++) sv = Math.max(sv, m[k2] || 0);
          const v = LEV ? LEV(t, nb)[b] : Math.max(0, Math.min(1, (20 * Math.log10(sv + 1e-6) + 4) / 44)); bars[64 + b] = Math.max(v, bars[64 + b] - 0.07); const L2 = Math.round(bars[64 + b] * hh); for (let y = 0; y < L2; y++) rect(Math.round(x0 + b * bw), y0 + hh - 1 - y, Math.max(1, Math.round(bw) - 1), 1, rgb(hsv(0.09 - 0.09 * y / hh, 1, 1))); } };
      const cents = Math.round(8 * Math.sin(t * 0.9)), okT = Math.abs(cents) < 3;
      if (ori === 'l') { rect(0, 0, 128, 9, '#2a1206'); T(P.slot + ' ' + P.name, 2, 1, 7, '#ffb347');
        kn.forEach(([nm, v], i) => knob(9 + (i % 4) * 16, 19 + Math.floor(i / 4) * 20, 6, nm, v, i < 2 ? '#ff7a1a' : i < 5 ? '#ffd23a' : '#4ad1ff'));
        mini(68, 11, 59, 26, 20); GTR.fx.forEach((f, i) => ped(68 + (i % 3) * 20, 39 + Math.floor(i / 3) * 8, f));
        T('E', 2, 57, 6, okT ? '#3cff6a' : '#ffd23a'); rect(10, 60, 54, 1, '#333'); rect(37, 58, 1, 5, '#777'); rect(37 + cents * 2, 57, 1, 6, okT ? '#3cff6a' : '#ffd23a'); T((cents > 0 ? '+' : '') + cents, 127, 56, 5, '#9fb3c8', 'right', 'normal'); }
      else { rect(0, 0, 64, 18, '#2a1206'); T(P.slot, 32, 1, 7, '#ffb347', 'center'); T(P.name, 32, 9, 6, '#ffd9a8', 'center', 'normal'); kn.forEach(([nm, v], i) => knob(11 + (i % 3) * 21, 28 + Math.floor(i / 3) * 21, 7, nm, v, i < 2 ? '#ff7a1a' : i < 5 ? '#ffd23a' : '#4ad1ff'));
        GTR.fx.forEach((f, i) => ped(2 + (i % 3) * 20, 88 + Math.floor(i / 3) * 8, f)); mini(2, 106, 60, 21, 20); } } },
    tab: { n: 'Guitare — tablature défilante', f(t) { cls(); const S6 = ['e', 'B', 'G', 'D', 'A', 'E'], cur = t * 2.2;   /* riff original de démonstration */
      if (ori === 'l') { T('TAB  RIFF DÉMO  96 BPM', 2, 0, 6, '#ffb347', 'left', 'normal'); const y0 = 13, dy = 9, px = 26, sp = 22; S6.forEach((st, i) => { rect(8, y0 + i * dy, 120, 1, '#3b4048'); T(st, 1, y0 + i * dy - 3, 6, '#9fb3c8', 'left', 'normal'); }); rect(px, y0 - 4, 1, dy * 5 + 8, '#ff4d4d');
        GTR.tab.forEach(([pos, str, fr]) => { const x = px + (pos - cur) * sp; if (x < 9 || x > 124) return; const near = Math.abs(pos - cur) < 0.25, y = y0 + str * dy - 3, s2 = String(fr); rect(Math.round(x) - 2, y, TW(s2, 6) + 2, 7, '#000'); T(s2, x - 1, y, 6, near ? '#ffd23a' : '#e8f1ff', 'left', near ? 'bold' : 'normal'); }); }
      else { T('TAB  96 BPM', 32, 0, 6, '#ffb347', 'center', 'normal'); const x0 = 7, dx = 10, py = 108; S6.forEach((st, i) => { rect(x0 + i * dx, 10, 1, 108, '#3b4048'); T(st, x0 + i * dx, 120, 6, '#9fb3c8', 'center', 'normal'); }); rect(2, py, 60, 1, '#ff4d4d');
        GTR.tab.forEach(([pos, str, fr]) => { const y = py - (pos - cur) * 14; if (y < 10 || y > 116) return; const near = Math.abs(pos - cur) < 0.25, x = x0 + (5 - str) * dx; rect(x - 4, Math.round(y) - 4, 9, 8, '#000'); T(String(fr), x, y - 3, 6, near ? '#ffd23a' : '#e8f1ff', 'center', near ? 'bold' : 'normal'); }); } } }
  };
  /* ---------- effets (pixel par pixel, s'adaptent aussi à l'orientation) ---------- */
  const shape = []; for (let i = 0; i < 256; i++) { const a = i / 256 * 2 * Math.PI; shape.push([16 * Math.pow(Math.sin(a), 3), -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); }
  const coef = []; { const n = shape.length; for (let kk = -n / 2; kk < n / 2; kk++) { let r = 0, ii = 0; for (let j = 0; j < n; j++) { const a = -2 * Math.PI * kk * j / n; r += shape[j][0] * Math.cos(a) - shape[j][1] * Math.sin(a); ii += shape[j][0] * Math.sin(a) + shape[j][1] * Math.cos(a); } coef.push({ k: kk, r: r / n, i: ii / n, A: Math.hypot(r, ii) / n }); } coef.sort((a, b) => b.A - a.A); }
  let trail = [];
  const fire = new Uint8Array(128 * 130), firePal = []; for (let i = 0; i < 37; i++) { const tt = i / 36; firePal.push([Math.min(255, 255 * tt * 2.2), Math.max(0, Math.min(255, 255 * (tt * 2 - 0.45))), Math.max(0, 255 * (tt * 3 - 2.2))]); }
  const drops = Array.from({ length: 128 }, () => ({ y: Math.random() * 128, v: 0.3 + Math.random() * 0.7 }));
  const FX = {
    fft: { n: 'Spectre audio plein écran (FFT)', f(t) { cls(); spectrum(t, 0, 0, w, h, ori === 'l' ? 64 : 32, false); } },
    rainbow: { n: 'Dégradé arc-en-ciel', f(t) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, hsv(x / w * 0.9 - t * 0.12 + y / h * 0.15, 1, 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(y / h * Math.PI)))); flush(); } },
    plasma: { n: 'Plasma', f(t) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = Math.sin(x / 9 + t) + Math.sin((y / 6 + t) / 2) + Math.sin((x + y + 18 * t) / 14) + Math.sin(Math.hypot(x - w / 2 + 30 * Math.sin(t / 3), y - h / 2 + 20 * Math.cos(t / 2)) / 7); put(x, y, hsv(v / 8 + t * 0.05, 0.9, 0.85)); } flush(); } },
    epi: { n: 'Épicycles de Fourier', f(t) { cls(); const Tt = (t * 0.12) % 1, K = 40, s = Math.min(w / 128, h / 64) * 1.55 * (ori === 'p' ? 1.3 : 1); let x = w / 2, y = h / 2 + 1; c.lineWidth = 0.7;
        for (let j = 0; j < K; j++) { const cf = coef[j], a = 2 * Math.PI * cf.k * Tt + Math.atan2(cf.i, cf.r), R = cf.A * s; if (j > 0 && R > 0.6) { c.strokeStyle = `hsla(${200 + j * 4},80%,55%,0.55)`; c.beginPath(); c.arc(x, y, R, 0, 2 * Math.PI); c.stroke(); }
          const nx = x + R * Math.cos(a), ny = y + R * Math.sin(a); if (j > 0) { c.strokeStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); } x = nx; y = ny; }
        trail.push([x, y]); if (trail.length > 230) trail.shift(); c.lineWidth = 1.3; for (let i = 1; i < trail.length; i++) { c.strokeStyle = `hsl(${340 + i / 8},100%,${30 + 30 * i / trail.length}%)`; c.beginPath(); c.moveTo(...trail[i - 1]); c.lineTo(...trail[i]); c.stroke(); } } },
    fire: { n: 'Feu', f() { for (let x = 0; x < w; x++) fire[(h + 1) * w + x] = 36; for (let y = 1; y < h + 2; y++) for (let x = 0; x < w; x++) { const s = y * w + x, r = Math.round(Math.random() * 3) & 3, d = s - r + 1 - w; if (d >= 0) fire[d] = Math.max(0, fire[s] - (r & 1)); }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(x, y, firePal[fire[(y + 2) * w + x]]); flush(); } },
    rain: { n: 'Pluie numérique', f(t) { cls(); for (let x = 0; x < w; x += 2) for (let q = 0; q < 2; q++) { const i = x * 2 + q, v = 22 + 40 * Math.abs(Math.sin(i * 12.9898)), L2 = 9 + 12 * Math.abs(Math.sin(i * 4.1)), y = (t * v + Math.abs(Math.sin(i * 78.233)) * 400) % (h + L2 + 14); for (let k = 0; k < L2; k++) { const yy = Math.floor(y) - k; if (yy >= 0 && yy < h) rect(x, yy, 1, 1, k ? rgb([10 * (1 - k / L2), 230 * Math.pow(1 - k / L2, 1.4), 90 * (1 - k / L2)]) : '#e4ffee'); } } } },
    white: { n: 'Blanc 100 % (courant maxi)', f() { cls('#fff'); } }
  };
  /* ---------- effets ajoutés pour le film ---------- */
  const lv = (t, n) => LEV ? LEV(t, n) : Array.from({ length: n }, (_, i) => 0.35 + 0.3 * Math.sin(t * 3 + i * 0.7) + 0.2 * Math.sin(t * 7.1 + i * 1.9));
  const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const line = (x0, y0, x1, y1, col, lw = 1) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  const LG = { cv: null }; function logoPts() { if (LG.p) return LG.p; const k = document.createElement('canvas'); k.width = 128; k.height = 64; const g = k.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '900 25px Montserrat, "Arial Black", Inter, sans-serif'; const fit = (s2, y) => { const m = g.measureText(s2).width, q = Math.min(1.25, 118 / m); g.save(); g.translate(64, y); g.scale(q, 1); g.fillText(s2, 0, 0); g.restore(); }; fit('MATRIX', 20); fit('UNITY', 46);
    const d = g.getImageData(0, 0, 128, 64).data, P = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) { const a = d[(y * 128 + x) * 4 + 3]; if (a > 90) P.push([x, y, Math.min(1, a / 230)]); } return LG.p = P; }
  const LIFE = { g: null, t: 0 };
  Object.assign(FX, {
    radial: { n: 'Spectre radial', f(t) { cls(); const v = lv(t, 48), cx = w / 2, cy = h / 2, r0 = 9 + 5 * (v[1] + v[2]) / 2; for (let i = 0; i < 96; i++) { const q = v[i < 48 ? i : 95 - i], a = i / 96 * 2 * Math.PI + Math.PI / 2 + t * 0.25, r1 = r0 + 2 + q * 24; line(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), rgb(hsv(0.52 + 0.45 * q, 0.85, 1)), 1.1); } circ(cx, cy, r0 - 3, 'rgba(255,255,255,0.92)'); } },
    wave: { n: 'Oscilloscope', f(t) { cls(); const v = lv(t, 16); [['#ff2d78', 0.9], ['#22e0ff', 0], ['#ffffff', 0.4]].forEach(([col, ph], j) => { c.strokeStyle = col; c.lineWidth = j === 2 ? 1.2 : 1; c.globalAlpha = j === 2 ? 1 : 0.8; c.beginPath(); for (let x = 0; x < w; x++) { const e = Math.pow(Math.sin(Math.PI * x / w), 1.4); let y = 0; for (let k = 0; k < 8; k++) y += v[k * 2] * Math.sin(x * 0.07 * (k + 1) * (1 + j * 0.06) + t * (5 + k * 2.3) + ph * k) / (1 + k * 0.45); y = h / 2 + e * y * 13; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }); c.globalAlpha = 1; } },
    life: { n: 'Jeu de la vie', f(t) { const N2 = w * h; if (!LIFE.g || LIFE.g.length !== N2) { LIFE.g = new Uint8Array(N2); LIFE.a = new Float32Array(N2); for (let i = 0; i < N2; i++) LIFE.g[i] = rnd(i) < 0.27 ? 1 : 0; } if (t - LIFE.t > 0.09 || t < LIFE.t) { LIFE.t = t; const g = LIFE.g, n = new Uint8Array(N2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) if (dx || dy) s += g[((y + dy + h) % h) * w + (x + dx + w) % w]; n[y * w + x] = s === 3 || (s === 2 && g[y * w + x]) ? 1 : 0; } LIFE.g = n; }
      for (let i = 0; i < N2; i++) { LIFE.a[i] = LIFE.g[i] ? 1 : LIFE.a[i] * 0.86; const a = LIFE.a[i]; put(i % w, i / w | 0, LIFE.g[i] ? [190, 255, 220] : [0, 140 * a * a, 190 * a]); } flush(); } },
    warp: { n: 'Hyperespace', f(t) { cls(); const cx = w / 2, cy = h / 2; for (let i = 0; i < 190; i++) { const a = rnd(i) * 6.283, z = (rnd(i + 500) + t * (0.35 + 0.5 * rnd(i + 900))) % 1, r = Math.pow(z, 2.6) * 86 + 1.5, r2 = Math.pow(Math.max(0, z - 0.045), 2.6) * 86 + 1.5, b = Math.min(1, z * 1.6); line(cx + r2 * Math.cos(a), cy + r2 * Math.sin(a), cx + r * Math.cos(a), cy + r * Math.sin(a), rgb(hsv(0.58 + 0.14 * rnd(i + 77), 0.55 * (1 - z * 0.6), b)), 1.1); } } },
    tunnel: { n: 'Tunnel', f(t) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x - w / 2 + 0.5 + 9 * Math.sin(t * 0.9), dy = (y - h / 2 + 0.5 + 5 * Math.cos(t * 1.1)), r = Math.hypot(dx, dy) + 0.01, a = Math.atan2(dy, dx) / 6.283, u = 26 / r + t * 1.7, v = a * 10 + t * 0.35, k = ((Math.floor(u * 2) + Math.floor(v)) & 1), f = Math.min(1, r / 26); put(x, y, k ? hsv(0.93 + 0.1 * Math.sin(u), 0.85, f) : hsv(0.62, 0.9, 0.22 * f)); } flush(); } },
    cube: { n: 'Cube 3D', f(t) { cls(); const P = [], a = t * 1.1, b = t * 0.8; for (let i = 0; i < 8; i++) { let x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1; [x, z] = [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]; [y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)]; const q = 66 / (z + 4); P.push([w / 2 + x * q, h / 2 + y * q, z]); }
      for (let i = 0; i < 8; i++) for (const m of [1, 2, 4]) { const j = i ^ m; if (j > i) { const z = (P[i][2] + P[j][2]) / 2; line(P[i][0], P[i][1], P[j][0], P[j][1], rgb(hsv(0.5 + 0.12 * z, 0.7, 0.72 - 0.25 * z)), 1.5); } } P.forEach(q => circ(q[0], q[1], 1.6 - 0.5 * q[2], '#fff')); } },
    snake: { n: 'Snake', f(t) { cls('#04120a'); const n = 34, st = t * 22, pos = i => { const p = i * 0.055; return [Math.round((w / 2 - 6 + (w / 2 - 14) * Math.sin(p * 1.3)) / 4) * 4, Math.round((h / 2 - 2 + (h / 2 - 8) * Math.sin(p * 2.1 + 1)) / 4) * 4]; }; for (let i = n; i >= 0; i--) { const q = pos(st - i), k = 1 - i / n; rect(q[0], q[1], 4, 4, i ? rgb(hsv(0.36, 0.85, 0.35 + 0.6 * k)) : '#eaffef'); } const f = pos(st + 30 - (st % 40)); rect(f[0] + 1, f[1], 3, 4, '#ff3b4e'); } },
    weather: { n: 'Météo', f(t) { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#062a5e'); gr.addColorStop(1, '#0b5fa8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); sun(34, 24, 11, t); cloud(30 + 3 * Math.sin(t * 0.6), 40, 2.1, '#eef4fb'); T('8°', 88, 6, 30, '#fff', 'center'); T('PARIS', 88, 42, 9, '#bfe0ff', 'center'); for (let i = 0; i < 9; i++) { const y = (t * 34 + i * 9) % 22; rect(22 + i * 4, 48 + y * 0.7, 1, 3, '#7cc6ff'); } } },
    count: { n: 'Compteur', f(t) { cls(); const k = t % 1, s = String(9 - Math.floor(t) % 10); c.strokeStyle = '#ff4b1f'; c.lineWidth = 3; c.beginPath(); c.arc(w / 2, h / 2, 27, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke(); T(s, w / 2 + 1, h / 2 - 15, 30, '#fff', 'center'); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; circ(w / 2 + 31 * Math.cos(a) * 1.5, h / 2 + 29 * Math.sin(a), 0.7, '#6b2a18'); } } },
    ripple: { n: 'Ondes', f(t) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r1 = Math.hypot(x - 36, y - 22), r2 = Math.hypot(x - 94, y - 44), v = Math.sin(r1 * 0.42 - t * 7) + Math.sin(r2 * 0.36 - t * 5.4), k = Math.max(0, v / 2); put(x, y, [40 * k * k * 6 > 255 ? 255 : 240 * k * k * k, 170 * k * k, 60 + 195 * k]); } flush(); } },
    heart: { n: 'Cœur', f(t) { cls(); const b = LEV ? LEV(t, 16)[1] : 0.5 + 0.5 * Math.sin(t * 6), s = 1.15 + 0.45 * b; c.fillStyle = rgb(hsv(0.97, 0.9, 0.75 + 0.25 * b)); c.beginPath(); shape.forEach((q, i) => { const x = w / 2 + q[0] * s, y = h / 2 - 1 + q[1] * s; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.fill(); const v = lv(t, 24); for (let i = 0; i < 24; i++) { rect(i * 1.6, h / 2 - v[i] * 12, 1, v[i] * 24 + 1, '#ff5f8a'); rect(w - 1 - i * 1.6, h / 2 - v[i] * 12, 1, v[i] * 24 + 1, '#ff5f8a'); } } },
    boot: { n: 'Allumage', f(t) { cls(); const k = Math.min(1, Math.max(0, t)), a = Math.min(1, k / 0.45), L2 = 1 + 63 * a * a, b = Math.max(0, (k - 0.5) / 0.5), H2 = 1 + Math.round(9 * b * b * b); const g = c.createLinearGradient(64 - L2, 0, 64 + L2, 0); g.addColorStop(0, 'rgba(90,150,255,0)'); g.addColorStop(0.25, '#9cc4ff'); g.addColorStop(0.5, '#ffffff'); g.addColorStop(0.75, '#9cc4ff'); g.addColorStop(1, 'rgba(90,150,255,0)'); c.fillStyle = g; c.fillRect(64 - L2, 32 - H2 / 2, 2 * L2, H2); } },
    logo: { n: 'MATRIX UNITY', f(t) { cls(); const P = logoPts(); /* t : 0 = particules dispersées → 1 = logo formé ; au-delà : balayage lumineux */ const k = Math.min(1, Math.max(0, t)), e = 1 - Math.pow(1 - k, 3), sw = (t - 1) * 60; 
      if (k < 1) { const e2 = 1 - Math.pow(1 - k, 2.4), R1 = 8 + 120 * k, g3 = c.createRadialGradient(64, 32, Math.max(0, R1 - 26), 64, 32, R1); g3.addColorStop(0, 'rgba(120,170,255,0)'); g3.addColorStop(0.8, `rgba(210,230,255,${0.95 * (1 - k)})`); g3.addColorStop(1, 'rgba(120,170,255,0)'); c.fillStyle = g3; c.fillRect(0, 0, w, h);
        for (let i = 0; i < P.length; i++) { const p = P[i], a = rnd(i) * 6.283, r = (18 + 80 * rnd(i + 40)) * (1 - e2), x = p[0] + r * Math.cos(a + 1.6 * (1 - e2)), y = p[1] + r * Math.sin(a + 1.6 * (1 - e2)) * 0.6; c.fillStyle = rgb(hsv(0.6, 0.35 * (1 - e2), (0.85 + 0.15 * e2) * Math.pow(p[2], 0.6))); c.fillRect(Math.round(x), Math.round(y), 1, 1); } }
      else for (let i = 0; i < P.length; i++) { const p = P[i], d = Math.abs(p[0] + p[1] * 0.5 - sw), g2 = Math.max(0, 1 - d / 12), b = 0.93 + 0.07 * g2, a2 = Math.pow(p[2], 0.6); c.fillStyle = rgb([255 * b * a2, 255 * b * a2, 255 * b * a2]); c.fillRect(p[0], p[1], 1, 1); } } }
  });
  const ALL = Object.assign({}, APPS, FX);
  /* nouveaux écrans (ui.js) : prioritaires ; un écran dessiné dans l'autre sens est centré à l'échelle */
  if (window.UI) { ['tunnel', 'heart', 'epi', 'clock', 'white'].forEach(k => delete ALL[k]); UI.keys.forEach(k => { const a = UI.apps[k], tm = document.createElement('canvas'); tm.width = a.o === 'p' ? 64 : 128; tm.height = a.o === 'p' ? 128 : 64; const tg = tm.getContext('2d'); ALL[k] = { n: a.n, f(t) { UI.paint(k, t, tg); cls(); if (tm.width === w) c.drawImage(tm, 0, 0); else { const q = Math.min(w / tm.width, h / tm.height); c.drawImage(tm, (w - tm.width * q) / 2, (h - tm.height * q) / 2, tm.width * q, tm.height * q); } } }; }); }
  const AUTO = window.UI ? { l: ['weather', 'music', 'amp', 'metro', 'cac', 'foot', 'earth', 'aqua', 'f1', 'world', 'radar', 'ai', 'pc'], p: ['fftv', 'ampv', 'cal', 'f1v'] } : { l: ['clock', 'music', 'metro', 'market', 'ai', 'guitar', 'photos'], p: ['f1', 'clock', 'metro', 'photos', 'ai', 'tab', 'market'] }, DWELL = 12;

  /* ---------- courant : pilotes HUB75 à courant constant → courant ∝ rapport cyclique (valeur corrigée gamma) ---------- */
  const CUR = { idle: 0.45, full: 8.0, gamma: 2.2 };
  const LUT = new Float32Array(256); for (let i = 0; i < 256; i++) LUT[i] = Math.pow(i / 255, CUR.gamma);
  function frameCurrent(bright) { const d = sc.getImageData(0, 0, PW, PH).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += LUT[d[i]] + LUT[d[i + 1]] + LUT[d[i + 2]]; return CUR.idle + CUR.full * bright * s / (3 * PW * PH); }

  /* ---------- afficheur 7 segments FJ3361AH ---------- */
  const SEG = { '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', 'A': 'abcefg', '-': 'g', ' ': '' };
  const seg = document.createElement('canvas'); seg.width = 456; seg.height = 286; const gc = seg.getContext('2d');
  function drawSeg(chars) { gc.fillStyle = '#121214'; gc.fillRect(0, 0, seg.width, seg.height); const s = 20, dh = 9.14 * s, dw = 4.9 * s, th = 0.95 * s, sk = 0.18, y0 = (seg.height - dh) / 2;
    chars.forEach((ch, i) => { const x0 = (1.0 + i * 6.9) * s, on = SEG[ch.c] || '', P = (x, y) => [x0 + x + (dh - y) * sk, y0 + y];
      const segs = { a: [[th / 2, 0], [dw - th / 2, 0]], b: [[dw, th / 2], [dw, dh / 2 - th / 2]], c: [[dw, dh / 2 + th / 2], [dw, dh - th / 2]], d: [[th / 2, dh], [dw - th / 2, dh]], e: [[0, dh / 2 + th / 2], [0, dh - th / 2]], f: [[0, th / 2], [0, dh / 2 - th / 2]], g: [[th / 2, dh / 2], [dw - th / 2, dh / 2]] };
      for (const kk in segs) { const [[ax, ay], [bx, by]] = segs[kk], hz = ay === by, h2 = th / 2, pts = hz ? [[ax, ay], [ax + h2, ay - h2], [bx - h2, by - h2], [bx, by], [bx - h2, by + h2], [ax + h2, ay + h2]] : [[ax, ay], [ax + h2, ay + h2], [bx + h2, by - h2], [bx, by], [bx - h2, by - h2], [ax - h2, ay + h2]];
        gc.beginPath(); pts.forEach((p, j) => { const q = P(p[0], p[1]); j ? gc.lineTo(q[0], q[1]) : gc.moveTo(q[0], q[1]); }); gc.closePath(); const lit = on.includes(kk);
        gc.fillStyle = lit ? '#ff2a1f' : '#2a1c1c'; gc.shadowColor = lit ? 'rgba(255,40,20,0.9)' : 'transparent'; gc.shadowBlur = lit ? 14 : 0; gc.fill(); }
      const q = P(dw + th * 0.9, dh); gc.beginPath(); gc.arc(q[0], q[1] - th * 0.1, th * 0.55, 0, 2 * Math.PI); gc.fillStyle = ch.dp ? '#ff2a1f' : '#2a1c1c'; gc.shadowBlur = ch.dp ? 14 : 0; gc.fill(); gc.shadowBlur = 0; }); }
  function ampChars(a) { if (a < 9.95) { const s = a.toFixed(1); return [{ c: s[0], dp: true }, { c: s[2] }, { c: 'A' }]; } const s = String(Math.min(99, Math.round(a))); return [{ c: s[0] }, { c: s[1] }, { c: 'A' }]; }

  /* ---------- objets 3D ---------- */
  let front = null, seg3 = null, texF = null, texS = null, raf = 0, on = false, sel = 'auto', bright = 0.6, last = 0, t0 = performance.now(), Ism = 0, shown = '', lastSeg = 0, curApp = '', onInfo = null;
  function ensure() { const G = Model3D.group(); if (!front) { texF = new THREE.CanvasTexture(big); texF.anisotropy = 8; front = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texF, toneMapped: false })); front.rotation.y = Math.PI; G.add(front); }
    const V = window.Atelier && Atelier.vitre ? Atelier.vitre() : null, L = V ? V.led : [-160, 160, -80, 80, -13.9]; front.scale.set(L[1] - L[0], L[3] - L[2], 1); front.position.set((L[0] + L[1]) / 2, (L[2] + L[3]) / 2, L[4] - 0.05);
    if (!seg3) { texS = new THREE.CanvasTexture(seg); texS.anisotropy = 8; seg3 = new THREE.Mesh(new THREE.PlaneGeometry(22.8, 14.3), new THREE.MeshBasicMaterial({ map: texS, toneMapped: false })); G.add(seg3); } placeSeg(); }
  function placeSeg() { const I = window.Atelier && Atelier.segInfo ? Atelier.segInfo() : null; if (!I || !seg3) return; const o = new THREE.Vector3(...I.o), ex = new THREE.Vector3(...I.ex).sub(o).normalize(), ey = new THREE.Vector3(...I.ey).sub(o).normalize(), ez = ex.clone().cross(ey).normalize();
    if (seg3.parent !== Model3D.group()) { if (seg3.parent) seg3.parent.remove(seg3); Model3D.group().add(seg3); } seg3.scale.set(1, 1, 1); { const dz0 = I.top - I.o[2]; if (dz0 > 2 && dz0 < 14) segDz = dz0; } seg3.position.set(I.o[0], I.o[1], I.o[2] - (Model3D.carteDz ? Model3D.carteDz() : 0) + segDz + 0.06); seg3.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez)); seg3.visible = I.vis; if (Model3D.attachCarte) Model3D.attachCarte(seg3); }
  function frame(now) { raf = requestAnimationFrame(frame); if (now - last < 33) return; last = now; const t = Math.max(0, (now - t0) / 1000);
    const rz = Model3D.rotZ ? Model3D.rotZ() : 0, o2 = Math.abs(rz) > Math.PI / 4 ? 'p' : 'l'; if (o2 !== ori) { ori = o2; c = CTX[ori]; w = ori === 'l' ? 128 : 64; h = ori === 'l' ? 64 : 128; D = IMG[ori].data; trail = []; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); }
    const app = sel === 'auto' ? AUTO[ori][Math.floor(t / DWELL) % AUTO[ori].length] : sel; if (app !== curApp) { curApp = app; if (onInfo) onInfo(ALL[app].n, ori); }
    c.save(); ALL[app].f(t); c.restore();
    sc.setTransform(1, 0, 0, 1, 0, 0); sc.fillStyle = '#000'; sc.fillRect(0, 0, PW, PH);
    if (ori === 'l') sc.drawImage(LC.l, 0, 0); else { sc.setTransform(0, -1, 1, 0, 0, 64); sc.drawImage(LC.p, 0, 0); sc.setTransform(1, 0, 0, 1, 0, 0); }   /* vertical : le contenu 64×128 est tourné pour que l'image soit droite une fois la matrice pivotée */
    bc.imageSmoothingEnabled = false; bc.drawImage(small, 0, 0, big.width, big.height);
    if (bright < 1) { bc.fillStyle = `rgba(0,0,0,${1 - Math.pow(bright, 0.6)})`; bc.fillRect(0, 0, big.width, big.height); } bc.drawImage(mask, 0, 0); texF.needsUpdate = true;
    const I = frameCurrent(bright); Ism = Ism ? Ism + (I - Ism) * 0.15 : I;
    if (seg3 && (!seg3.parent || !seg3.parent.parent)) placeSeg();
    if (now - lastSeg > 250) { lastSeg = now; const ch = ampChars(Ism), key = JSON.stringify(ch); if (key !== shown) { shown = key; drawSeg(ch); texS.needsUpdate = true; } const r = document.getElementById('ledI'); if (r) r.textContent = Ism.toFixed(2) + ' A (' + (Ism * 5).toFixed(1) + ' W sous 5 V)'; placeSeg(); }
    Model3D.redraw(); }
  window.LEDSIM = {
    /* film : peint l'animation `key` à l'instant t dans un contexte 128×64 (o2 = 'p' : contenu vertical) */
    paint(key, t, dst, o2) { const sv = [c, w, h, D, ori]; ori = o2 || 'l'; c = CTX[ori]; w = ori === 'l' ? 128 : 64; h = ori === 'l' ? 64 : 128; D = IMG[ori].data; c.save(); ALL[key].f(t); c.restore(); dst.setTransform(1, 0, 0, 1, 0, 0); if (ori === 'l') dst.drawImage(LC.l, 0, 0); else { dst.setTransform(0, -1, 1, 0, 0, 64); dst.drawImage(LC.p, 0, 0); dst.setTransform(1, 0, 0, 1, 0, 0); } [c, w, h, D, ori] = sv; },
    mq(v) { MQ = v; }, logo(P) { LG.p = P; }, logoPts, live(lev, now) { LEV = lev; NOW = now; if (window.UI) UI.live(lev, now); }, keys: () => Object.keys(ALL), canvas: small, seg(chars) { drawSeg(chars); if (texS) texS.needsUpdate = true; }, planes: () => ({ front, seg3 }), ensure,
    apps: window.UI ? UI.keys.filter(k => k !== 'earthDay').map(k => [k, UI.apps[k].n]) : Object.keys(APPS).map(k => [k, APPS[k].n]), fx: Object.keys(FX).filter(k => ALL[k] && !['white', 'boot', 'logo', 'count', 'weather'].includes(k)).map(k => [k, FX[k].n]),
    start() { if (document.fonts) document.fonts.load('10px Tiny5').then(() => tcache.clear()).catch(() => {}); ensure(); front.visible = true; if (glowM) glowM.visible = true; if (!on) { on = true; raf = requestAnimationFrame(frame); } },
    stop() { on = false; cancelAnimationFrame(raf); if (front) front.visible = false; if (glowM) glowM.visible = false; if (seg3) { drawSeg([{ c: ' ' }, { c: ' ' }, { c: ' ' }]); texS.needsUpdate = true; } shown = ''; curApp = ''; Model3D.redraw(); },
    set(k) { if (k === 'auto' || ALL[k]) { sel = k; trail = []; t0 = performance.now(); } }, bright(v) { bright = v; }, get on() { return on; }, current: () => Ism, onApp(fn) { onInfo = fn; },
    setCover(f) { const im = new Image(); im.onload = () => { SONG.cover = im; }; im.src = URL.createObjectURL(f); },
    async ask(q, key) { AI.live = { q, a: [''], t0: (performance.now() - t0) / 1000 }; AI.busy = true; sel = 'ai';
      const fit = txt => { const out = []; let ln = ''; txt.replace(/\s+/g, ' ').trim().split(' ').forEach(wd => { const tt = ln ? ln + ' ' + wd : wd; if (tt.length > 25 && ln) { out.push(ln); ln = wd; } else ln = tt; }); if (ln) out.push(ln); return out; };
      let ans = null; if (key) { try { const r = await fetch('https://api.openai.com/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key }, body: JSON.stringify({ model: 'gpt-4o-mini', max_tokens: 160, messages: [{ role: 'system', content: 'Réponds en français, en 4 à 7 lignes très courtes (25 caractères max), pour un petit écran LED.' }, { role: 'user', content: q }] }) });
        const j = await r.json(); ans = j.choices && j.choices[0] && j.choices[0].message.content; if (!ans) ans = 'Erreur API : ' + ((j.error && j.error.message) || r.status); } catch (e) { ans = 'Pas d’accès à l’API OpenAI depuis ce navigateur.'; } }
      const known = QA.find(x => (/maxwell/i.test(q) && /maxwell/i.test(x.q)) || (/ciel/i.test(q) && /ciel/i.test(x.q)) || (/consomm/i.test(q) && /consomm/i.test(x.q)));
      const lines = ans ? ans.split('\n').flatMap(l => fit(l)) : known ? known.a : ['(simulation) Ajoute ta clé', 'API OpenAI pour une', 'vraie réponse de', 'ChatGPT.'];
      AI.live = { q, a: lines, t0: (performance.now() - t0) / 1000 }; AI.busy = false; },
    addPhotos(files) { [...files].forEach(f => { if (!/^image\//.test(f.type)) return; const im = new Image(); im.onload = () => { photos.unshift({ img: im, name: f.name.replace(/\.[^.]+$/, '') }); }; im.src = URL.createObjectURL(f); }); }
  };
})();
