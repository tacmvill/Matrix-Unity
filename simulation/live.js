/* Simulation en direct : même studio que le film (matières, lumières blanches rasantes, fond uni + halo) */
(function () {
  const PI = Math.PI, ST = STUDIO; let I, L, R, ledM = null, t0 = performance.now();
  function size() { const c = R.domElement, pr = Math.min(2, Math.max(1.25, devicePixelRatio || 1)), w = Math.round(c.clientWidth * pr), h = Math.round(c.clientHeight * pr); if (!w || !h) return false; if (c.width !== w || c.height !== h) { R.setPixelRatio(pr); R.setSize(c.clientWidth, c.clientHeight, false); I.cam.aspect = w / h; I.cam.updateProjectionMatrix(); } ST.size(c.width, c.height, 4); return true; }
  function live() { if (!size()) return; const t = (performance.now() - t0) / 1000, v = Model3D.view3(), pl = LEDSIM.planes();
    if (!ledM) ledM = ST.ledMat(LEDSIM.canvas); if (pl.front) { if (pl.front.material !== ledM) pl.front.material = ledM; ledM.uniforms.gain.value = LEDSIM.on ? 3 : 0; if (LEDSIM.on) ledM.uniforms.map.value.needsUpdate = true; pl.front.visible = true; }
    ST.materials(); ST.cable(); const w = Math.max(320, Math.min(760, v.dist * 0.5)), k = Math.max(0.5, w / 480);   /* repère caméra : deux bandeaux blancs rasants qui glissent lentement */
    ST.lights({ c: [0, 0, 0], key: [1.15 + 0.25 * Math.sin(t * 0.13), 0.42, 1.0], a: [1.75 + 0.45 * Math.sin(t * 0.17), 0.18, 560, 22, 50, 900], b: [-1.75 + 0.35 * Math.sin(t * 0.11 + 2), 0.22, 600, 15, 50, 900], r: w, amb: 0.04 });
    ST.fade = 1; ST.glowC = [0.5, 0.52]; const cam = I.cam; cam.updateMatrixWorld(true); R.shadowMap.needsUpdate = true; ST.render(1, () => ({ scene: I.S, cam })); }
  function start() { I = Model3D._int(); L = I.L; R = I.R; R.setPixelRatio(1); ST.init(); L.comp = null; ST.liveScan = true; L.custom = live; LEDSIM.ensure(); Model3D.draw(); let last = 0; const tick = t => { requestAnimationFrame(tick); if (t - last < 30 || document.hidden) return; last = t; Model3D.draw(); }; requestAnimationFrame(tick); }
  window.LIVE = { start };
})();
