// Bilder kommen als Pakete (Entscheidung 0003, Schema in docs/architektur.md): Verzeichnis und je Paket ein Manifest
// laden, entschluesseln, pruefen und zu einer Bilderliste zusammenfuehren, dazu die Codes zum Oeffnen. Reine Logik
// ohne Seite und Speicher: Wie geholt wird, reicht der Aufrufer herein, hole(pfad, { frisch }) liefert den Inhalt
// einer JSON-Datei, holeBytes(pfad, { frisch }) eine Datei als Uint8Array.
//
// Fehlt ein Paket, ist es kaputt, zu neu oder verschlossen, fehlen nur seine Bilder. Nichts hier wirft deswegen.
// grund: 'netz' (nicht bekommen), 'kaputt' (Inhalt unbrauchbar), 'zuNeu', 'verschlossen' (kein Schluessel da),
// 'schluessel' (keiner passt)
import { FREISCHALTEN, PAKETE } from './werte.js';
import { entpacke, pruefsumme, istSchluessel } from './sicherung.js';

export const VERZEICHNIS = 'pakete/verzeichnis.json';
export const PRIVAT = 'p1';   // das eine verschlossene Paket
export const DATEIEN = ['bild.json', 'foto.jpg', 'gemalt.jpg', 'linien.png'];
const FORMAT = 1;

const istObjekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
const istText = x => typeof x === 'string' && x !== '';
const istKennung = x => typeof x === 'string' && /^[A-Za-z0-9-]+$/.test(x);
const ganz = x => Number.isInteger(x) && x > 0;
const liste = x => Array.isArray(x) ? x : [];

export function inZeit(versprechen, ms) {
  let wecker;
  const zuSpaet = new Promise((_, nein) => { wecker = setTimeout(() => nein(new Error('zu spaet')), ms); });
  return Promise.race([versprechen, zuSpaet]).finally(() => clearTimeout(wecker));
}
async function holeJson(hole, pfad, wartezeit) {
  try { return { daten: await inZeit(hole(pfad, { frisch: true }), wartezeit) }; }
  catch (e) { return { grund: e instanceof SyntaxError ? 'kaputt' : 'netz' }; }
}
const fassung = daten => daten?.format === FORMAT ? null : daten?.format > FORMAT ? 'zuNeu' : 'kaputt';

// { stand, anfang (Ordnernummern oder null), pakete: [{ id, datei, verschlossen }] } oder { grund }
export async function ladeVerzeichnis(hole, wartezeit = PAKETE.wartezeit) {
  const { daten, grund } = await holeJson(hole, VERZEICHNIS, wartezeit);
  const fehler = grund ?? fassung(daten) ?? (Array.isArray(daten.pakete) ? null : 'kaputt');
  if (fehler) return { grund: fehler };
  const anfang = liste(daten.anfang).filter(istKennung).slice(0, FREISCHALTEN.anfangsFrei);
  return {
    stand: istText(daten.stand) ? daten.stand : '',
    anfang: anfang.length ? anfang : null,
    pakete: daten.pakete.filter(p => istKennung(p?.id) && istText(p.datei))
      .map(p => ({ id: p.id, datei: p.datei, verschlossen: p.verschlossen === true }))
  };
}

/* ---------- Schloss ---------- */
const fehler = grund => Object.assign(new Error(grund), { grund });
const oeffner = hex => crypto.subtle.importKey('raw', Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)), 'AES-GCM', false, ['decrypt']);

// Verschluesselte Datei: 1 Byte Fassung (1), 12 Byte IV, AES-GCM samt Pruefteil. schluessel ist ein CryptoKey.
// Wirft mit grund 'schluessel' (passt nicht), 'zuNeu' oder 'kaputt'
export async function entschluessele(schluessel, daten) {
  if (daten.length < 29 || daten[0] !== 1) throw fehler(daten[0] > 1 ? 'zuNeu' : 'kaputt');
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: daten.subarray(1, 13) }, schluessel, daten.subarray(13)));
  } catch (e) { throw fehler(e.name === 'OperationError' ? 'schluessel' : 'kaputt'); }
}

const pruefeManifest = daten => fassung(daten) ?? (Array.isArray(daten.bilder) ? null : 'kaputt');

