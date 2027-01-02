// Regeln fuer EP, Serie, Level, Level-Gold, Titel, Etappen, Achievements, Quests, Gold, Freischalten, Umtausch und Kategorien sowie das Profil.
// Reine Funktionen: kein Zugriff auf Seite oder Speicher. Zufall und Datum werden hineingereicht.
import {
  EP, SERIE, LEVEL, ACHIEVEMENTS, QUESTS, FREISCHALTEN, ERSTES_BILD, RAND, POWERUPS, GLUEHWUERMCHEN, EIMER,
  KROKI_MALT, GOLDTOPF, UMTAUSCH, KATEGORIEN, MOMENT, LEVEL_LOHN, TITEL, ETAPPEN, ERFOLG_GRUPPEN
} from './werte.js';

export function serienBonus(serie) {
  let bonus = 0;
  for (const stufe of SERIE.bonus) if (serie >= stufe.ab) bonus = stufe.ep;
  return bonus;
}
// art: 'druck', 'palette' oder 'wisch'. serie zaehlt das gerade gemalte Feld mit.
export const epFuerFeld = (art, serie) => EP.feld[art] + serienBonus(serie);

/* ---------- Power-ups ---------- */
// lage: { offen (Felder im Bild), offenFarbe (offene der gewaehlten Farbe), malbar (Felder, die ein Helfer malen darf) }
const BEDINGUNG = {
  stern: () => true,
  gluehwuermchen: lage => lage.offenFarbe >= GLUEHWUERMCHEN.mindestens,
  eimer: lage => lage.offenFarbe >= EIMER.mindestens,
  kroki: lage => lage.malbar >= KROKI_MALT.mindestens,
  goldtopf: lage => lage.offen >= GOLDTOPF.restFelder
};
// Welches Power-up kommt? letzte: die zuletzt erschienenen, das juengste hinten. neu: auf diesem Geraet noch nie
// erschienene. Gelost wird nach Gewicht. null, wenn keines passt.
export function waehlePowerup({ lage, letzte = [], neu = [] }, zufall) {
  const passend = Object.keys(POWERUPS.gewicht).filter(art => POWERUPS.gewicht[art] > 0 && BEDINGUNG[art](lage));   // Gewicht 0: erscheint nie
  const ohne = anzahl => passend.filter(art => !letzte.slice(-anzahl).includes(art));
  let wahl = ohne(POWERUPS.nichtDieLetzten);
  if (!wahl.length) wahl = ohne(1);
  const nie = wahl.filter(art => neu.includes(art));
  if (POWERUPS.neueZuerst && nie.length) wahl = nie;
  if (!wahl.length) return null;
  let rest = zufall() * wahl.reduce((summe, art) => summe + POWERUPS.gewicht[art], 0);
  return wahl.find(art => (rest -= POWERUPS.gewicht[art]) < 0) ?? wahl.at(-1);
}
// Nach einem getippten Feld: erscheint jetzt ein Power-up, und welches? Sonst null.
// aktiv: eines ist zu sehen oder wirkt. getippt: Felder dieser Sitzung. seitEnde: seit dem Ende des letzten.
export function losePowerup({ aktiv, getippt, seitEnde, lage, letzte, neu }, zufall) {
  if (aktiv || lage.offen < POWERUPS.restFelder || getippt < POWERUPS.abFeldern || seitEnde < POWERUPS.abstand) return null;
  return zufall() < POWERUPS.chance ? waehlePowerup({ lage, letzte, neu }, zufall) : null;
}

// Muenzen, die der Goldtopf noch hergibt, wenn er "anzahl" ausschuetten will und "bisher" schon gegeben hat
export const topfMuenzen = (bisher, anzahl) => Math.max(0, Math.min(anzahl, GOLDTOPF.muenzenHoechstens - bisher));
// Je gemaltem Feld waehrend des Goldtopfs: 0 oder 1 Muenze
export const topfFeld = (bisher, zufall) => zufall() < GOLDTOPF.muenzChance ? topfMuenzen(bisher, 1) : 0;

