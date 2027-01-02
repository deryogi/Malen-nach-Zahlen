// Der Sicherungs-Code: der ganze Spielstand als eine Zeile Text, zum Uebertragen auf ein anderes Geraet.
// Reine Funktionen ohne Zugriff auf Seite oder Speicher. "werte" ist der Inhalt des Speichers: { schluessel: text }.
//
// Aufbau:  MNZ<Fassung>.<Inhalt>.<Pruefsumme>
//   Inhalt      Base64 ohne = mit den Zeichen aus ZEICHEN ueber: JSON in UTF-8, ein Null-Byte, Bits der Malstaende
//   Pruefsumme  CRC-32 ueber alles vor dem letzten Punkt, 8 Stellen hexadezimal
//   JSON        { d: Datum, p: Profil, e: Einstellungen, s: Stern-Hinweis, m: [Malstaende], h: [Hinweise], k: Schluessel }
//               k (seit den Bilder-Paketen, darf fehlen): { Paket: 32 Hex-Zeichen }, damit das neue Geraet die
//               verschlossenen Pakete oeffnen kann. Kein Teil des Spielstands, aeltere Versionen uebergehen es.
//               h (seit Sprint 5, darf fehlen): Arten der uebrigen Power-ups, die schon erklaert wurden. Aeltere
//               Versionen uebergehen das Feld, deshalb bleibt die Fassung 1.
//               Malstand: [Kennung, Felder, Farbe, Art] mit Art 0 = nichts gemalt, 1 = alles gemalt, 2 = Bits folgen
//               (erstes Feld im hoechsten Bit, jeder Malstand beginnt mit einem neuen Byte), oder [Kennung, Text],
//               wenn der gespeicherte Text nicht die uebliche Form hat.
// Dieser Rahmen bleibt in allen Fassungen gleich, nur so ist ein neuerer Code von einem kaputten zu unterscheiden.
import { ladeProfil, levelStand } from './regeln.js';
import { POWERUPS } from './werte.js';

export const PROFIL = 'mnz-profil', MALSTAND = 'mnz-proto-', EINSTELLUNGEN = 'mnz-einstellungen', HINWEIS = 'mnz-hinweis-stern';
// Die Hinweise der uebrigen Power-ups wandern mit dem Code, gehoeren aber nicht zum Spielstand: Sie merken nur, was
// schon erklaert wurde. Beim Einlesen kommen sie dazu und werden nie ersetzt oder geloescht.
const HINWEIS_VOR = 'mnz-hinweis-';
const ARTEN = Object.keys(POWERUPS.gewicht).filter(art => HINWEIS_VOR + art !== HINWEIS);
export const WEITERE_HINWEISE = ARTEN.map(art => HINWEIS_VOR + art);
// Unter diesem Namen liegen die Schluessel zu den verschlossenen Paketen, je Paket einer. Sie gehoeren nicht zum
// Spielstand: Ein Einlesen ersetzt oder loescht sie nie.
export const SCHLUESSEL = 'mnz-schluessel';
export const istSchluessel = x => typeof x === 'string' && /^[0-9a-f]{32}$/.test(x);
export const sauberSchluessel = x => istObjekt(x)
  ? Object.fromEntries(Object.entries(x).filter(([paket, hex]) => /^[a-z0-9-]{1,20}$/.test(paket) && istSchluessel(hex)))
  : {};
// Die Schluessel, die zum Spielstand gehoeren
export const gehoertDazu = k => k === PROFIL || k === EINSTELLUNGEN || k === HINWEIS || k.startsWith(MALSTAND);

const FASSUNG = '1';
// Ein praeparierter Code soll weder lange rechnen noch den Speicher fuellen
const BILDER_HOECHSTENS = 500, FELDER_HOECHSTENS = 10000;
// Chat-Apps lesen _ * ~ und Backticks als Formatierung und schlucken sie, deshalb kommt keines davon vor. + und -
// stehen mitten in der Reihe: Lange Laeufe (alles offen, alles gemalt) werden so zu AAAA und 9999.
const ZEICHEN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ+-abcdefghijklmnopqrstuvwxyz0123456789';
const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