// { id, manifest } oder { id, grund }. Bei einem verschlossenen Paket dazu verschlossen: true und, wenn es aufgeht,
// hex (der passende Schluessel) und schluessel (CryptoKey). schluessel: ein Hex-Text oder mehrere zum Probieren
export async function ladePaket(eintrag, { hole, holeBytes, schluessel, wartezeit = PAKETE.wartezeit }) {
  const { id } = eintrag;
  if (!eintrag.verschlossen) {
    const { daten, grund } = await holeJson(hole, eintrag.datei, wartezeit);
    const schlecht = grund ?? pruefeManifest(daten);
    return schlecht ? { id, grund: schlecht } : { id, manifest: daten };
  }
  const zu = grund => ({ id, verschlossen: true, grund });
  const hexe = [...new Set([schluessel].flat().filter(istSchluessel))];
  if (!hexe.length) return zu('verschlossen');
  let daten;
  try { daten = await inZeit(holeBytes(eintrag.datei, { frisch: true }), wartezeit); }
  catch (e) { return zu('netz'); }
  let grund;
  for (const hex of hexe) {
    try {
      const key = await oeffner(hex), manifest = JSON.parse(new TextDecoder().decode(await entschluessele(key, daten)));
      const schlecht = pruefeManifest(manifest);
      return schlecht ? zu(schlecht) : { id, verschlossen: true, manifest, hex, schluessel: key };
    } catch (e) {
      grund = e.grund ?? 'kaputt';
      if (grund !== 'schluessel') break;
    }
  }
  return zu(grund);
}

/* ---------- Zusammenfuehren ---------- */
// { bild, dateien } oder null: unbrauchbar, zu neu oder in einem verschlossenen Paket ohne alle Dateien.
// "level" ist fuer spaeter reserviert.
function liesBild(b, verschlossen) {
  if (!istKennung(b?.id) || !istText(b.titel) || !ganz(b.w) || !ganz(b.h) || !ganz(b.felder) || b.format > FORMAT) return null;
  const { dateien, format, level, ...bild } = b;
  const pfade = istObjekt(dateien) ? DATEIEN.filter(d => istText(dateien[d])).map(d => [d, dateien[d]]) : [];
  return verschlossen && pfade.length < DATEIEN.length ? null : { bild, dateien: pfade };
}
const vergleiche = (a, b) => a === b ? 0 : a < b ? -1 : 1;

// teile: Ergebnisse von ladePaket(), in der Reihenfolge des Verzeichnisses. Liefert:
//   bilder      nach schwierigkeit, dann id. Nennen zwei Pakete dasselbe Bild, zaehlt das erste
//   kategorien  [{ id, titel, klappbar, bilder }] nach reihe, gleiche id zusammengelegt
//   texte       { Ordnernummer: Zeile zum Foto }, ungekuerzt
//   quellen     { 'bilder/<id>/<Datei>': { pfad, schluessel (CryptoKey oder null) } } fuer alles, was woanders liegt
export function fuehreZusammen(teile) {
  const bilder = new Map(), quellen = {}, texte = {}, kategorien = new Map();
  for (const { manifest, verschlossen, schluessel = null } of teile) {
    if (!manifest) continue;
    for (const eintrag of manifest.bilder) {
      const b = liesBild(eintrag, verschlossen);
      if (!b || bilder.has(b.bild.id)) continue;
      bilder.set(b.bild.id, b.bild);
      if (istText(b.bild.moment)) texte[b.bild.id] = b.bild.moment;
      for (const [datei, pfad] of b.dateien) quellen[`bilder/${b.bild.id}/${datei}`] = { pfad, schluessel };
    }
    for (const k of liste(manifest.kategorien)) {
      if (!istText(k?.id) || !istText(k.titel) || !Array.isArray(k.bilder)) continue;
      const reihe = Number.isFinite(k.reihe) ? k.reihe : Infinity, kopf = { titel: k.titel, klappbar: k.klappbar === true, reihe };
      const da = kategorien.get(k.id);
      if (!da) kategorien.set(k.id, { id: k.id, ...kopf, bilder: [...k.bilder] });
      else {
        da.bilder.push(...k.bilder);
        if (reihe < da.reihe) Object.assign(da, kopf);
      }
    }
  }
  return {
    bilder: [...bilder.values()].sort((a, b) => (a.schwierigkeit ?? 0) - (b.schwierigkeit ?? 0) || vergleiche(a.id, b.id)),
    kategorien: [...kategorien.values()].sort((a, b) => vergleiche(a.reihe, b.reihe)).map(({ reihe, ...k }) => k),
    texte, quellen
  };
}