export function levelStand(ep) {
  let level = 1, rest = ep, bedarf = LEVEL.grund;
  while (rest >= bedarf) { rest -= bedarf; bedarf += LEVEL.zuwachs; level++; }
  return { level, imLevel: rest, bedarf, bisNaechstes: bedarf - rest };
}

/* ---------- Belohnung je Level und Titel ---------- */
// Nur ganze Titel-Stufen zaehlen: 0 unter Level 5, 1 ab Level 5, 2 ab Level 10
const titelStufe = level => Math.floor(level / LEVEL_LOHN.titelAlle);
// Der Titel ergibt sich allein aus dem Level, null: noch keiner
export function titelFuer(level) {
  const stufe = titelStufe(level);
  if (!(stufe >= 1)) return null;
  if (stufe <= TITEL.liste.length) return TITEL.liste[stufe - 1];
  const k = stufe - TITEL.liste.length - 1, runde = Math.floor(k / TITEL.folge.length) + 1;
  return `${TITEL.vorsatz} ${TITEL.folge[k % TITEL.folge.length]}${runde > 1 ? ' ' + runde : ''}`;
}
export function naechsterTitel(level) {
  const ab = (titelStufe(level) + 1) * LEVEL_LOHN.titelAlle;
  return { level: ab, titel: titelFuer(ab) };
}
// Der Titel, der beim Aufstieg von "vorher" auf "level" dazugekommen ist, sonst null
export const neuerTitel = (vorher, level) => titelStufe(level) > titelStufe(vorher) ? titelFuer(level) : null;
export const goldFuerLevel = level => LEVEL_LOHN.gold + Math.floor(level / LEVEL_LOHN.plusJe)
  + (level % LEVEL_LOHN.titelAlle === 0 ? LEVEL_LOHN.titelGold : 0);
// Zahlt das Gold fuer alle Level ueber profil.levelGold, dem hoechsten schon bezahlten. Fehlt levelGold (neues Profil
// oder Stand von davor), gibt es stattdessen einmal die gedeckelte Anrechnung und, wenn sie etwas bringt, die
// Meldung dazu (profil.nachzahlung). levelGold sinkt nie. Liefert { profil, gold }.
export function bezahleLevel(profil) {
  const { level } = levelStand(profil.ep);
  if (profil.levelGold === undefined) {
    const gold = Math.min(LEVEL_LOHN.rueckHoechstens, LEVEL_LOHN.rueckJeLevel * (level - 1));
    const meldung = gold ? { nachzahlung: { level, gold } } : {};
    return { gold, profil: { ...profil, gold: profil.gold + gold, levelGold: level, ...meldung } };
  }
  if (level <= profil.levelGold) return { gold: 0, profil };
  let gold = 0;
  for (let n = profil.levelGold + 1; n <= level; n++) gold += goldFuerLevel(n);
  return { gold, profil: { ...profil, gold: profil.gold + gold, levelGold: level } };
}

/* ---------- Kleine Etappen ---------- */
export const etappenStufe = (gemalt, felder) =>
  felder > 0 ? Math.min(ETAPPEN.anzahl, Math.max(0, Math.floor(gemalt * (ETAPPEN.anzahl + 1) / felder))) : 0;
