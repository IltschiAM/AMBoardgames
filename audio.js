// Audio: alle Soundeffekte werden zur Laufzeit mit der Web Audio API erzeugt (Oszillatoren und gefiltertes Rauschen).
// Es gibt keine Audiodateien und keine Fremdquellen, also keine Lizenz- oder Rechteprobleme und keine Ladezeiten.
// Lautstärke 0 bis 100 (Regler im ⚙-Menü am Brett, pro Spieler gespeichert): 0 = aus, nach rechts wird der Ton eingeschaltet und lauter.
// Aufruf: snd('name', {v: Tempo 0..1, s: Seite 0/1, q: Güte 0..1, r: Ring 0..10})
const AUDIO_STD = 0;     // Voreinstellung der Lautstärke in % (0 = aus); jeder Spieler stellt sie selbst im ⚙-Menü ein
const AUDIO_INTRO = 70;   // Lautstärke des Vorspanns in %, solange der Spieler den Regler noch auf 0 hat (im Vorspann gibt es einen eigenen Ton-Schalter)
const AUDIO_MAX = 0.9;   // Gesamtlautstärke bei Reglerstellung 100 %
let _ac = null, _am = null, _an = null, _ak = null, _av = 0;   // Audiokontext, Master-Lautstärke, Rauschpuffer, aktuelle Lautstärke (0 bis AUDIO_MAX)
const _al = {};          // Zeitpunkt des letzten Abspielens je Effekt (Drosselung)
const SND_MIN = {tick: 20, schritt: 40, tock: 30, klick: 20};   // Mindestabstand in ms je Effekt, Standard 15

function sndVol(v) {   // Regler 0 bis 100: quadratische Kennlinie, damit die unteren Stellungen fein regelbar sind
  const x = Math.max(0, Math.min(100, Number(v) || 0)) / 100;
  _av = x * x * AUDIO_MAX;
  if (_am) _am.gain.value = _av;
  if (_av > 0) sndUnlock();
}
function sndUnlock() {   // Audiokontext anlegen bzw. fortsetzen; iOS und Chrome erlauben das erst nach einer Berührung
  try {
    if (!_ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      _ac = new AC();
      const comp = _ac.createDynamicsCompressor();   // verhindert Übersteuern, wenn sich Geräusche überlagern
      _am = _ac.createGain(); _am.gain.value = _av;
      _am.connect(comp); comp.connect(_ac.destination); _ak = comp;
      const n = _ac.sampleRate, b = _ac.createBuffer(1, n, n), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      _an = b;
    }
    if (_ac.state !== 'running') { const p = _ac.resume(); if (p && p.catch) p.catch(() => {}); }
    return true;
  } catch (e) { return false; }
}
function sOsc(type, f0, f1, t, dur, g, att) {   // Ton mit Tonhöhenverlauf f0 nach f1 und Hüllkurve
  const o = _ac.createOscillator(), a = _ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + (att || 0.003)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(a); a.connect(_am); o.start(t); o.stop(t + dur + 0.03);
}
function sNoise(t, dur, g, type, f0, f1, q, att) {   // gefiltertes Rauschen, Filterfrequenz läuft von f0 nach f1
  const s = _ac.createBufferSource(), f = _ac.createBiquadFilter(), a = _ac.createGain();
  s.buffer = _an; s.loop = true;
  f.type = type; f.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q || 1;
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(Math.max(0.0002, g), t + (att || 0.003)); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(a); a.connect(_am); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}
const _k = (x, d) => Math.max(0, Math.min(1, x === undefined ? d : x));