// null, wenn text kein Malstand ist
export function alsMalstand(text) {
  try {
    const stand = JSON.parse(text);
    return typeof stand?.bits === 'string' ? stand : null;
  } catch (e) { return null; }
}
const istObjekt = x => !!x && typeof x === 'object' && !Array.isArray(x);

export function pruefsumme(text) {
  let c = 0xffffffff;
  for (let i = 0; i < text.length; i++) {
    c ^= text.charCodeAt(i);
    for (let k = 0; k < 8; k++) c = c >>> 1 ^ (0xedb88320 & -(c & 1));
  }
  return (~c >>> 0).toString(16).padStart(8, '0');
}
const tausche = (text, von, nach) => Array.from(text, z => nach[von.indexOf(z)]).join('');
const zuBase64 = bytes => tausche(btoa(Array.from(bytes, b => String.fromCharCode(b)).join('')).replaceAll('=', ''), BASE64, ZEICHEN);
const vonBase64 = text => Uint8Array.from(atob(tausche(text, ZEICHEN, BASE64)), z => z.charCodeAt(0));
// Kennwort, Inhalt und Pruefsumme
export function rahmen(bytes, fassung = FASSUNG) {
  const kopf = `MNZ${fassung}.${zuBase64(bytes)}`;
  return `${kopf}.${pruefsumme(kopf)}`;
}

/* ---------- Packen ---------- */
// Das Profil steht als Objekt im JSON, das spart die Maskierung. Nur wenn sich der Text so genau wiederherstellen laesst.
function kompakt(text) {
  try {
    const wert = JSON.parse(text);
    if (istObjekt(wert) && JSON.stringify(wert) === text) return wert;
  } catch (e) {}
  return text;
}
function packeMalstand(kennung, text, bytes) {
  const stand = alsMalstand(text), bits = stand?.bits;
  if (!stand || !/^[01]*$/.test(bits) || !Number.isInteger(stand.sel) || JSON.stringify({ bits, sel: stand.sel }) !== text)
    return [kennung, text];
  const art = !bits.includes('1') ? 0 : !bits.includes('0') ? 1 : 2;
  if (art === 2)
    for (let i = 0; i < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8).padEnd(8, '0'), 2));
  return [kennung, bits.length, stand.sel, art];
}

export function verpacke(werte, datum) {
  const bytes = [];
  const m = Object.keys(werte).filter(k => k.startsWith(MALSTAND))
    .map(k => packeMalstand(k.slice(MALSTAND.length), werte[k], bytes));
  const h = ARTEN.filter(art => werte[HINWEIS_VOR + art]);
  const k = werte[SCHLUESSEL] ? JSON.parse(werte[SCHLUESSEL]) : undefined;   // ohne Schluessel fehlt das Feld ganz
  const json = JSON.stringify({ d: datum, p: kompakt(werte[PROFIL]), e: werte[EINSTELLUNGEN] ?? null, s: werte[HINWEIS] ?? null, m, h, k });
  return rahmen([...new TextEncoder().encode(json), 0, ...bytes]);
}

/* ---------- Entpacken ---------- */
// Wirft, wenn der Inhalt nicht dem Aufbau entspricht
function lesen(inhalt) {
  const bytes = vonBase64(inhalt), ende = bytes.indexOf(0);
  if (ende < 0) throw new Error('ohne Trennzeichen');
  const { d, p, e, s, m, h, k } = JSON.parse(new TextDecoder().decode(bytes.subarray(0, ende)));
  const profil = typeof p === 'string' ? p : JSON.stringify(p);
  if (typeof d !== 'string' || isNaN(Date.parse(d)) || !istObjekt(JSON.parse(profil))) throw new Error('ohne Datum oder Profil');
  if (!Array.isArray(m) || m.length > BILDER_HOECHSTENS || !m.every(Array.isArray)) throw new Error('Malstaende');
  const werte = { [PROFIL]: profil };
  for (const [k, v] of [[EINSTELLUNGEN, e], [HINWEIS, s]]) {
    if (typeof v === 'string') werte[k] = v;
    else if (v !== null) throw new Error(k);
  }
  let platz = ende + 1;
  for (const [kennung, felder, sel, art] of m) {
    if (typeof kennung !== 'string') throw new Error('Kennung');
    if (typeof felder === 'string') {
      werte[MALSTAND + kennung] = felder;
      continue;
    }
    if (!Number.isInteger(felder) || felder < 0 || felder > FELDER_HOECHSTENS || !Number.isInteger(sel) || ![0, 1, 2].includes(art))
      throw new Error('Malstand');
    let bits = String(art).repeat(felder);
    if (art === 2) {
      const stueck = bytes.subarray(platz, platz += Math.ceil(felder / 8));
      bits = Array.from(stueck, b => b.toString(2).padStart(8, '0')).join('').slice(0, felder);
      if (bits.length !== felder) throw new Error('Bits fehlen');
    }
    werte[MALSTAND + kennung] = JSON.stringify({ bits, sel });
  }
  if (platz !== bytes.length) throw new Error('Bits uebrig');
  // Nur bekannte Arten, Unbekanntes aus einer neueren Version faellt weg
  const hinweise = ARTEN.filter(art => Array.isArray(h) && h.includes(art)).map(art => HINWEIS_VOR + art);
  const schluessel = sauberSchluessel(k);
  return { werte, datum: d, hinweise, ...(Object.keys(schluessel).length ? { schluessel } : {}) };
}