// Nach einem gemalten Feld. profil.etappen merkt sich je Bild die hoechste bezahlte Stufe. etappe: null oder
// { muenzen }, wenn es funkeln soll; muenzen ist 0, wenn diese Stufe schon frueher bezahlt wurde.
export function zaehleEtappe(profil, id, gemalt, felder) {
  const stufe = etappenStufe(gemalt, felder), bezahlt = profil.etappen?.[id] ?? 0;
  const muenzen = Math.max(0, stufe - bezahlt) * ETAPPEN.muenzen;
  const etappe = muenzen || stufe > etappenStufe(gemalt - 1, felder) ? { muenzen } : null;
  if (!muenzen) return { profil, etappe };
  return { etappe, profil: { ...profil, gold: profil.gold + muenzen * GOLDTOPF.goldJeMuenze, etappen: { ...profil.etappen, [id]: stufe } } };
}
// Beim Laden: je Bild die Etappe auf mindestens die Stufe des Malstands heben, ohne Muenzen, fuer schon Gemaltes
// gibt es nichts nachtraeglich. Ein Stand von vor den Etappen bekommt dazu seine fertigen Bilder mit allen Stufen.
// Das geschieht bei jedem Laden: Ein Bild, dessen Paket beim ersten Mal fehlte, zahlt sonst spaeter alte Etappen aus.
// bilder: [{ id, gemalt, felder }]
export function fuelleEtappen(profil, bilder) {
  const alt = profil.etappen ?? Object.fromEntries(Object.keys(profil.fertig).map(id => [id, ETAPPEN.anzahl]));
  const hoeher = bilder.map(b => [b.id, etappenStufe(b.gemalt, b.felder)]).filter(([id, stufe]) => stufe > (alt[id] ?? 0));
  if (profil.etappen && !hoeher.length) return profil;
  return { ...profil, etappen: { ...alt, ...Object.fromEntries(hoeher) } };
}

/* ---------- Profil ueber alle Bilder ---------- */
const ZAEHLER = ['ep', 'felder', 'palettenFelder', 'laengsteSerie', 'farbenFertig', 'bilderFertig', 'sterne', 'gold'];
const HOECHSTENS = 1e9;   // ein verfaelschter Riesenwert soll die Level-Rechnung nicht aufhalten

const istObjekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
const zahl = x => Number.isFinite(x) && x > 0 ? Math.min(HOECHSTENS, Math.floor(x)) : 0;

export const neuesProfil = (zufall = Math.random) => fuelleQuests({
  v: 2, ...Object.fromEntries(ZAEHLER.map(k => [k, 0])), achievements: {}, frei: [], fertig: {}, bezahlt: {}, quests: [], zuletzt: null
}, zufall);

// text ist der gespeicherte Inhalt oder null. neu: Es gab kein brauchbares Profil.
// Ein Profil der Fassung 1 wird ohne Verlust uebernommen. Damals gab es nur ERSTES_BILD:
// Wer gemalt hat, behaelt es frei, und ein schon fertiges Bild bekommt das Datum heute.
export function ladeProfil(text, { zufall = Math.random, heute = new Date().toISOString() } = {}) {
  let roh = null;
  try { roh = JSON.parse(text); } catch (e) {}
  if (!istObjekt(roh)) return { profil: neuesProfil(zufall), neu: true };
  const profil = { ...neuesProfil(zufall), ...roh, v: 2 };
  for (const k of ZAEHLER) profil[k] = zahl(profil[k]);
  profil.achievements = istObjekt(roh.achievements) ? { ...roh.achievements } : {};
  profil.frei = Array.isArray(roh.frei) ? [...new Set(roh.frei.filter(id => typeof id === 'string'))] : [];
  profil.fertig = istObjekt(roh.fertig) ? Object.fromEntries(Object.entries(roh.fertig).filter(([, d]) => typeof d === 'string')) : {};
  profil.zuletzt = typeof roh.zuletzt === 'string' ? roh.zuletzt : null;
  const anfang = Array.isArray(roh.anfang) ? roh.anfang.filter(id => typeof id === 'string') : [];
  if (anfang.length) profil.anfang = anfang; else delete profil.anfang;
  if (!(roh.v >= 2)) {
    if (profil.felder) profil.frei = [ERSTES_BILD];
    if (profil.bilderFertig) profil.fertig = { [ERSTES_BILD]: heute };
  }
  // Nur ganze Gold-Betraege zu freien Bildern, alles andere koennte beim Umtausch Gold erzeugen
  profil.bezahlt = istObjekt(roh.bezahlt) ? Object.fromEntries(Object.entries(roh.bezahlt)
    .filter(([id, gold]) => profil.frei.includes(id) && Number.isInteger(gold) && gold > 0 && gold <= HOECHSTENS)) : {};
  pruefeBelohnungen(profil);
  return { profil: fuelleQuests(profil, zufall), neu: false };
}

