// Toene des Spiels, vollstaendig im Browser erzeugt (WebAudio, keine Dateien).
// Ein Fehler beim Ton darf das Spiel nie stoeren, deshalb steht alles in try/catch.

const SPEICHER = 'mnz-einstellungen';
const PENTA = [0, 2, 4, 7, 9];        // pentatonische Leiter in Halbtonschritten
const STUFEN = 2 * PENTA.length;      // nach zwei Oktaven beginnt die Leiter wieder unten
const G4 = 392, C5 = 523.25;
const hz = (grund, halbtoene) => grund * 2 ** (halbtoene / 12);

let ac = null, an = true;
try { an = JSON.parse(localStorage.getItem(SPEICHER))?.ton !== false; } catch (e) {}

// Darf nur waehrend einer Beruehrung etwas bewirken (iOS Safari verlangt das).
function wecken() {
  if (!an) return;
  try {
    ac ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch (e) {}
}
// In der Einfangphase, damit der Ton schon bereit ist, wenn das Spiel auf denselben Tipp reagiert
for (const ev of ['pointerup', 'touchend', 'click']) addEventListener(ev, wecken, true);

// Ein einzelner Ton mit kurzer Ein- und Ausblendung, damit nichts knackt.
function note(freq, { nach = 0, dauer, laut, von = freq, form = 'sine', dumpf = 0, ziel = ac.destination }) {
  const t = ac.currentTime + nach;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = form;
  o.frequency.setValueAtTime(von, t);
  o.frequency.exponentialRampToValueAtTime(freq, t + .05);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(laut, t + .008);
  g.gain.exponentialRampToValueAtTime(.001, t + dauer);
  g.gain.linearRampToValueAtTime(0, t + dauer + .02);
  if (dumpf) {
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dumpf;
    o.connect(f).connect(g);
  } else o.connect(g);
  g.connect(ziel);
  o.onended = () => g.disconnect();
  o.start(t); o.stop(t + dauer + .03);
}
function spielen(noten) {
  if (!an || !ac) return;
  try { noten(); } catch (e) {}
}

export const istAn = () => an;
// Laeuft die Uhr des Tons? Ist sie angehalten, wuerden sich eingeplante Toene stauen.
export const laeuft = () => !!ac && ac.state === 'running';
export function schalten(wert) {
  an = wert;
  if (!an) sternMusikAus();
  try { localStorage.setItem(SPEICHER, JSON.stringify({ ton: an })); } catch (e) {}
  wecken();
}

// "Plopp" je Feld, mit der Serie steigend
export function plopp(serie) {
  const k = (Math.max(1, serie) - 1) % STUFEN;
  const f = hz(G4, PENTA[k % PENTA.length] + 12 * Math.floor(k / PENTA.length));
  spielen(() => note(f, { von: f * .65, dauer: .16, laut: .16 }));
}
// Fehlgriff: kurz und dumpf
export function daneben() {
  spielen(() => note(155, { von: 220, form: 'square', dumpf: 520, dauer: .15, laut: .13 }));
}
export function farbeFertig() {
  spielen(() => [0, 4, 7, 12].forEach((h, k) => note(hz(C5, h), { nach: .12 + k * .075, form: 'triangle', dauer: .35, laut: .09 })));
}
export function bildFertig() {
  spielen(() => {
    [0, 4, 7, 12, 16, 19, 24].forEach((h, k) => note(hz(C5, h), { nach: .12 + k * .1, form: 'triangle', dauer: .4, laut: .085 }));
    for (const h of [0, 7, 12, 16]) note(hz(C5, h), { nach: .9, dauer: 1.3, laut: .055 });
  });
}

// Level-Aufstieg: Fanfare nach oben, setzt nach dem Plopp ein
export function levelAuf() {
  spielen(() => [0, 7, 12, 19, 24].forEach((h, k) => note(hz(G4, h), { nach: .3 + k * .07, form: 'triangle', dauer: k < 4 ? .22 : .6, laut: .085 })));
}

// Achievement: zwei helle Glockentoene
export function erfolg() {
  spielen(() => [7, 16].forEach((h, k) => note(hz(C5, h), { nach: .05 + k * .11, dauer: .55, laut: .085 })));
}

// Melodie zum Power-up Stern, eigene Komposition: schnelle Akkordbrechungen in D, D, G, A mit Bass
const D4 = 293.66, D5 = 587.33, SCHRITT = .11;
const LAUF = [0, 4, 7, 12, 16, 12, 7, 9, 5, 9, 12, 17, 14, 11, 7, 11];   // Halbtoene ueber D5
const BASS = [0, 0, 5, 7];                                                // je vier Schritte, ueber D4
const SCHLUSS = [12, 16, 19, 24], SCHLUSSDAUER = .36;                     // Schlussakkord in D ueber D5
let musik = null;   // Regler der laufenden Melodie, zum Abbrechen

// Der Lauf endet auf einem Schlussakkord, davor wird er die letzten "ausblenden" Sekunden leiser.
export function sternMusik(sekunden, ausblenden) {
  sternMusikAus();
  spielen(() => {
    const t = ac.currentTime, regler = ac.createGain(), ausklang = ac.createGain();
    ausklang.gain.setValueAtTime(1, t + Math.max(0, sekunden - ausblenden));
    ausklang.gain.linearRampToValueAtTime(.35, t + sekunden);
    ausklang.connect(regler).connect(ac.destination);
    musik = regler;
    const schritte = Math.max(0, Math.round((sekunden - SCHLUSSDAUER) / SCHRITT));
    for (const h of SCHLUSS) note(hz(D5, h), { nach: schritte * SCHRITT, form: 'triangle', dauer: SCHLUSSDAUER - .05, laut: .045, ziel: regler });
    for (let k = 0; k < schritte; k++) {
      const nach = k * SCHRITT, i = k % LAUF.length;
      note(hz(D5, LAUF[i]), { nach, form: 'triangle', dauer: .13, laut: .06, ziel: ausklang });
      if (k % 2 === 0) note(hz(D4, BASS[i >> 2] + (k % 4 ? 12 : 0)), { nach, dauer: .18, laut: .065, ziel: ausklang });
    }
  });
}
export function sternMusikAus() {
  const regler = musik;
  musik = null;
  if (!regler) return;
  try {
    regler.gain.setTargetAtTime(0, ac.currentTime, .04);
    setTimeout(() => regler.disconnect(), 300);
  } catch (e) {}
}

// Gluehwuermchen: drei leise Glockentoene, danach ist Ruhe
export function gluehwuermchen() {
  spielen(() => [19, 23, 26].forEach((h, k) => note(hz(C5, h), { nach: .05 + k * .24, dauer: .9, laut: .04 })));
}
// Farbeimer: die Farbe schwappt, erst hinunter, dann wieder herauf
export function eimer() {
  spielen(() => {
    note(170, { von: 520, form: 'triangle', dauer: .22, laut: .11 });
    note(330, { von: 150, nach: .14, dauer: .2, laut: .12 });
  });
}
// Je Feld aus dem Eimer ein Plopp, jedes einen Ton hoeher (nr ab 0)
export function eimerPlopp(nr) {
  const f = hz(G4, PENTA[nr % PENTA.length] + 12 * Math.floor(nr / PENTA.length)) / 2;
  spielen(() => note(f, { von: f * .65, dauer: .16, laut: .14 }));
}

// Kroki ist da: ein froehliches "Schnapp"
export function kroki() {
  spielen(() => {
    note(196, { von: 300, form: 'triangle', dauer: .14, laut: .13 });
    note(392, { von: 260, nach: .16, form: 'triangle', dauer: .22, laut: .12 });
    note(523.25, { nach: .3, form: 'triangle', dauer: .3, laut: .09 });
  });
}
// Kroki laeuft: drei leise Tapser, verteilt auf "sekunden"
export function tapsen(sekunden) {
  spielen(() => [0, 1, 2].forEach(k => note(95 + 12 * (k % 2), { von: 150, nach: k * sekunden / 3, dumpf: 400, dauer: .07, laut: .09 })));
}
// Kroki schnappt: ein hoelzernes Klapp
export function klapp() {
  spielen(() => {
    note(420, { von: 900, form: 'square', dumpf: 1400, dauer: .07, laut: .09 });
    note(210, { von: 330, dauer: .09, laut: .1 });
  });
}
// Goldtopf: ein warmer Akkord, darueber klimpert es
export function goldtopf() {
  spielen(() => {
    for (const h of [0, 4, 7]) note(hz(G4, h), { dauer: .8, laut: .05 });
    [12, 19, 16, 24, 28].forEach((h, k) => note(hz(C5, h), { nach: .08 + k * .06, dauer: .22, laut: .06 }));
  });
}
// Eine Muenze: helles Pling aus zwei Toenen
export function pling(nach = 0) {
  spielen(() => {
    note(1975.5, { nach, dauer: .12, laut: .055 });
    note(2637, { nach: nach + .06, dauer: .3, laut: .05 });
  });
}

// Belohnung abgeholt: Muenzen klimpern nach oben
export function muenzen() {
  spielen(() => [12, 16, 19, 16, 24].forEach((h, k) => note(hz(C5, h), { nach: .05 + k * .075, form: 'triangle', dauer: .18, laut: .07 })));
}

// Bild freigeschaltet: ein Klick vom Schloss, dann ein heller Akkord
export function schlossAuf() {
  spielen(() => {
    note(180, { von: 420, form: 'square', dumpf: 900, dauer: .09, laut: .09 });
    [0, 7, 12, 16].forEach((h, k) => note(hz(C5, h), { nach: .14 + k * .07, form: 'triangle', dauer: .45, laut: .08 }));
  });
}
