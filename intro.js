// Vorspann: kleine Retro-Sequenz im Stil der Minispiele. Ein Läufer mit Fackel läuft von links ins Stadion, steigt zum Kessel
// und zündet das Feuer an, danach erscheint der Titel. Dazu spielt die Fanfare (fanfareStart in audio.js).
// Alles ist selbst gezeichnet (Canvas), es gibt keine Bilder, Videos oder Fremdquellen.
const TEX = {vx: 180, k: 0.62};   // Perspektive der Bahn-Schraffur (siehe Hintergrund in vorspann)
const VS = {
  W: 360, H: 202,    // logische Größe der Zeichenfläche (16:9)
  SC: 3,             // Zeichenauflösung (Faktor), unabhängig von der Anzeigegröße
  LAUF: 4.9,         // Sekunde, in der der Läufer am Kessel ankommt
  ZUEND: 5.53,       // Sekunde der Zündung = Schlussakkord der Fanfare (Achtel 28 bei 152 BPM)
  ENDE: 12.0,        // Ende des Vorspanns in Sekunden
  ZEILEN: false      // true = feine waagerechte Zeilen über dem ganzen Bild (Röhrenbildschirm-Look), false = ohne
};
function vorspann(box, onEnde) {
  const W = VS.W, H = VS.H, SC = VS.SC, ZUEND = VS.ZUEND, GY = 178, CX = 297, SX = 266;   // GY = Bahnhöhe (Fußlinie), CX = Mitte des Kessels, SX = Stehplatz des Läufers
  const cv = document.createElement('canvas');
  cv.width = W * SC; cv.height = H * SC;
  const g = cv.getContext('2d'); g.setTransform(SC, 0, 0, SC, 0, 0);
  const team = document.body.classList.contains('blau') ? '#1d4ed8' : '#d62839';
  const pal = ['#d62839', '#1d4ed8', '#ffd23f', '#fff', '#2f6f3e', '#f2c9a0'];
  const hsh = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
  const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const kreis = (x, y, r, fill) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 6.2832); g.fillStyle = fill; g.fill(); };
  const strich = (x0, y0, x1, y1, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const rr = (x, y, w, h, r, fill, line) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 1.1; g.stroke(); } };

  // ---- fester Hintergrund: Himmel, Sonne, Tribüne, Rasen, Bahn (einmal vorgezeichnet) ----
  const bg = document.createElement('canvas'); bg.width = W * SC; bg.height = H * SC;
  { const b = bg.getContext('2d'); b.setTransform(SC, 0, 0, SC, 0, 0);
    const himmel = b.createLinearGradient(0, 0, 0, 72); himmel.addColorStop(0, '#5fb0ee'); himmel.addColorStop(1, '#e3f2ff'); b.fillStyle = himmel; b.fillRect(0, 0, W, 74);
    b.fillStyle = 'rgba(255,233,160,.45)'; b.beginPath(); b.arc(58, 30, 27, 0, 6.2832); b.fill(); b.fillStyle = '#ffe08a'; b.beginPath(); b.arc(58, 30, 15, 0, 6.2832); b.fill();
    b.fillStyle = '#4a5568'; b.fillRect(0, 72, W, 36); b.fillStyle = '#2b3342'; b.fillRect(0, 67, W, 6); b.fillStyle = '#6b7689'; b.fillRect(0, 107, W, 2);
    const gras = b.createLinearGradient(0, 108, 0, 130); gras.addColorStop(0, '#6fb77c'); gras.addColorStop(1, '#3f8a50'); b.fillStyle = gras; b.fillRect(0, 108, W, 22);
    b.fillStyle = '#b8472c'; b.fillRect(0, 130, W, H - 130);
    b.fillStyle = 'rgba(0,0,0,.08)';   // Schraffur der Bahn in Perspektive: die Streifen laufen nach oben (zum Horizont) auf einen Fluchtpunkt zu und werden dabei schmaler, das gibt Tiefe (TEX.k = Verjüngung oben, 1 = senkrecht wie vorher, kleiner = stärker geneigt; TEX.vx = Fluchtpunkt waagerecht)
    for (let x = -240; x < W + 240; x += 24) { const t0 = TEX.vx + (x - TEX.vx) * TEX.k, t1 = TEX.vx + (x + 12 - TEX.vx) * TEX.k; b.beginPath(); b.moveTo(t0, 130); b.lineTo(t1, 130); b.lineTo(x + 12, H); b.lineTo(x, H); b.closePath(); b.fill(); }
    b.fillStyle = '#fff'; [[130, 2], [145, 1.2], [164, 1.7], [188, 2.4]].forEach(l => b.fillRect(0, l[0], W, l[1]));   // Bahnlinien in Perspektive: der Abstand wächst nach vorn (15, 19, 24 px) und die Linien werden dabei etwas dicker
    b.fillStyle = 'rgba(0,0,0,.28)'; b.fillRect(0, 192, W, H - 192);
  }
  const sl = document.createElement('canvas'); sl.width = W * SC; sl.height = H * SC;   // Zeilenraster für den Röhrenbildschirm-Look
  if (VS.ZEILEN) { const b = sl.getContext('2d'); b.setTransform(SC, 0, 0, SC, 0, 0); b.fillStyle = 'rgba(0,0,0,.11)'; for (let y = 0; y < H; y += 2) b.fillRect(0, y, W, 1); }

  // ---- Flamme (Tropfenform, drei Schichten, flackert) ----
  function flamme(x, y, h, w, lean, tm, sd) {
    const f = 1 + 0.1 * Math.sin(tm * 31 + sd) + 0.06 * Math.sin(tm * 17 + sd * 2), l = lean + Math.sin(tm * 13 + sd) * w * 0.25;
    [['#e8412a', 1, 1], ['#ff9f1c', 0.72, 0.72], ['#ffe66d', 0.42, 0.45]].forEach(([c, hs, ws]) => {
      const hh = h * f * hs, ww = w * ws;
      g.fillStyle = c; g.beginPath(); g.moveTo(x - ww, y);
      g.quadraticCurveTo(x - ww * 1.15, y - hh * 0.55, x + l * hs, y - hh);
      g.quadraticCurveTo(x + ww * 1.15, y - hh * 0.55, x + ww, y);
      g.quadraticCurveTo(x, y + ww * 0.5, x - ww, y); g.fill();
    });
  }

  // ---- Läufer im Stil der Minispiele (Teamfarbe, Hautton, Startnummer), Seitenansicht nach rechts ----
  const flaechen = [[262, 332, 158], [246, 338, 168], [-99, 999, 178]];   // tragende Flächen von oben nach unten: x von, x bis, Oberkante (obere Stufe, untere Stufe, Bahn)
  function schatten(px, fy, jub) {   // Schatten liegt nur auf der Fläche, die den Läufer trägt, und wird an deren Kanten abgeschnitten; mitten im Steigen (Füße zwischen zwei Flächen) und im Sprung verblasst er
    let f = null;
    for (const s of flaechen) if (px >= s[0] && px <= s[1] && s[2] >= fy - 0.6) { f = s; break; }
    if (!f) return;
    const a = 0.28 * (1 - sm((f[2] - fy) / 5)) * (1 - Math.min(1, jub / 14));
    if (a <= 0.01) return;
    g.save(); g.beginPath(); g.rect(f[0], f[2] - 3, f[1] - f[0], 7); g.clip();
    g.fillStyle = 'rgba(0,0,0,' + a + ')'; g.beginPath(); g.ellipse(px, f[2] + 1, 11 * (1 - jub / 25), 3, 0, 0, 6.2832); g.fill();
    g.restore();
  }
  function laeufer(px, fy, ph, stehen, th, jub, jubel, t) {
    schatten(px, fy, jub);
    g.save(); g.translate(px, fy - jub); g.lineCap = 'round'; g.lineJoin = 'round';
    const lean = stehen ? 0.03 : 0.2, hy = -24, sx = 18 * Math.sin(lean), sy = hy - 18 * Math.cos(lean);
    const bein = (ofs, alpha) => {
      const a = stehen ? 0 : 0.95 * Math.sin(ph + ofs), b = stehen ? 0 : a - (0.25 + 0.95 * Math.max(0, Math.cos(ph + ofs)));
      const kx = 12 * Math.sin(a), ky = hy + 12 * Math.cos(a), fx = kx + 12 * Math.sin(b), fyy = ky + 12 * Math.cos(b);
      g.globalAlpha = alpha; strich(0, hy, kx, ky, '#2b2f3a', 7); strich(kx, ky, fx, fyy, '#f2c9a0', 4.5);
      g.fillStyle = '#f4f4f4'; g.beginPath(); g.ellipse(fx + 2, fyy - 0.5, 4.4, 2.5, 0, 0, 6.2832); g.fill(); g.strokeStyle = '#17202a'; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
    };
    bein(Math.PI, 0.85);   // hinteres Bein zuerst
    { const a = jubel ? Math.PI - 0.35 + 0.15 * Math.sin(t * 14) : stehen ? 0.25 : -0.95 * Math.sin(ph), bd = jubel ? 0 : 0.9;   // zweiter Arm: schwingt mit, beim Jubeln nach oben
      const ex = sx + 7 * Math.sin(a), ey = sy + 7 * Math.cos(a);
      strich(sx, sy, ex, ey, '#f2c9a0', 4.2); strich(ex, ey, ex + 7 * Math.sin(a + bd), ey + 7 * Math.cos(a + bd), '#f2c9a0', 4.2); }
    bein(0, 1);
    g.save(); g.translate(0, hy); g.rotate(lean);   // Rumpf in Teamfarbe mit Startnummer
    rr(-6, -22, 12, 22, 5, team, '#17202a'); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-3, -15, 6, 5);
    g.restore();
    const hx = sx + 3, hyy = sy - 7;   // Kopf mit Haar, Stirnband und Auge
    kreis(hx, hyy, 6, '#f2c9a0'); g.strokeStyle = '#17202a'; g.lineWidth = 1.1; g.beginPath(); g.arc(hx, hyy, 6, 0, 6.2832); g.stroke();
    g.fillStyle = '#3b2a1e'; g.beginPath(); g.arc(hx, hyy, 6.5, Math.PI * 0.6, Math.PI * 1.85); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.fillRect(hx - 5.5, hyy - 2.4, 11, 1.8); kreis(hx + 3, hyy + 0.6, 0.9, '#17202a');
    const dx = Math.cos(th), dy = Math.sin(th), hxn = sx + 15 * dx, hyn = sy + 15 * dy;   // Fackelarm: Richtung th (negativ = nach oben)
    strich(sx, sy, hxn, hyn, '#f2c9a0', 4.4);
    const tx = hxn + 9 * dx, ty = hyn + 9 * dy;   // Fackel: Griff, Becher, Flamme
    strich(hxn, hyn, tx, ty, '#7a4a12', 3.2); kreis(tx, ty, 2.7, '#aab2bc'); g.strokeStyle = '#17202a'; g.lineWidth = 0.9; g.beginPath(); g.arc(tx, ty, 2.7, 0, 6.2832); g.stroke();
    const gl = g.createRadialGradient(tx, ty - 6, 1, tx, ty - 6, 15); gl.addColorStop(0, 'rgba(255,190,70,.5)'); gl.addColorStop(1, 'rgba(255,190,70,0)'); g.fillStyle = gl; g.fillRect(tx - 16, ty - 22, 32, 32);
    flamme(tx, ty - 1, 13, 4.6, stehen ? 2.5 : -4, t, 3);   // beim Laufen weht der Fahrtwind die Flamme nach hinten, im Stehen der Wind nach rechts
    g.restore();
  }

  // ---- Kessel auf Sockel mit Stufen ----
  function block(x, y, w, h, fc, hl) { g.fillStyle = fc; g.fillRect(x, y, w, h); g.fillStyle = hl; g.fillRect(x, y, w, 2); g.strokeStyle = '#17202a'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
  function kessel(an) {
    block(246, 168, 92, 10, '#8b8f97', '#b9bec6'); block(262, 158, 70, 10, '#9aa0a8', '#c6cbd2');
    const sg = g.createLinearGradient(284, 0, 310, 0); sg.addColorStop(0, '#7f848d'); sg.addColorStop(0.5, '#b5bac2'); sg.addColorStop(1, '#6c717a');
    g.fillStyle = sg; g.fillRect(284, 140, 26, 18); g.strokeStyle = '#17202a'; g.lineWidth = 1; g.strokeRect(284.5, 140.5, 25, 17);
    const bz = g.createLinearGradient(270, 0, 324, 0); bz.addColorStop(0, '#7a4a12'); bz.addColorStop(0.35, '#e0a43a'); bz.addColorStop(0.65, '#c98a2b'); bz.addColorStop(1, '#6a3f0e');
    g.fillStyle = bz; g.beginPath(); g.moveTo(270, 124); g.lineTo(324, 124); g.lineTo(310, 141); g.lineTo(284, 141); g.closePath(); g.fill(); g.strokeStyle = '#17202a'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#e8b54a'; g.beginPath(); g.ellipse(CX, 124, 27, 4.2, 0, 0, 6.2832); g.fill(); g.stroke();
    g.fillStyle = an > 0 ? '#ffb03b' : '#2b1a08'; g.beginPath(); g.ellipse(CX, 124, 22, 2.8, 0, 0, 6.2832); g.fill();
  }
  function fahne(mx, farbe, richt, t) {   // Fahnenmast mit wehender Fahne
    strich(mx, 36, mx, 110, '#cfd6dd', 2);
    for (let i = 0; i < 14; i++) { const x = mx + richt * (2 + i * 1.8), wv = Math.sin(t * 6 - i * 0.6) * (0.4 + i * 0.1); g.fillStyle = farbe; g.fillRect(Math.min(x, x + richt * 1.8), 38 + wv, 1.9, 13); }   // Wellen laufen vom Mast weg, zum Fahnenende hin größer
  }

  const titel = (function () { const m = /^(.*?)\s+(Board Games)$/.exec(t('title')); return (m ? [m[1], m[2]] : [t('title')]).map(x => x.toUpperCase()); })();
  const lauf0 = 0.35, laufX = tt => -26 + (SX + 26) * Math.max(0, Math.min(1, (tt - lauf0) / (VS.LAUF - lauf0)));

  function zeichne(t) {
    g.drawImage(bg, 0, 0, W, H);
    [[4.5, 40, 26, 1], [3, 160, 46, 0.8], [5.5, 280, 18, 0.6]].forEach(c => {   // ziehende Wolken
      const x = ((t * c[0] + c[1]) % (W + 120)) - 60, y = c[2], s = c[3];
      g.globalAlpha = 0.92; kreis(x, y, 12 * s, '#fff'); kreis(x + 14 * s, y + 3 * s, 9 * s, '#fff'); kreis(x - 14 * s, y + 4 * s, 8 * s, '#fff'); g.globalAlpha = 1;
    });
    fahne(24, '#d62839', 1, t); fahne(328, '#1d4ed8', 1, t);   // Teamfahnen Rot und Blau: beide wehen mit demselben Wind nach rechts
    const jb = t > ZUEND;   // Publikum: nach der Zündung jubeln und blitzen
    for (let i = 0; i < 90; i++) for (let j = 0; j < 4; j++) {
      const lift = jb && Math.sin(t * 9 + i * 0.7 + j) > 0.55 ? -2.5 : 0;
      g.fillStyle = pal[(i * 7 + j * 3) % 6]; g.fillRect(i * 4 + (j % 2) * 2, 76 + j * 7 + lift, 3, 3);
    }
    if (jb) for (let k = 0; k < 7; k++) { const f = Math.floor(t * 8); if (hsh(f * 7 + k) > 0.65) { g.fillStyle = '#fff'; g.fillRect(hsh(f * 3 + k * 5) * W, 74 + hsh(f + k * 11) * 28, 2, 2); } }
    const an = sm((t - ZUEND) / 1.3);   // Flammenstärke des Kessels
    if (an > 0) { const gl = g.createRadialGradient(CX, 112, 4, CX, 112, 80 * an + 10); gl.addColorStop(0, 'rgba(255,170,60,' + 0.55 * an + ')'); gl.addColorStop(1, 'rgba(255,170,60,0)'); g.fillStyle = gl; g.fillRect(CX - 100, 20, 200, 150); }
    kessel(an);
    const x = laufX(t), stehen = t >= VS.LAUF, fy = GY - 10 * sm((x - 240) / 8) - 10 * sm((x - 256) / 8), ph = x * 0.17;
    let th;   // Armwinkel der Fackel: hoch beim Laufen, zum Kessel, nach der Zündung steil nach oben
    if (t < 4.7) th = -70 + 5 * Math.sin(ph); else if (t < 5.4) th = -70 + 66 * sm((t - 4.7) / 0.7); else if (t < 5.9) th = -4; else th = -4 - 84 * sm((t - 5.9) / 0.3);
    const jubel = t > 5.9, jub = t > 6.1 ? Math.abs(Math.sin((t - 6.1) * 6)) * 5 : 0;
    if (t >= lauf0) laeufer(x, fy, ph, stehen, th * Math.PI / 180, jub, jubel, t);
    if (an > 0) {   // Kesselfeuer mit drei Zungen und Funken
      flamme(CX, 124, 46 * an, 14 * an, 3, t, 0); flamme(CX - 11, 124, 30 * an, 8 * an, 1.5, t, 5); flamme(CX + 11, 124, 33 * an, 8 * an, 4.5, t, 9);   // alle Zungen neigen sich mit dem Wind nach rechts
      for (let i = 0; i < 16; i++) { const l = (t * 0.9 + i * 0.37) % 1, hx = hsh(i + 3); kreis(CX + (hx - 0.5) * 26 * (0.4 + l), 118 - 66 * l * (0.6 + hx * 0.6) * an, 1.4 * (1 - l * 0.5), 'rgba(255,' + Math.round(200 - 90 * l) + ',70,' + (1 - l) + ')'); }
    }
    const cu = t - ZUEND - 0.05;   // Konfetti in Teamfarben und Gold
    if (cu > 0 && cu < 3) for (let i = 0; i < 46; i++) {
      const cx = CX + (hsh(i) - 0.5) * 170 * cu, cy = 118 + (-80 - hsh(i + 50) * 110) * cu + 80 * cu * cu;
      if (cy < H) { g.globalAlpha = Math.max(0, 1 - cu / 3); g.fillStyle = pal[i % 4]; g.fillRect(cx, cy, 2, 3); }
    }
    g.globalAlpha = 1;
    const u = t - ZUEND - 0.1;   // Titel: wächst mit leichtem Überschwingen aus der Mitte
    if (u > 0) {
      const k = Math.min(1, u / 0.45), sc = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
      g.save(); g.globalAlpha = Math.min(1, u / 0.2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      titel.forEach((z, i) => {
        const base = i === 0 ? 31 : 27; g.font = 'italic 800 ' + base + "px 'Barlow Condensed', Impact, sans-serif";
        const fs = Math.min(base, base * (W - 28) / Math.max(1, g.measureText(z).width)); g.font = 'italic 800 ' + fs + "px 'Barlow Condensed', Impact, sans-serif";
        g.save(); g.translate(W / 2, 33 + i * 27); g.scale(sc, sc);
        g.lineWidth = 5; g.strokeStyle = '#17202a'; g.strokeText(z, 0, 0);
        g.fillStyle = '#8a1f33'; g.fillText(z, 0, 2.2);
        const gr = g.createLinearGradient(0, -fs * 0.45, 0, fs * 0.45); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#ff9f1c'); g.fillStyle = gr; g.fillText(z, 0, 0);
        g.restore();
      });
      g.restore();
    }
    if (VS.ZEILEN) g.drawImage(sl, 0, 0, W, H);
    if (t < 0.5) { g.fillStyle = 'rgba(0,0,0,' + (1 - t / 0.5) + ')'; g.fillRect(0, 0, W, H); }   // Einblenden aus Schwarz
  }

  // ---- Bedienelemente: Ton an/aus und Überspringen ----
  const ctl = el('div', '', 'vsz'), tonB = el('button', '', 'zweit'), skipB = el('button', t('wkSkip'), 'zweit');
  [tonB, skipB].forEach(x => { x.type = 'button'; });
  let stumm = false, fan = null, raf = 0, wart = 0, t0 = 0, beendet = false;
  const tonSym = () => { tonB.innerHTML = ic('<path ' + LN + ' d="M4 9v6h4l5 4V5L8 9z' + (stumm ? 'M16 9l5 6M21 9l-5 6' : 'M16 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11') + '"/>'); tonB.setAttribute('aria-label', t('vsTon')); tonB.title = t('vsTon'); };
  tonB.onclick = () => { stumm = !stumm; if (fan) fan.stumm(stumm); tonSym(); };
  tonSym(); ctl.append(tonB, skipB); box.append(cv, ctl);
  function stopp() { cancelAnimationFrame(raf); clearInterval(wart); if (fan) { fan.stop(); fan = null; } }
  function fertig() { if (beendet) return; beendet = true; stopp(); onEnde(); }
  skipB.onclick = fertig;
  function frame() {
    if (beendet) return;
    const t = (performance.now() - t0) / 1000;
    if (t >= VS.ENDE) return fertig();
    zeichne(t); raf = requestAnimationFrame(frame);
  }
  function los() {   // Start: Fanfare und Animation laufen gleichzeitig los
    const v = typeof AP !== 'undefined' && AP.vol > 0 ? AP.vol : AUDIO_INTRO;
    let bereit = false;
    const start = () => {
      if (bereit || beendet) return; bereit = true;
      try { if (typeof _ac !== 'undefined' && _ac && _ac.state === 'running') { fan = fanfareStart(v); if (fan && stumm) fan.stumm(true); } } catch (e) { fan = null; }   // läuft der Audiokontext nicht, bleibt das Intro stumm, statt dass die Fanfare später und unpassend einsetzt
      t0 = performance.now(); frame();
    };
    try { sndUnlock(); } catch (e) {}
    if (typeof _ac !== 'undefined' && _ac && _ac.state !== 'running') { try { _ac.resume().then(start, start); } catch (e) { start(); } setTimeout(start, 600); }   // kurz auf das Freischalten des Tons warten (Autoplay-Regeln), danach starten Bild und Ton gemeinsam
    else start();
  }
  zeichne(0);   // bis zum Start steht das schwarze Anfangsbild
  const frei = () => !document.hidden && $('#rcov').classList.contains('hide') && !$('#swov') && !(typeof SPIELWAHL !== 'undefined' && SPIELWAHL);   // erst starten, wenn der Wiederherstellungscode und die Spielauswahl geschlossen sind
  if (frei()) los(); else wart = setInterval(() => { if (frei()) { clearInterval(wart); los(); } }, 200);
  return {stop: stopp};
}