const SND_FX = {
  // Bedienung und Anzeigen
  test: t => { sOsc('sine', 660, 660, t, 0.14, 0.4); sOsc('sine', 990, 990, t + 0.09, 0.16, 0.3); },
  tick: t => sOsc('square', 2000, 1300, t, 0.018, 0.1),                  // Glücksrad: Zacken
  warn: t => sOsc('square', 1300, 1300, t, 0.07, 0.14),                  // Bogenschießen: letzte 3 Sekunden je Pfeil
  piep: t => sOsc('sine', 880, 880, t, 0.2, 0.45),                       // Countdown 3, 2, 1
  los: t => { sOsc('sine', 1760, 1760, t, 0.5, 0.5); sOsc('sine', 2640, 2640, t, 0.4, 0.15); },
  klack: t => { sOsc('triangle', 520, 300, t, 0.06, 0.35); sNoise(t, 0.02, 0.25, 'bandpass', 2200, 0, 2); },
  richtig: t => { sOsc('triangle', 784, 784, t, 0.18, 0.3); sOsc('triangle', 1175, 1175, t + 0.12, 0.3, 0.3); },
  falsch: t => { sOsc('square', 220, 160, t, 0.18, 0.25); sOsc('square', 165, 110, t + 0.16, 0.3, 0.25); },
  belohnung: t => { [659, 880, 1319].forEach((f, i) => sOsc('triangle', f, f, t + i * 0.08, 0.25, 0.3)); sOsc('sine', 2637, 2637, t + 0.24, 0.3, 0.1); },
  fanfare: t => { [523, 659, 784].forEach((f, i) => { sOsc('square', f, f, t + i * 0.12, 0.2, 0.16); sOsc('triangle', f * 2, f * 2, t + i * 0.12, 0.2, 0.12); }); sOsc('square', 1047, 1047, t + 0.36, 0.6, 0.18); sOsc('triangle', 2093, 2093, t + 0.36, 0.6, 0.12); },
  // Würfel und Spielfigur
  klick: (t, o) => { const g = 0.42 * (0.25 + 0.75 * _k(o.v, 1)); sNoise(t, 0.03, g, 'bandpass', 1400 + Math.random() * 2600, 0, 2.5); sOsc('triangle', 260 + Math.random() * 260, 140, t, 0.035, g * 0.5); },   // ein Klacken des rollenden Würfels
  wuerfelstopp: t => { sOsc('sine', 150, 55, t, 0.14, 0.6, 0.002); sNoise(t, 0.06, 0.4, 'lowpass', 900, 0, 1, 0.001); sNoise(t + 0.09, 0.025, 0.25, 'bandpass', 2500, 0, 2); },
  tock: t => { sOsc('sine', 520, 840, t, 0.07, 0.3, 0.002); sNoise(t, 0.02, 0.07, 'highpass', 4200, 0, 1, 0.001); },   // Figur setzt auf dem Feld auf: kurzes, helles "Hupf" mit steigender Tonhöhe, klingt bewusst anders als der tiefe Aufprall des Würfels
  tockEnde: t => { sOsc('sine', 400, 200, t, 0.14, 0.5, 0.002); sOsc('triangle', 900, 900, t + 0.02, 0.1, 0.12); sNoise(t, 0.04, 0.16, 'lowpass', 1400, 0, 1, 0.001); },   // letzte Landung des Zugs: etwas voller, aber höher als der Würfelaufprall
  glueck: t => [523, 659, 784, 1047].forEach((f, i) => sOsc('square', f, f, t + i * 0.07, 0.12, 0.16)),
  pech: t => { sOsc('sawtooth', 392, 150, t, 0.45, 0.2, 0.01); sOsc('sawtooth', 370, 140, t + 0.02, 0.45, 0.16, 0.01); },
  schutz: t => { sOsc('triangle', 880, 1320, t, 0.12, 0.3); sOsc('triangle', 1320, 1760, t + 0.1, 0.2, 0.3); sNoise(t, 0.3, 0.1, 'highpass', 4000, 0, 1, 0.05); },
  // Laufen und Weitsprung
  startschuss: t => { sNoise(t, 0.035, 1.0, 'highpass', 2500, 0, 0.7, 0.0005); sNoise(t, 0.14, 0.8, 'bandpass', 4200, 1400, 0.9, 0.0005); sNoise(t + 0.02, 0.4, 0.3, 'lowpass', 4500, 900, 0.7, 0.004); sOsc('sine', 380, 130, t, 0.07, 0.3, 0.001); },   // Startpistole: scharfer, heller Knall mit kurzem Nachhall
  schritt: (t, o) => { const v = 0.35 + 0.65 * _k(o.v, 1), f = o.s ? 760 : 980; sNoise(t, 0.05, 0.3 * v, 'lowpass', f, 0, 1, 0.002); sOsc('sine', 120, 70, t, 0.06, 0.22 * v, 0.002); },   // Laufschritt, abwechselnd links und rechts, lauter bei höherem Tempo
  huerde: t => { sNoise(t, 0.08, 0.7, 'bandpass', 500, 0, 1, 0.002); sOsc('square', 180, 90, t, 0.1, 0.3, 0.002); sNoise(t + 0.05, 0.05, 0.4, 'bandpass', 1800, 900, 1.5); },
  ziel: t => { sNoise(t, 1.4, 0.3, 'bandpass', 700, 1800, 0.8, 0.35); [784, 988, 1175, 1568].forEach((f, i) => sOsc('triangle', f, f, t + i * 0.09, 0.4, 0.25)); },
  boost: (t, o) => { const q = Math.max(0.15, _k(o.q, 1)), top = 700 + 1100 * q;   // Weitsprung: rechtzeitig getippt, der Athlet wird schneller
    sOsc('sawtooth', 300, top, t, 0.22, 0.12 + 0.1 * q, 0.01); sOsc('square', 600, top * 2, t, 0.2, 0.05 + 0.05 * q, 0.01); sNoise(t, 0.22, 0.18 + 0.12 * q, 'bandpass', 700, 3800, 1.2, 0.02);
    if (q > 0.66) { sOsc('sine', 1568, 1568, t + 0.16, 0.25, 0.22); sOsc('sine', 2093, 2093, t + 0.22, 0.3, 0.18); } },
  verpasst: t => sOsc('sine', 190, 100, t, 0.16, 0.3),
  absprung: t => { sOsc('sine', 150, 420, t, 0.14, 0.45, 0.005); sNoise(t, 0.1, 0.3, 'bandpass', 500, 1600, 1); },
  uebertritt: t => SND_FX.falsch(t),
  sand: (t, o) => { const s = 0.55 + 0.45 * _k(o.s, 0.5); sOsc('sine', 58, 26, t, 0.5, 1.0 * s, 0.004); sOsc('sine', 85, 38, t, 0.22, 0.55 * s, 0.003); sNoise(t, 0.35, 0.85 * s, 'lowpass', 420, 110, 0.6, 0.006); sNoise(t + 0.02, 0.18, 0.25 * s, 'lowpass', 260, 90, 0.5, 0.01); },   // dumpfer Aufprall wie ein schwerer Sack auf Sand: nur tiefe Anteile, kein Zischen
  // Bogenschießen
  bogen: t => { sNoise(t, 0.02, 0.6, 'highpass', 3000, 0, 0.7, 0.001); sOsc('sawtooth', 340, 120, t, 0.2, 0.3, 0.002); sOsc('sine', 210, 175, t, 0.3, 0.3, 0.002); sNoise(t + 0.03, 0.35, 0.22, 'bandpass', 900, 3200, 1.5, 0.05); },   // Sehne und Pfeilzischen
  thunk: (t, o) => { const g = 0.5 + 0.03 * (o.r === undefined ? 5 : o.r); sNoise(t, 0.06, g, 'lowpass', 1800, 400, 0.8, 0.001); sOsc('sine', 210, 85, t, 0.1, g, 0.002); sOsc('triangle', 520, 380, t, 0.04, 0.2, 0.001); },   // Pfeil steckt in der Scheibe
  treffer: t => { sOsc('sine', 1568, 1568, t, 0.6, 0.25, 0.002); sOsc('sine', 2349, 2349, t, 0.45, 0.15, 0.002); sOsc('sine', 3136, 3136, t, 0.3, 0.08, 0.002); },   // Glöckchen bei gutem Treffer
  daneben: t => sNoise(t, 0.25, 0.18, 'bandpass', 1800, 500, 1.2, 0.03),
  falle: t => sOsc('sawtooth', 160, 70, t, 0.3, 0.28)
};