// Liefert { werte, datum, hinweise (Speicher-Namen), schluessel (zu den Paketen, nur wenn der Code welche hat) } oder
// { grund: 'leer' | 'unlesbar' | 'beschaedigt' | 'zuNeu' }.
// Leerraum faellt vorweg ganz weg: Der Code enthaelt keinen, Chat-Apps fuegen beim Umbrechen welchen ein.
export function entpacke(text) {
  const dicht = String(text ?? '').replace(/[\s\u00ad\u200b-\u200d\u2060]+/g, '');
  if (!dicht) return { grund: 'leer' };
  const anfang = dicht.search(/MNZ\d+\./);
  if (anfang < 0) return { grund: 'unlesbar' };
  const ab = dicht.slice(anfang), teile = /^MNZ(\d+)\.([A-Za-z0-9+-]*)\.([0-9a-f]{8})/.exec(ab);
  // Ein zweiter Code dahinter oder davor (auch ein halber): lieber nichts raten
  if (!teile || /MNZ\d+\./.test(ab.slice(teile[0].length))) return { grund: 'beschaedigt' };
  const [, fassung, inhalt, summe] = teile;
  if (pruefsumme(`MNZ${fassung}.${inhalt}`) !== summe) return { grund: 'beschaedigt' };
  if (Number(fassung) > Number(FASSUNG)) return { grund: 'zuNeu' };
  if (fassung !== FASSUNG) return { grund: 'beschaedigt' };
  try { return lesen(inhalt); } catch (e) { return { grund: 'beschaedigt' }; }
}

/* ---------- Zusammenfassen ---------- */
// Gleich, solange zwischen zwei Staenden nichts gemalt, verdient, gekauft oder zurueckgegeben wurde. Zuletzt
// geoeffnetes Bild, Farbwahl, leere Malstaende und Einstellungen zaehlen nicht.
export function fortschritt(werte) {
  const { ep, gold, felder } = fasseZusammen(werte);
  const frei = [...ladeProfil(werte[PROFIL] ?? null).profil.frei].sort();
  const gemalt = Object.keys(werte).filter(k => k.startsWith(MALSTAND)).sort()
    .map(k => [k, alsMalstand(werte[k])?.bits]).filter(([, bits]) => bits?.includes('1'));
  return JSON.stringify([ep, gold, felder, frei, gemalt]);
}
// Was in einem Stand steckt, zum Vergleichen vor dem Ueberschreiben
export function fasseZusammen(werte) {
  const { profil } = ladeProfil(werte[PROFIL] ?? null);
  const angefangen = Object.keys(werte).filter(k => {
    const bits = k.startsWith(MALSTAND) ? alsMalstand(werte[k])?.bits : null;
    return !!bits && bits.includes('1') && bits.includes('0');
  });
  return {
    level: levelStand(profil.ep).level, ep: profil.ep, gold: profil.gold,
    bilderFertig: Object.keys(profil.fertig).length, bilderAngefangen: angefangen.length, felder: profil.felder
  };
}