// Alles auf einmal: Verzeichnis, dann alle Manifeste gleichzeitig. Liefert das Ergebnis von fuehreZusammen(), dazu
// anfang, stand, probleme: [{ paket, grund }] und verzeichnis und teile fuer spaeteres Nachladen.
// Ohne brauchbares Verzeichnis: keine Bilder, verzeichnis null, ein Problem mit paket null.
// schluessel: { Paket: Hex-Text oder mehrere zum Probieren }
export async function ladePakete({ hole, holeBytes, schluessel = {}, wartezeit = PAKETE.wartezeit }) {
  const verzeichnis = await ladeVerzeichnis(hole, wartezeit);
  if (verzeichnis.grund) return {
    ...fuehreZusammen([]), anfang: null, stand: '', verzeichnis: null, teile: [], probleme: [{ paket: null, grund: verzeichnis.grund }]
  };
  const teile = await Promise.all(verzeichnis.pakete.map(p => ladePaket(p, { hole, holeBytes, schluessel: schluessel[p.id], wartezeit })));
  return {
    ...fuehreZusammen(teile), anfang: verzeichnis.anfang, stand: verzeichnis.stand, verzeichnis, teile,
    probleme: teile.filter(t => t.grund).map(t => ({ paket: t.id, grund: t.grund }))
  };
}

/* ---------- Codes ---------- */
// Was Chat-Apps beim Weiterreichen einfuegen oder umschreiben: Umbrueche, unsichtbare Zeichen, %2E statt Punkt
const dicht = text => String(text ?? '').replace(/%([0-9a-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/[\s\u00ad\u200b-\u200d\u2060]+/g, '');

// Der Code zum Oeffnen: Kennwort, Paket, Schluessel und Pruefsumme, durch Punkte getrennt
export function paketCodeAus(paket, hex) {
  const kopf = `MNZP1.${paket}.${hex}`;
  return `${kopf}.${pruefsumme(kopf)}`;
}

// { paket, hex } oder { grund: 'leer' | 'unlesbar' (kein Paket-Code darin) | 'beschaedigt' | 'zuNeu' }.
// Text drumherum stoert nicht, auch ein ganzer Link geht.
export function liesPaketCode(text) {
  const t = dicht(text);
  if (!t) return { grund: 'leer' };
  if (!/MNZP|#paket=/.test(t)) return { grund: 'unlesbar' };
  for (const [, fassung, paket, hex, summe] of t.matchAll(/MNZP(\d+)\.([a-z0-9-]+)\.([0-9a-f]{32})\.([0-9a-f]{8})/g)) {
    if (pruefsumme(`MNZP${fassung}.${paket}.${hex}`) !== summe) continue;
    return Number(fassung) === 1 ? { paket, hex } : { grund: 'zuNeu' };
  }
  return { grund: 'beschaedigt' };
}

// Steckt ein Link im Text, zaehlt, was hinter der Marke steht. Manche Apps machen aus "+" ein "%2B" oder ein Leerzeichen.
function standCode(text) {
  const marke = '#stand=', ab = text.indexOf(marke);
  let code = ab < 0 ? text : text.slice(ab + marke.length);
  if (ab >= 0) try { code = decodeURIComponent(code); } catch (e) {}
  if (!entpacke(code).grund) return code;
  const mitPlus = code.trim().replaceAll(' ', '+');
  return entpacke(mitPlus).grund ? code : mitPlus;
}

// Was wurde eingefuegt? { art, code }, art ist 'paketCode', 'paketLink', 'standCode', 'standLink' oder 'nichts'.
// code geht an pruefePaket()/oeffnePaket() bzw. pruefeImport()/importiere(). Auch ein halber Code zaehlt zu seiner
// Art, erst das Pruefen sagt dann, dass er unvollstaendig ist. Aendert nichts.
export function erkenne(text) {
  const roh = String(text ?? ''), t = dicht(roh);
  if (t.includes('#paket=')) return { art: 'paketLink', code: roh };
  if (/MNZP\d/.test(t)) return { art: 'paketCode', code: roh };
  if (roh.includes('#stand=')) return { art: 'standLink', code: standCode(roh) };
  if (/MNZ\d+\./.test(t)) return { art: 'standCode', code: standCode(roh) };
  return { art: 'nichts', code: '' };
}