let _rt = 0;   // Timer des Würfelrasselns
function sndRollAus() { clearTimeout(_rt); _rt = 0; }
function sndRollStart() {   // Würfel rollt: Klacken, bis sndRollEnde aufgerufen wird
  sndRollAus();
  if (!(_av > 0)) return;
  const tick = () => { snd('klick', {v: 1}); _rt = setTimeout(tick, 55 + Math.random() * 25); };
  tick();
}
function sndRollEnde(ms) {   // Würfel läuft aus (ms = Dauer des Auslaufs): Klacken wird leiser und seltener, am Ende der Aufprall
  sndRollAus();
  if (!(_av > 0)) return;
  const t0 = performance.now();
  const step = () => {
    const el = performance.now() - t0, u = el / ms, d = 60 + 220 * u + Math.random() * 25;
    if (el + d >= ms) { _rt = setTimeout(() => { _rt = 0; snd('wuerfelstopp'); }, Math.max(0, ms - el)); return; }   // der Aufprall liegt immer genau am Ende des Auslaufs (nicht mehr je nach Zufallstakt bis zu 280 ms später), damit er klar vor dem ersten Zug der Figur steht
    snd('klick', {v: 1 - 0.8 * u}); _rt = setTimeout(step, d);
  };
  step();
}
function snd(name, o) {
  if (!(_av > 0)) return;
  const f = SND_FX[name]; if (!f) return;
  try {
    if (!sndUnlock() || _ac.state !== 'running') return;   // noch keine Berührung: nichts abspielen, damit kein verspäteter Ton kommt
    const jetzt = performance.now();
    if (jetzt - (_al[name] || 0) < (SND_MIN[name] || 15)) return;
    _al[name] = jetzt;
    f(_ac.currentTime + 0.005, o || {});
  } catch (e) {}
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(n => document.addEventListener(n, () => { if (!_ac || _ac.state !== 'running') sndUnlock(); }, true));   // erste Berührung schaltet den Ton frei (iOS, Chrome)
document.addEventListener('visibilitychange', () => {   // im Hintergrund still, danach wieder fortsetzen
  if (!_ac) return;
  try { if (document.hidden) _ac.suspend(); else { const p = _ac.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
});

// ---- Fanfare für den Vorspann: C64-SID-Dual-Brass "Fanfare I: Stadion-Eröffnung" (Sägezahn + Rechteck, Filter-Wah, zwei Stimmen) ----
const FANFARE_STUECKE = {   // Stücke für den BrassFanfarePlayer; neue Stücke hier ergänzen (Tempo in BPM, Stimmen als MIDI-Noten je Achtel, hold = Haltedauer in Achteln, bassGain 0 = Bass wird nicht gespielt)
  fanfare: {   // Fanfare I: Stadion-Eröffnung (Vorspann)
    tempo: 152, brightness: 1.00, bassGain: 0.08, percGain: 1, jubel: 'rauschen',
    lead: [60, null, 67, 67, 72, null, null, 67, 69, 72, 74, null, 72, null, null, null, 60, 67, 72, null, 74, 76, 79, null, 77, 76, 74, 72, 72, null, null, null],
    harmony: [55, null, 60, 64, 67, null, null, 64, 65, 67, 69, null, 67, null, null, null, 55, 64, 67, null, 69, 72, 74, null, 72, 72, 71, 67, 67, null, null, null],
    hold: [1.6, 0, 0.9, 0.9, 2.7, 0, 0, 0.9, 0.9, 0.9, 1.8, 0, 3.4, 0, 0, 0, 0.9, 0.9, 1.8, 0, 0.9, 0.9, 1.8, 0, 0.9, 0.9, 0.9, 0.9, 3.6, 0, 0, 0],
    bass: [48, 48, 55, 48, 48, 55, 48, 55, 53, 53, 55, 55, 48, 55, 48, null, 48, 55, 48, 55, 50, 52, 55, 59, 53, 55, 57, 55, 48, 55, 48, null],
    perc: [1, 0, 2, 0, 1, 0, 2, 3, 3, 3, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 3, 3, 2, 3, 2, 1, 2, 1, 0]   // Schlagwerk je Achtel: 0 = Hi-Hat, 1 = Kick + Hi-Hat, 2 = Snare + Hi-Hat, 3 = Militär-Trommelwirbel + Hi-Hat
  },
  siegerehrung: {   // Siegerehrung (noch ohne festen Auslöser)
    tempo: 158, brightness: 1.00, bassGain: 0.08, percGain: 1, jubel: 'applaus',
    lead: [67, null, 72, 76, 79, null, null, 76, 77, 79, 81, null, 79, null, null, null, 72, 76, 79, 84, 83, 81, 79, 76, 77, 79, 81, 83, 84, null, null, null],
    harmony: [60, null, 67, 72, 74, null, null, 72, 72, 74, 77, null, 74, null, null, null, 67, 72, 74, 79, 79, 77, 74, 72, 72, 74, 77, 79, 79, null, null, null],
    hold: [1.6, 0, 0.9, 0.9, 2.7, 0, 0, 0.9, 0.9, 0.9, 1.8, 0, 3.4, 0, 0, 0, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 3.8, 0, 0, 0],
    bass: [48, 55, 60, 55, 52, 59, 64, 59, 53, 60, 65, 60, 55, 62, 67, 62, 48, 55, 60, 64, 57, 64, 69, 64, 55, 62, 67, 62, 48, 55, 60, 48],
    perc: [1, 0, 2, 0, 1, 0, 2, 3, 3, 3, 2, 0, 1, 0, 2, 0, 1, 0, 2, 0, 1, 0, 2, 3, 3, 2, 3, 2, 1, 2, 1, 0]   // Schlagwerk je Achtel: 0 = Hi-Hat, 1 = Kick + Hi-Hat, 2 = Snare + Hi-Hat, 3 = Militär-Trommelwirbel + Hi-Hat
  }
};
class BrassFanfarePlayer {
  constructor(ctx, dest, stueck) {
    this.ctx = ctx; this.dest = dest;
    Object.assign(this, FANFARE_STUECKE[stueck] || FANFARE_STUECKE.fanfare);
    this.noiseBuffer = _an;   // gemeinsamer Rauschpuffer aus sndUnlock (fehlte: ohne Puffer blieb das Schlagwerk stumm)
  }
  eighth() { return 60 / this.tempo / 2; }
  midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  playBrass(midi, time, dur, gainPeak = 0.13, detuneSign = 1) {
    if (midi === null) return;
    const freq = this.midiToFreq(midi);
    const saw = this.ctx.createOscillator();
    const sqr = this.ctx.createOscillator();
    saw.type = "sawtooth"; sqr.type = "square";
    saw.detune.value = detuneSign * 3; sqr.detune.value = detuneSign * 6;
    saw.frequency.setValueAtTime(freq * 1.01, time);
    saw.frequency.exponentialRampToValueAtTime(freq, time + 0.024);
    sqr.frequency.setValueAtTime(freq * 1.01, time);
    sqr.frequency.exponentialRampToValueAtTime(freq, time + 0.024);
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.Q.value = 2.8;
    filter.frequency.setValueAtTime(600 * this.brightness, time);
    filter.frequency.exponentialRampToValueAtTime(3400 * this.brightness, time + 0.035);
    filter.frequency.exponentialRampToValueAtTime(2100 * this.brightness, time + Math.min(dur * 0.65, 0.16));
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(gainPeak, time + 0.016);
    env.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.02);
    saw.connect(filter); sqr.connect(filter);
    filter.connect(env); env.connect(this.dest);
    saw.start(time); sqr.start(time);
    saw.stop(time + dur + 0.04); sqr.stop(time + dur + 0.04);
  }
  playBass(midi, time, dur, gainPeak = 0.21) {   // weicher Bass (Dreieck), alternativ zur Bass-Stimme über playBrass
    if (midi === null || midi === undefined) return;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = "triangle"; osc.frequency.setValueAtTime(this.midiToFreq(midi), time);
    gain.gain.setValueAtTime(0.0001, time); gain.gain.exponentialRampToValueAtTime(gainPeak, time + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(gain); gain.connect(this.dest);   // über den Ausgangsregler (dest), nicht direkt auf destination: sonst wirken Lautstärke, Stumm und Stopp nicht
    osc.start(time); osc.stop(time + dur + 0.02);
  }
  playNoiseBurst(time, dur, gainPeak, hpFreq) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass"; filter.frequency.setValueAtTime(hpFreq, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, time); gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter); filter.connect(gain); gain.connect(this.dest);
    src.start(time, Math.random() * 0.5); src.stop(time + dur + 0.01);   // zufällige Startstelle im Rauschen, damit nicht jeder Schlag gleich klingt
  }
  playKick(time, gainPeak) {   // Pauke/Kick: Sinus mit schnell fallender Tonhöhe
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = "sine"; osc.frequency.setValueAtTime(165, time); osc.frequency.exponentialRampToValueAtTime(48, time + 0.12);
    gain.gain.setValueAtTime(0.0001, time); gain.gain.exponentialRampToValueAtTime(gainPeak, time + 0.004); gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
    osc.connect(gain); gain.connect(this.dest); osc.start(time); osc.stop(time + 0.22);
  }
  playPerc(code, time, eighthSec) {
    const pg = this.percGain === undefined ? 1 : this.percGain;
    this.playNoiseBurst(time, 0.03, 0.07 * pg, 5200);   // Hi-Hat auf jedem Achtel
    if (code === 1) this.playKick(time, 0.32 * pg);
    else if (code === 2) { this.playNoiseBurst(time, 0.09, 0.22 * pg, 950); this.playKick(time, 0.06 * pg); }   // Snare mit leichtem Körper
    else if (code === 3) {   // Militär-Trommelwirbel (drei Schläge je Achtel)
      this.playNoiseBurst(time, 0.04, 0.16 * pg, 1150);
      this.playNoiseBurst(time + eighthSec * 0.33, 0.04, 0.18 * pg, 1100);
      this.playNoiseBurst(time + eighthSec * 0.66, 0.045, 0.2 * pg, 1050);
    }
  }
  spielen(t0) {   // plant die ganze Melodie ab t0 und liefert ihre Dauer in Sekunden
    const eighth = this.eighth();
    this.lead.forEach((m, i) => {
      const t = t0 + i * eighth, d = eighth * (this.hold[i] || 0.9);
      this.playBrass(m, t, d, 0.135, 1);
      this.playBrass(this.harmony[i], t, d, 0.115, -1);
      if (this.bassGain > 0) this.playBrass(this.bass[i], t, eighth * 0.9, this.bassGain, 0);
      this.playPerc(this.perc ? this.perc[i] || 0 : 0, t, eighth * 0.9);
    });
    return this.lead.length * eighth + 0.8;
  }
}
const APPLAUS = {dauer: 5.5, spitze: 150, anstieg: 0.6, halten: 3.5, ausklang: 0.3, gain: 0.35, hall: 0.2};   // Klatschen nach dem Schlussakkord: Gesamtdauer in s, Klatscher pro Sekunde auf dem Höhepunkt, Anstieg, Haltezeit bis, Ausklang (Zeitkonstante), Lautstärke, Anteil Hall (Stadion)
let _apl = null, _hall = null;
function applausPuffer() {   // erzeugt einmal ein Klatschen als Audiopuffer. Jeder Klatscher ist ein hohler "Pop" (Rauschstoß durch einen Resonanzfilter bei 0,8 bis 3 kHz wie zwei zusammenschlagende Hände) mit einem winzigen zweiten Schlag; wenige laute Klatscher in der Nähe, viele leise in der Ferne; die Dichte steigt, schwankt leicht in Wellen und dünnt aus
  const sr = _ac.sampleRate;
  if (_apl && _apl.sr === sr) return _apl.buf;
  const A = APPLAUS, n = Math.floor(A.dauer * sr), buf = _ac.createBuffer(1, n, sr), d = buf.getChannelData(0), rz = _an.getChannelData(0), rn = rz.length;
  const klatsch = (i0, amp) => {
    const fc = 800 * Math.pow(3.75, Math.random()), Q = 2 + 3 * Math.random(), r = Math.exp(-Math.PI * (fc / Q) / sr), a1 = 2 * r * Math.cos(2 * Math.PI * fc / sr), a2 = -r * r, g = 1 - r;   // Resonator: Mittenfrequenz fc, Güte Q
    const dec = Math.exp(-1 / (sr * (0.003 + 0.005 * Math.random()))), L = Math.floor(0.03 * sr), o = Math.floor(Math.random() * rn);
    let y1 = 0, y2 = 0, e = amp;
    for (let k = 0; k < L && i0 + k < n; k++) { const y = g * rz[(o + k) % rn] * e + a1 * y1 + a2 * y2; y2 = y1; y1 = y; d[i0 + k] += y; e *= dec; }
  };
  const env = t => (t < A.anstieg ? Math.pow(t / A.anstieg, 1.6) : t < A.halten ? 1 : Math.exp(-(t - A.halten) / A.ausklang)) * (0.85 + 0.15 * Math.sin(t * 5.3 + 2 * Math.sin(t * 1.7)));
  for (let t = 0.03; t < A.dauer;) {
    const e = env(t); if (t > A.halten && e < 0.01) break;
    const i0 = Math.floor(t * sr), amp = 0.12 + 0.88 * Math.pow(Math.random(), 3);
    klatsch(i0, amp);
    if (Math.random() < 0.6) klatsch(i0 + Math.floor(sr * (0.003 + 0.006 * Math.random())), amp * 0.55);   // zweiter, leiserer Schlag (Hände treffen nicht exakt gleichzeitig)
    t += -Math.log(1 - Math.random()) / Math.max(1.5, A.spitze * e);
  }
  let s = 0, c = 0; for (let i = Math.floor((A.halten - 0.8) * sr); i < Math.floor(A.halten * sr); i++) { s += d[i] * d[i]; c++; }
  const k = c && s > 0 ? 0.2 / Math.sqrt(s / c) : 1;   // Pegel im vollen Teil auf feste Stärke, einzelne laute Klatscher werden weich begrenzt
  for (let i = 0; i < n; i++) d[i] = Math.tanh(d[i] * k) * 0.9;
  _apl = {sr: sr, buf: buf}; return buf;
}
function hallPuffer() {   // einfacher Stadionhall: abklingendes, dunkles Rauschen (gut 1 s)
  const sr = _ac.sampleRate;
  if (_hall && _hall.sr === sr) return _hall.buf;
  const n = Math.floor(1.2 * sr), buf = _ac.createBuffer(1, n, sr), d = buf.getChannelData(0), rz = _an.getChannelData(0);
  let y = 0; for (let i = 0; i < n; i++) { y += 0.3 * (rz[i % rz.length] - y); d[i] = y * Math.exp(-i / (0.28 * sr)); }
  _hall = {sr: sr, buf: buf}; return buf;
}
function fanfareStart(vol, stueck) {   // spielt ein Stück (Standard: 'fanfare' mit Zündungs-Fauchen und Publikumsjubel, 'siegerehrung' mit Jubel); vol 0 bis 100; liefert {dauer, stumm(b), stop()} oder null
  if (!sndUnlock() || !_ac) return null;
  const lvl = 2.2 * Math.pow(Math.max(0, Math.min(100, vol)) / 100, 2);
  const out = _ac.createGain(); out.gain.value = lvl; out.connect(_ak);
  const p = new BrassFanfarePlayer(_ac, out, stueck), apl = p.jubel === 'applaus' ? applausPuffer() : null, t0 = _ac.currentTime + 0.03, dauer = p.spielen(t0), tz = t0 + 28 * p.eighth();   // tz = Schlussakkord = Zündung
  const rausch = (t, dur, g, typ, f0, f1, q, att) => {
    const s = _ac.createBufferSource(), f = _ac.createBiquadFilter(), a = _ac.createGain();
    s.buffer = _an; s.loop = true; f.type = typ; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur); f.Q.value = q;
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + att); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(a); a.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  };
  if (!stueck || stueck === 'fanfare') rausch(tz - 0.05, 0.6, 0.35, 'highpass', 500, 4000, 0.8, 0.08);   // Fauchen der Flamme beim Entzünden
  if (apl) {   // Publikum klatscht (Siegerehrung): trocken plus Stadionhall
    const s = _ac.createBufferSource(), hp = _ac.createBiquadFilter(), lp = _ac.createBiquadFilter(), dry = _ac.createGain(), wet = _ac.createGain(), cv = _ac.createConvolver();
    s.buffer = apl; hp.type = 'highpass'; hp.frequency.value = 350; lp.type = 'lowpass'; lp.frequency.value = 7000;
    dry.gain.value = APPLAUS.gain * (1 - 0.5 * APPLAUS.hall); wet.gain.value = APPLAUS.gain * APPLAUS.hall * 1.6; cv.buffer = hallPuffer();
    s.connect(hp); hp.connect(lp); lp.connect(dry); dry.connect(out); lp.connect(cv); cv.connect(wet); wet.connect(out); s.start(tz);
  } else rausch(tz, 3.7, 0.3, 'bandpass', 1100, 0, 0.7, 0.5);   // Jubel des Publikums als Rauschen (Fanfare im Vorspann)
  return {
    dauer: dauer,
    stumm: b => { try { out.gain.setTargetAtTime(b ? 0 : lvl, _ac.currentTime, 0.03); } catch (e) {} },
    stop: () => { try { out.gain.setTargetAtTime(0, _ac.currentTime, 0.05); } catch (e) {} setTimeout(() => { try { out.disconnect(); } catch (e) {} }, 400); }
  };
}
function siegerehrungStart(vol) {   // Siegerehrungs-Melodie; startet nur, wenn der Ton schon freigeschaltet ist (sonst käme sie verspätet bei der ersten Berührung)
  if (!sndUnlock() || !_ac || _ac.state !== 'running') return null;
  return fanfareStart(vol, 'siegerehrung');
}
