// Ein Ort, ueber den das Spiel alle Bilddateien laedt (Bilder, Vorschauen, Kroki).
// Wer eine Bilddatei braucht, fragt hier, nie direkt per fetch oder <img src="bilder/...">.
// Im Spiel heissen die Dateien immer bilder/<id>/<Datei>. Liegt eine woanders, sagt das ihr Paket (pakete.js),
// und hier wird uebersetzt und, beim verschlossenen Paket, entschluesselt. Entschluesseltes bleibt nur im Speicher
// der Seite, nichts davon wird auf dem Geraet abgelegt.
import { entschluessele } from './pakete.js';

let quellen = {};   // { Pfad im Spiel: { pfad, schluessel (CryptoKey oder null) } }
export function setzeQuellen(neu) { quellen = neu; }
const adressen = new Map();   // verschluesselte Datei -> Versprechen auf ihre blob:-Adresse, je Datei eine je Sitzung
const ARTEN = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const quelle = pfad => Object.hasOwn(quellen, pfad) ? quellen[pfad] : null;

async function antwort(pfad, frisch) {
  const a = await fetch(pfad, frisch ? { cache: 'no-cache' } : undefined);
  if (!a.ok) throw new Error(`${pfad}: ${a.status}`);
  return a;
}

// Eine Datei als Uint8Array
export async function bytes(pfad, { frisch = false } = {}) {
  return new Uint8Array(await (await antwort(pfad, frisch)).arrayBuffer());
}
const klartext = async q => entschluessele(q.schluessel, await bytes(q.pfad));

// Adresse fuer <img src>, CSS-Hintergrund oder new Image(): await url('bilder/008/gemalt.jpg')
// Daten-Adressen (das Vorschaubild des Malstands) kommen unveraendert zurueck.
export async function url(pfad) {
  const q = quelle(pfad);
  if (!q?.schluessel) return q?.pfad ?? pfad;
  let adresse = adressen.get(q.pfad);
  if (!adresse) {
    adresse = klartext(q).then(inhalt => URL.createObjectURL(new Blob([inhalt], { type: ARTEN[pfad.split('.').pop()] })));
    adressen.set(q.pfad, adresse);
    adresse.catch(() => adressen.delete(q.pfad));   // beim naechsten Mal neu versuchen
  }
  return adresse;
}

// Inhalt einer JSON-Datei: await json('bilder/008/bild.json'). frisch: beim Server nachfragen statt aus dem
// Zwischenspeicher des Browsers (Verzeichnis und Manifeste)
export async function json(pfad, { frisch = false } = {}) {
  const q = quelle(pfad);
  if (q?.schluessel) return JSON.parse(new TextDecoder().decode(await klartext(q)));
  return (await antwort(q?.pfad ?? pfad, frisch)).json();
}