// levelGold, etappen und nachzahlung duerfen fehlen. Bei Unbrauchbarem im Zweifel nichts zahlen, nie doppelt.
function pruefeBelohnungen(profil) {
  const ganz = x => Number.isInteger(x) && x >= 1 && x <= HOECHSTENS;
  if ('levelGold' in profil && !ganz(profil.levelGold)) profil.levelGold = levelStand(profil.ep).level;
  if (istObjekt(profil.etappen))
    profil.etappen = Object.fromEntries(Object.entries(profil.etappen).map(([id, stufe]) =>
      [id, Number.isInteger(stufe) && stufe >= 0 && stufe <= ETAPPEN.anzahl ? stufe : ETAPPEN.anzahl]));
  else delete profil.etappen;   // wird aus den Malstaenden neu gefuellt, ohne Muenzen
  const n = profil.nachzahlung;
  if (istObjekt(n) && ganz(n.level) && ganz(n.gold)) profil.nachzahlung = { level: n.level, gold: n.gold };
  else delete profil.nachzahlung;
}

/* ---------- Quests ---------- */
const alleQuests = [QUESTS.gross, ...QUESTS.vorrat];
const questArt = id => alleQuests.find(q => q.id === id);
// Die grosse Quest zaehlt ueber das Ziel hinaus: Jedes fertige Bild bringt seine Belohnung, auch vor dem Abholen.
// Die kleinen enden am Ziel.
const hoechstStand = id => id === QUESTS.gross.id ? Infinity : questArt(id).ziel;
// Wie oft die Belohnung beim Abholen faellig ist, mindestens einmal (so zeigt sie auch die offene Quest)
const wieOft = q => Math.max(1, Math.floor(q.stand / questArt(q.id).ziel));
const belohnung = q => {
  const { ep, gold } = questArt(q.id);
  return { ep: ep * wieOft(q), gold: gold * wieOft(q) };
};

// Naechste kleine Quest: keine, die schon laeuft, und nicht die gerade abgeholte
export function waehleQuest(aktiv, gerade, zufall) {
  const moeglich = QUESTS.vorrat.filter(q => q.id !== gerade && !aktiv.includes(q.id));
  return moeglich[Math.min(moeglich.length - 1, Math.floor(zufall() * moeglich.length))].id;
}
// Genau eine grosse und zwei verschiedene kleine. Gespeichert werden nur Kennung und Stand.
function fuelleQuests(profil, zufall) {
  const alt = (Array.isArray(profil.quests) ? profil.quests : []).filter(istObjekt);
  const sauber = q => ({ id: q.id, stand: Math.min(hoechstStand(q.id), zahl(q.stand)), ...(zahl(q.lauf) ? { lauf: zahl(q.lauf) } : {}) });
  const gross = sauber(alt.find(q => q.id === QUESTS.gross.id) ?? { id: QUESTS.gross.id });
  const klein = [];
  for (const q of alt)
    if (klein.length < QUESTS.kleine && QUESTS.vorrat.some(v => v.id === q.id) && !klein.some(k => k.id === q.id)) klein.push(sauber(q));
  while (klein.length < QUESTS.kleine) klein.push({ id: waehleQuest(klein.map(q => q.id), null, zufall), stand: 0 });
  return { ...profil, quests: [gross, ...klein] };
}

// Wie weit ein Ereignis eine Quest bringt. ereignis: { art: 'stern' } (ein Power-up wurde angetippt),
// { art: 'geschenk', anteilVorher, anteil } (ein Power-up hat ein Feld gemalt) oder
// { art: 'feld', wahl, serie, farbeFertig, bildFertig, anteilVorher, anteil }
function weiter(q, art, e) {
  if (art.wert === 'stern') return e.art === 'stern' ? { stand: q.stand + 1 } : null;
  const halb = art.wert === 'halb' && e.anteilVorher < art.anteil && e.anteil >= art.anteil;
  // Geschenkte Felder zaehlen fuer das Bild, nicht fuer das eigene Malen
  if (e.art === 'geschenk') return halb ? { stand: q.stand + 1 } : null;
  if (e.art !== 'feld') return null;
  if (art.wert === 'serie') {   // nur die Felder in Folge, die seit Beginn der Quest gemalt wurden
    const lauf = Math.min(e.serie, (q.lauf ?? 0) + 1);
    return { lauf, stand: Math.max(q.stand, lauf) };
  }
  const zaehlt = {
    felder: true,
    farben: e.farbeFertig,
    palette: e.wahl === 'palette',
    halb,
    bild: e.bildFertig
  }[art.wert];
  return zaehlt ? { stand: q.stand + 1 } : null;
}
// bereit: Kennungen der Quests, die durch dieses Ereignis etwas Neues zum Abholen haben
export function questEreignis(profil, ereignis) {
  const bereit = [];
  const quests = profil.quests.map(q => {
    const art = questArt(q.id), hoechstens = hoechstStand(q.id), neu = q.stand < hoechstens && weiter(q, art, ereignis);
    if (!neu) return q;
    if (neu.stand >= art.ziel) bereit.push(q.id);
    return { ...q, ...neu, stand: Math.min(hoechstens, neu.stand) };
  });
  return { profil: { ...profil, quests }, bereit };
}
// stand endet in der Anzeige beim Ziel, ep und gold sind das, was es beim Abholen gibt
export const questAnsicht = profil => profil.quests.map(q => {
  const { text, ziel } = questArt(q.id);
  return { id: q.id, gross: q.id === QUESTS.gross.id, text, ziel, stand: Math.min(ziel, q.stand), ...belohnung(q), abholbereit: q.stand >= ziel };
});
// Belohnung einer abholbereiten Quest, an ihre Stelle rueckt eine neue. null, wenn es nichts abzuholen gibt.
export function holeQuestAb(profil, id, zufall = Math.random) {
  const q = profil.quests.find(q => q.id === id), art = q && questArt(id);
  if (!q || q.stand < art.ziel) return null;
  const naechste = id === QUESTS.gross.id ? id : waehleQuest(profil.quests.map(x => x.id), id, zufall);
  const { ep, gold } = belohnung(q);
  return {
    ep, gold,
    profil: {
      ...profil, ep: profil.ep + ep, gold: profil.gold + gold,
      quests: profil.quests.map(x => x === q ? { id: naechste, stand: 0 } : x)
    }
  };
}

/* ---------- Freischalten ---------- */
// Die Anfangsbilder werden einmal festgelegt (profil.anfang) und bleiben frei, auch wenn sich spaeter die
// Reihenfolge der Liste aendert. ids: alle Bilder, das leichteste zuerst.
export function verankere(profil, ids) {
  const anfang = ids.slice(0, FREISCHALTEN.anfangsFrei);
  if (profil.anfang || !anfang.length) return profil;
  return { ...profil, anfang, frei: [...new Set([...profil.frei, ...anfang])] };
}
// Platz, nach dem sich der Preis richtet: Die Anfangsbilder zaehlen vorweg, die uebrigen folgen wie in der Liste
export function preisRang(profil, ids, id) {
  if (!profil.anfang) return ids.indexOf(id);
  const platz = ids.filter(x => !profil.anfang.includes(x)).indexOf(id);
  return platz < 0 ? 0 : FREISCHALTEN.anfangsFrei + platz;
}
// rang: Platz nach preisRang, 0 ist das leichteste
export const preisFuer = rang => rang < FREISCHALTEN.anfangsFrei ? 0 : FREISCHALTEN.preis + FREISCHALTEN.zuschlag * (rang - FREISCHALTEN.anfangsFrei);
export const istFrei = (profil, id, rang) =>
  (profil.anfang ? profil.anfang.includes(id) : rang < FREISCHALTEN.anfangsFrei) || profil.frei.includes(id) || id in profil.fertig;
// null, wenn das Bild schon frei ist oder das Gold nicht reicht. bezahlt merkt sich den Preis fuer den Umtausch.
export function schalteFrei(profil, id, rang) {
  const preis = preisFuer(rang);
  if (istFrei(profil, id, rang) || profil.gold < preis) return null;
  const bezahlt = preis ? { ...profil.bezahlt, [id]: preis } : profil.bezahlt;
  return { ...profil, gold: profil.gold - preis, frei: [...profil.frei, id], bezahlt };
}
// Wer in einem Bild gemalt hat, behaelt es frei. Ein vollstaendiges Bild bekommt sein erstes Fertig-Datum.
export function uebernehmeStand(profil, id, gemalt, felder, heute) {
  const frei = !gemalt || profil.frei.includes(id), fertig = gemalt < felder || !gemalt || id in profil.fertig;
  if (frei && fertig) return profil;
  return {
    ...profil,
    frei: frei ? profil.frei : [...profil.frei, id],
    fertig: fertig ? profil.fertig : { ...profil.fertig, [id]: heute }
  };
}

/* ---------- Umtausch ---------- */
// So viel Gold gibt es fuer die Rueckgabe, 0: Das Bild laesst sich nicht zurueckgeben. Zurueck geht nur, was fuer
// dieses Bild bezahlt wurde: kein Anfangsbild, nie fertig gewesen und kaum gemalt.
export function erstattung(profil, id, gemalt, felder) {
  const geht = profil.frei.includes(id) && !(id in profil.fertig) && !profil.anfang?.includes(id)
    && gemalt / felder < UMTAUSCH.hoechstens;
  return geht ? profil.bezahlt?.[id] ?? 0 : 0;
}
// null, wenn es nichts zurueckzugeben gibt. EP, Erfolge, Quests und Zaehler bleiben, wie sie sind.
export function gibZurueck(profil, id, gemalt, felder) {
  const gold = erstattung(profil, id, gemalt, felder);
  if (!gold) return null;
  const { [id]: weg, ...bezahlt } = profil.bezahlt;
  return {
    ...profil, gold: profil.gold + gold, bezahlt, frei: profil.frei.filter(x => x !== id),
    zuletzt: profil.zuletzt === id ? null : profil.zuletzt
  };
}

/* ---------- Kategorien ---------- */
const istText = x => typeof x === 'string' && x.trim() !== '';

// daten: Inhalt von bilder/kategorien.json oder null. ids: alle Bilder in der Reihenfolge der Anzeige.
// Liefert die Kategorien samt ihren Bildern, je Bild seine Kategorie und die Zeile zum Foto, wenn es eine gibt.
// Unbrauchbares wird uebergangen: Jedes Bild steht in genau einer Kategorie, im Zweifel in der Sammel-Kategorie.
export function ordneKategorien(daten, ids) {
  const sammel = KATEGORIEN.weitere, vergeben = new Set([sammel.id]);
  const kategorien = [], kategorieVon = {}, momente = {};
  function nimm({ id, titel, klappbar }, bilder) {
    if (!bilder.length) return;
    for (const b of bilder) kategorieVon[b] = id;
    kategorien.push({ id, titel, klappbar: klappbar === true, bilder });
  }
  for (const k of Array.isArray(daten?.kategorien) ? daten.kategorien : []) {
    if (!istText(k?.id) || !istText(k.titel) || !Array.isArray(k.bilder) || vergeben.has(k.id)) continue;
    vergeben.add(k.id);
    nimm(k, ids.filter(b => k.bilder.includes(b) && !(b in kategorieVon)));
  }
  nimm(sammel, ids.filter(b => !(b in kategorieVon)));
  const texte = istObjekt(daten?.texte) ? daten.texte : {};
  for (const id of ids) {
    if (!istText(texte[id])) continue;
    const zeile = texte[id].replace(/[\r\n\u2028\u2029]+/g, ' ').trim();
    momente[id] = Array.from(zeile).slice(0, MOMENT.hoechstens).join('');   // Array.from trennt kein Emoji
  }
  return { kategorien, kategorieVon, momente };
}

/* ---------- Gemalte Felder ---------- */
// Randfarbe eines gemalten Feldes: dunklerer Ton der eigenen Farbe, bei sehr dunklen Farben ein hellerer
export function randFarbe(hex) {
  const v = parseInt(hex.slice(1), 16), rgb = [v >> 16, v >> 8 & 255, v & 255];
  const hell = (.299 * rgb[0] + .587 * rgb[1] + .114 * rgb[2]) / 255;
  const ton = x => hell < RAND.dunkelAb ? x + (255 - x) * RAND.heller : x * (1 - RAND.dunkler);
  return '#' + rgb.map(x => Math.round(ton(x)).toString(16).padStart(2, '0')).join('');
}

// Ein Feld wurde gemalt. Liefert das neue Profil, die EP des Felds und die Zusatz-EP.
// faktor (Goldtopf) vervielfacht nur die EP des Felds, muenzen bringen Gold.
export function feldGemalt(profil, { art, serie, farbeFertig = false, bildFertig = false, faktor = 1, muenzen = 0 }) {
  const ep = epFuerFeld(art, serie) * faktor;
  const bonus = (farbeFertig ? EP.farbeFertig : 0) + (bildFertig ? EP.bildFertig : 0);
  return {
    ep, bonus,
    profil: {
      ...profil,
      ep: profil.ep + ep + bonus,
      gold: profil.gold + muenzen * GOLDTOPF.goldJeMuenze,
      felder: profil.felder + 1,
      palettenFelder: profil.palettenFelder + (art === 'palette' ? 1 : 0),
      laengsteSerie: Math.max(profil.laengsteSerie, serie),
      farbenFertig: profil.farbenFertig + (farbeFertig ? 1 : 0),
      bilderFertig: profil.bilderFertig + (bildFertig ? 1 : 0)
    }
  };
}

// Muenzen ohne gemaltes Feld (die ersten aus dem Goldtopf)
export const mitMuenzen = (profil, muenzen) => ({ ...profil, gold: profil.gold + muenzen * GOLDTOPF.goldJeMuenze });

// Ein Power-up hat ein Feld gemalt: nur EP. Serie, Feldzahlen und fertige Farben bleiben, wie sie sind.
export function feldGeschenkt(profil) {
  return { ep: EP.geschenk, profil: { ...profil, ep: profil.ep + EP.geschenk } };
}

// Schon gemalte Felder anrechnen, wenn es noch kein Profil gab
export function rueckwirkend(profil, { felder, farbenFertig, bildFertig }) {
  return {
    ...profil,
    ep: profil.ep + felder * EP.rueckwirkend,
    felder: profil.felder + felder,
    farbenFertig: profil.farbenFertig + farbenFertig,
    bilderFertig: profil.bilderFertig + (bildFertig ? 1 : 0)
  };
}

/* ---------- Achievements ---------- */
// Alle, deren Schwelle erreicht ist und die noch nicht im Profil stehen
export function neueAchievements(profil, bildAnteil) {
  const stand = { ...profil, bildAnteil };
  return ACHIEVEMENTS.filter(a => !profil.achievements[a.id] && stand[a.wert] >= a.ab);
}
// Erfolge in Gruppen fuer die Uebersicht. oben ist die naechste offene Stufe (ist alles erreicht, die hoechste) und
// stand, wie weit sie ist. uebrige: die erreichten, hoechste zuerst, danach die spaeteren offenen
export function gruppiereErfolge(profil, bildAnteil = 0) {
  const zaehler = { ...profil, bildAnteil };
  return ERFOLG_GRUPPEN.map(({ id, titel, werte }) => {
    const stufen = werte.flatMap(wert => ACHIEVEMENTS.filter(a => a.wert === wert).sort((a, b) => a.ab - b.ab));
    const erreicht = stufen.filter(a => profil.achievements[a.id]).reverse();
    const offen = stufen.filter(a => !profil.achievements[a.id]);
    const oben = offen[0] ?? erreicht[0];
    return {
      id, titel, erreicht: erreicht.length, gesamt: stufen.length, alles: !offen.length, oben,
      stand: Math.min(oben.ab, zaehler[oben.wert]), uebrige: [...erreicht, ...offen].filter(a => a !== oben)
    };
  });
}
// datum als ISO-Zeichenkette
export const trageEin = (profil, liste, datum) =>
  ({ ...profil, achievements: { ...profil.achievements, ...Object.fromEntries(liste.map(a => [a.id, datum])) } });
