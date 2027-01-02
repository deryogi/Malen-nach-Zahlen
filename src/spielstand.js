// Spielstand ueber alle Bilder: haelt Profil und Bilderliste und speichert beides. Die Regeln selbst stehen in regeln.js.
// Diese Datei kennt keine Seite: Anzeigen melden sich mit beiAenderung() an und fragen den Stand ab.
//
// Anlegen:  const spielstand = erzeugeSpielstand({ speicher: localStorage, navigiere });
//           await spielstand.starte();        // laedt die Bilder-Pakete und das Profil, einmal vorab
//
// Die Bilder kommen aus den Paketen (pakete.js). Ohne Verzeichnis (aeltere Seite) gelten wie frueher index.json und
// kategorien.json (darf fehlen). Welche Bilder es gerade gibt, aendert am Profil nichts: Fehlt eines, bleiben frei,
// fertig, bezahlt, etappen, zuletzt und Malstand, wie sie sind, bis es wieder da ist.
//
// Das Foto-Paket ist verschlossen. Sein Schluessel liegt je Geraet unter mnz-schluessel und wird erst gemerkt, wenn er
// das Paket wirklich oeffnet. Bis dahin (aus einem Code eingelesen) wartet er unter mnz-schluessel-neu.
//
// Fuer die Screens:
//   bilder()          Bilder, die es gerade gibt, nach Schwierigkeit: { id, titel, rang (0 = leichtestes), preis (0 bei den drei
//                     Anfangsbildern), fehlt (so viel Gold fehlt), frei, gemalt, felder, anteil (0 bis 1),
//                     fertig (ISO-Datum der ersten Fertigstellung oder null), w, h, farben, schwierigkeit,
//                     kategorie (Kennung aus kategorien()), moment (Zeile zum Foto als reiner Text oder ''),
//                     rueckgabe (laesst sich zurueckgeben), erstattung (so viel Gold gibt es dann, sonst 0) }
//   kategorien()      [{ id, titel, klappbar, bilder: [Bild-Kennungen] }] in der Reihenfolge der Pakete, je
//                     Kategorie in der Reihenfolge von bilder(). Ohne brauchbare Angaben nur die Sammel-Kategorie
//                     'weitere', die sonst am Ende die Bilder ohne Eintrag sammelt. Leere Kategorien fehlen
//   stand()           { gold, level, ep (gesamt), imLevel, bedarf, bisNaechstes, felder, laengsteSerie,
//                     titel (null unter Level 5), naechsterTitel: { level, titel } }
//   quests()          die drei aktiven Quests: { id, gross, text, ziel, stand, ep, gold, abholbereit }
//   holeQuestAb(id)   Belohnung abholen: { ep, gold, level (neues Level oder null), levelLohn, titel }, sonst null.
//                     levelLohn: Gold fuer den Aufstieg (sonst 0), schon gutgeschrieben und nicht in gold enthalten.
//                     titel: dabei neu erreichter Titel oder null
//   nachzahlung()     { level, titel (null unter Level 5), gold } oder null: Einmalig wurde Gold fuer schon erreichte
//                     Level gutgeschrieben, und die Meldung dazu ist noch nicht bestaetigt
//   bestaetigeNachzahlung()  die Meldung wurde angetippt: true, sie kommt nicht wieder
//   schalteFrei(id)   Bild mit Gold freischalten: true, wenn es geklappt hat
//   gibZurueck(id)    gekauftes, kaum gemaltes Bild umtauschen (rueckgabe): Gold zurueck, Bild wieder gesperrt, sein
//                     Malstand geloescht. true oder false (dann ist nichts veraendert). Nur rufen, wenn das Bild
//                     nicht zum Malen offen ist, und vorher nachfragen
//   oeffne(id)        freies Bild zum Malen oeffnen: false, wenn es gesperrt oder unbekannt ist
//   zuletzt()         Kennung des zuletzt geoeffneten Bildes oder null, auch wenn es das Bild gerade nicht gibt
//   beiAenderung(fn)  fn nach jeder Aenderung rufen (auch nach jedem gemalten Feld), liefert die Abmelde-Funktion
//
// Fuer die Pakete (ein Eingabefeld fuer alles):
//   erkenne(text)     { art, code }: 'paketCode', 'paketLink', 'standCode', 'standLink' oder 'nichts'. code geht an
//                     pruefePaket()/oeffnePaket() bzw. pruefeImport()/importiere(). Aendert nichts
//   await pruefePaket(text)  aendert nichts: { ok: true, schonOffen, titel: [Kategorien], bilder: Anzahl } oder
//                     { ok: false, grund }, grund ist 'leer', 'unlesbar' (kein Paket-Code darin), 'beschaedigt'
//                     (unvollstaendig), 'falsch' (passt nicht), 'netz' (kein Netz oder Paket fehlt) oder 'zuNeu'
//   await oeffnePaket(text)  dasselbe, dazu lage: 'geoeffnet', 'schonOffen' oder der grund. Bei 'geoeffnet' ist der
//                     Schluessel gemerkt, die Bilder sind da und beiAenderung wurde gerufen, ohne Neuladen. Scheitert
//                     es, bleibt alles, wie es war, auch ein alter Schluessel
//   paketHinweis()    null oder warum ein verschlossenes Paket nicht offen ist ('verschlossen', 'schluessel' (der
//                     gemerkte passt nicht mehr), 'netz', 'kaputt', 'zuNeu'). null auch, wenn dem Profil nichts fehlt
//   paketDa()         true, wenn diese Seite ein verschlossenes Paket hat
//   paketCode()       der Code zum gemerkten Schluessel zum Kopieren, sonst null
//   await neueInhalte()  false, 'da' (seit dem letzten Besuch dazugekommen oder geaendert, schon geladen) oder
//                     'neuLaden' (erst nach dem Neuladen zu sehen). Fragt hoechstens alle PAKETE.nachsehen beim Server
//   bestaetigeInhalte()  die Meldung 'da' wurde gesehen
//
// Fuer das Speichern (mehrere Tabs, voller Speicher):
//   pruefe()              true, wenn ein anderer Tab inzwischen gespeichert hat: Dieser Stand ist dann veraltet
//                         und wird nicht mehr geschrieben. Auch true, solange gesperrt() gilt
//   neuLaden()            alles Eigene verwerfen und den Stand neu aus dem Speicher lesen, hebt die Sperre auf
//   beiVeraltet(fn)       fn rufen, sobald der Stand veraltet ist. fn darf erst spaeter neuLaden() rufen
//   beiSpeicherfehler(fn) fn rufen, wenn zum ersten Mal nicht geschrieben werden konnte
//
// Fuer das Malen:
//   profil()                          das ganze Profil (nur lesen)
//   merkeBild(id, kennung)            kennung aus der geladenen bild.json, merkt das Bild als zuletzt geoeffnet
//   malstand(kennung)                 { bits, sel } oder null
//   speichereMalstand(kennung, stand) unter mnz-proto-<kennung>
//   feldGemalt({ bild, wahl, serie, farbeFertig, bildFertig, gemalt, felder, faktor, muenzen })
//                                     faktor und muenzen nur waehrend des Goldtopfs:
//                                     { ep, bonus, level (neues Level oder null), levelLohn, titel, etappe,
//                                     erfolge, quests (neu abholbereit) }. levelLohn und titel wie bei holeQuestAb,
//                                     etappe: null oder { muenzen }, dann funkelt der Fortschrittsbalken
//   feldGeschenkt({ bild, gemalt, felder })
//                                     ein Power-up hat gemalt: { ep, level, levelLohn, titel, etappe, erfolge, quests }
//   sternGesammelt()                  angetippter Stern: { erfolge, quests }
//   powerupGesammelt(muenzen)         jedes andere angetippte Power-up, der Goldtopf mit seinen ersten Muenzen: { erfolge, quests }
//   pruefeErfolge(bildAnteil)         neu erreichte Achievements, traegt sie ein
//   schnappschuss()                   was nicht in den Speicher ging, fuer das Nachladen der Seite (vorrat)
//
// Fuer die Vorschaubilder des Malstands (unter mnz-vorschau-<id>, { k: Kennung, n: gemalte Felder, b: Bild }).
// Sie sind Beiwerk: nicht im Code und nicht in der Ablage, und ist der Speicher voll, weichen sie dem Spielstand.
//   vorschau(id)      Daten-Adresse des Bildes oder null: keins da, veraltet (andere Kennung oder Zahl der
//                     gemalten Felder), Bild voll gemalt oder nichts gemalt. Darf fuer jede Karte gefragt werden
//   speichereVorschau(id, gemalt, bild)
//                     erst nach speichereMalstand() rufen. false, wenn es nicht abgelegt wurde (dann passiert
//                     sonst nichts). speichereMalstand() loescht es, wenn nichts oder alles gemalt ist
//
// Fuer das Uebertragen auf ein anderes Geraet (Aufbau des Codes: sicherung.js):
//   exportiere()          der ganze Spielstand als Text-Code (Profil, alle Malstaende, Einstellungen, Hinweise), dazu
//                         die Schluessel zu den Paketen, wenn dieses Geraet welche hat
//   merkeExport()         rufen, wenn der Code wirklich kopiert oder geteilt wurde
//   zuletztExportiert()   ISO-Datum des letzten gemerkten Exports auf diesem Geraet oder null
//   pruefeImport(text)    aendert nichts: { ok: true, code: { level, ep, gold, bilderFertig, bilderAngefangen, felder,
//                         datum } (so, wie er nach dem Einlesen dasteht), hier: dasselbe ohne datum } oder
//                         { ok: false, grund }, grund ist 'leer', 'unlesbar', 'beschaedigt' oder 'zuNeu'. Text um
//                         den Code herum stoert nicht
//   importiere(text)      ersetzt den Stand dieses Geraets durch den aus dem Code, ganz oder gar nicht: true oder false.
//                         Der bisherige Stand wird abgelegt (eine Stufe zurueck). Wurde gegenueber dem Code nichts
//                         gemalt oder verdient: true, ohne den Stand zu schreiben oder die Ablage anzufassen, nur
//                         die erklaerten Power-ups kommen dazu. Ein Schluessel aus dem Code kommt in beiden Faellen dazu
//                         und wird beim naechsten Start geprueft, ein funktionierender bleibt
//   hatVorher()           true, wenn eine Ablage da ist
//   holeVorherZurueck()   tauscht den Stand dieses Geraets mit der Ablage: true oder false
//   gesperrt()            true, sobald importiere() oder holeVorherZurueck() true geliefert haben. Dann schreibt
//                         diese Instanz nichts mehr, und die Seite muss neu geladen werden: Ein offenes Bild und
//                         die Ton-Einstellung kennen den neuen Stand nicht. Wer selbst in den Speicher schreibt
//                         (Ton, Stern-Hinweis), fragt vorher hier
import {
  ladeProfil, feldGemalt as zaehleFeld, feldGeschenkt as zaehleGeschenk, mitMuenzen, rueckwirkend, neueAchievements, trageEin, levelStand,
  questEreignis, holeQuestAb as holeAb, questAnsicht, preisFuer, preisRang, istFrei, verankere, schalteFrei as schalte,
  uebernehmeStand, erstattung, gibZurueck as tauscheUm, ordneKategorien,
  titelFuer, naechsterTitel, neuerTitel, bezahleLevel, zaehleEtappe, fuelleEtappen
} from './regeln.js';
import { KATEGORIEN, PAKETE } from './werte.js';
import { ladePakete, ladeVerzeichnis, ladePaket, fuehreZusammen, liesPaketCode, paketCodeAus, erkenne, PRIVAT } from './pakete.js';
import { json as holeDatei, bytes as holeDateiBytes, setzeQuellen as setzeDateiQuellen } from './dateien.js';
import {
  PROFIL, MALSTAND, EINSTELLUNGEN, HINWEIS, SCHLUESSEL, WEITERE_HINWEISE, gehoertDazu, sauberSchluessel, alsMalstand, verpacke,
  entpacke, fasseZusammen, fortschritt
} from './sicherung.js';

const VORHER = 'mnz-vorher', EXPORTIERT = 'mnz-sicherung', VORSCHAU = 'mnz-vorschau-';
// Schluessel aus einem eingelesenen Code, der sein Paket noch nicht geoeffnet hat; der zuletzt gesehene Inhalts-Stand
const ANWAERTER = 'mnz-schluessel-neu', INHALTE = 'mnz-inhalte';

export function erzeugeSpielstand({
  speicher = null, hole = holeDatei, jetzt = () => new Date(), zufall = Math.random, navigiere = () => {}, vorrat = {},
  holeBytes = holeDateiBytes, setzeQuellen = setzeDateiQuellen, paketWartezeit = PAKETE.wartezeit,
  wartezeit = KATEGORIEN.wartezeit   // so lange wartet starte() hoechstens auf bilder/kategorien.json (Millisekunden)
} = {}) {
  const merker = new Map(Object.entries(vorrat));   // Stand dieses Tabs; haelt ihn auch, wenn der Speicher gesperrt ist
  const gesehen = new Map();                        // was zuletzt im Speicher stand, selbst gelesen oder geschrieben
  let veraltet = false, gesperrt = false, speicherFehler = false, rufeVeraltet = () => {}, rufeFehler = () => {};
  const kennungen = new Map();                      // Bild-Kennung -> Kennung des Inhalts
  const hoerer = new Set();
  const gelesen = new Map();                        // Bild-Kennung -> { roh, wert } seines Vorschaubilds
  let liste = [], zuordnung = ordneKategorien(null, []), profil = null, exportiertAm = null;
  let anfang = null;                                // die Anfangsbilder laut Verzeichnis
  let pakete = { verzeichnis: null, teile: [], stand: '' };   // was beim Start geladen wurde und was dazukam
  let serverStand = '', nachgesehen = 0, zuNeu = false;       // Inhalts-Stand auf dem Server, zuletzt gefragt

  // undefined: der Speicher laesst sich nicht lesen
  function imSpeicher(schluessel) {
    try { return speicher.getItem(schluessel); } catch (e) { return undefined; }
  }
  function lies(schluessel) {
    if (!gesehen.has(schluessel)) {
      const wert = imSpeicher(schluessel);
      if (wert !== undefined) gesehen.set(schluessel, wert);
    }
    if (!merker.has(schluessel)) merker.set(schluessel, gesehen.get(schluessel) ?? null);
    return merker.get(schluessel);
  }
  // Hat jemand anderes den Schluessel geaendert, seit dieser Tab ihn gelesen oder geschrieben hat?
  function fremd(schluessel) {
    if (!gesehen.has(schluessel)) return false;
    const wert = imSpeicher(schluessel);
    return wert !== undefined && wert !== gesehen.get(schluessel);
  }
  function pruefe(schluessel = gesehen.keys()) {
    if (veraltet || gesperrt) return true;
    for (const k of schluessel) {
      if (!fremd(k)) continue;
      veraltet = true;
      rufeVeraltet();
      return true;
    }
    return false;
  }
  // Schreibt etwas vom Spielstand. Ist der Speicher voll, weichen zuerst alle Vorschaubilder
  function setze(k, v) {
    try { speicher.setItem(k, v); }
    catch (e) {
      if (!loescheVorschauen()) throw e;
      speicher.setItem(k, v);
    }
  }
  function lege(schluessel, wert) {
    if (gesehen.get(schluessel) === wert) return;
    try {
      setze(schluessel, wert);
      gesehen.set(schluessel, wert);
    } catch (e) { meldeFehler(); }
  }
  function meldeFehler() {
    if (speicherFehler) return;
    speicherFehler = true;
    rufeFehler();
  }
  // Ein aelterer Stand ueberschreibt nie einen neueren: Vor jedem Schreiben wird geprueft. Was frueher nicht
  // in den Speicher ging, wird bei jeder Gelegenheit erneut versucht.
  function schreibe(schluessel, wert) {
    lies(schluessel);
    if (pruefe([PROFIL, schluessel])) return;
    merker.set(schluessel, wert);
    for (const [k, v] of merker) if (v !== null && v !== gesehen.get(k) && !fremd(k)) lege(k, v);
  }
  const malstand = kennung => alsMalstand(lies(MALSTAND + kennung));
  // Was dieser Tab noch nicht in den Speicher schreiben konnte
  const offen = () => [...merker].filter(([k, v]) => v !== null && v !== gesehen.get(k));
  const eintrag = id => liste.findIndex(b => b.id === id);
  // Nur der Stand zur aktuellen Kennung zaehlt: Nach neuer Zerlegung beginnt das Bild von vorn.
  function gemaltVon(b, mal = malstand) {
    const stand = kennungen.has(b.id) ? mal(kennungen.get(b.id)) : null;
    return stand && stand.bits.length === b.felder ? stand.bits.split('1').length - 1 : 0;
  }

  function sichere() { schreibe(PROFIL, JSON.stringify(profil)); }
  function melde() {
    for (const fn of hoerer) try { fn(); } catch (e) { console.error(e); }
  }
  function geaendert() { sichere(); melde(); }

  function erfolge(bildAnteil = 0) {
    const neu = neueAchievements(profil, bildAnteil);
    if (neu.length) profil = trageEin(profil, neu, jetzt().toISOString());
    return neu;
  }
  function questMelden(ereignis) {
    const r = questEreignis(profil, ereignis);
    profil = r.profil;
    return questAnsicht(profil).filter(q => r.bereit.includes(q.id));
  }

  // Ein Power-up wurde angetippt: Quest und Achievements pruefen, speichern
  function powerupMelden() {
    const quests = questMelden({ art: 'stern' }), neu = erfolge();
    geaendert();
    return { erfolge: neu, quests };
  }

  // Nach neuen EP: Level-Gold gutschreiben. vorher: Level davor
  function aufstieg(vorher) {
    const { level } = levelStand(profil.ep), r = bezahleLevel(profil);
    profil = r.profil;
    const neu = level > vorher;
    return { level: neu ? level : null, levelLohn: r.gold, titel: neu ? neuerTitel(vorher, level) : null };
  }

  // Felder, die gemalt wurden, bevor es ein Profil gab
  async function rechneAn() {
    for (const b of liste) {
      const gemalt = gemaltVon(b);
      if (!gemalt) continue;
      let farbenFertig = 0;
      try {
        const { regions, palette } = await hole(`bilder/${b.id}/bild.json`);
        const bits = malstand(kennungen.get(b.id)).bits;
        farbenFertig = palette.filter((_, c) => regions.some(r => r.c === c) && regions.every((r, i) => r.c !== c || bits[i] === '1')).length;
      } catch (e) {}
      profil = rueckwirkend(profil, { felder: gemalt, farbenFertig, bildFertig: gemalt === b.felder });
    }
  }

  async function lade() {
    const heute = jetzt().toISOString();
    const geladen = ladeProfil(lies(PROFIL), { zufall, heute });
    profil = geladen.profil;
    if (geladen.neu) await rechneAn();
    profil = uebernimm(profil, heute);
    veraltet = false;
    sichere();
  }
  const ids = () => liste.map(b => b.id);
  // Gemalte und fertige Bilder im Profil nachtragen, die Anfangsbilder festlegen, die Etappen auf den Malstand
  // heben (ohne Muenzen) und, was ein Stand noch nicht kennt, ergaenzen: Level-Gold (einmalige Anrechnung)
  function uebernimm(p, heute, mal) {
    for (const b of liste) p = uebernehmeStand(p, b.id, gemaltVon(b, mal), b.felder, heute);
    p = fuelleEtappen(verankere(p, anfang ?? ids()), liste.map(b => ({ id: b.id, felder: b.felder, gemalt: gemaltVon(b, mal) })));
    return bezahleLevel(p).profil;
  }

  /* ---------- Bilder ---------- */
  function setzeBilder(bilder, angaben, quellen) {
    setzeQuellen(quellen);
    liste = bilder;
    zuordnung = ordneKategorien(angaben, ids());
    for (const b of liste) if (b.kennung) kennungen.set(b.id, b.kennung);
  }
  // Ohne Pakete: die Bilder aus index.json. Die Kategorien sind nur Beiwerk: Fehlt die Datei, ist sie kaputt oder
  // kommt sie nicht rechtzeitig, startet das Spiel trotzdem (dann mit einer einzigen Kategorie)
  async function ladeUebersicht() {
    let wecker;
    const zuSpaet = new Promise(weiter => { wecker = setTimeout(() => weiter(null), wartezeit); });
    const [index, kategorien] = await Promise.all([hole('bilder/index.json'),
      Promise.race([hole('bilder/kategorien.json').catch(() => null), zuSpaet]).finally(() => clearTimeout(wecker))]);
    setzeBilder(index.bilder, kategorien, {});
  }
  async function ladeBilder() {
    const fest = liesSchluessel(SCHLUESSEL), neu = liesSchluessel(ANWAERTER);
    const schluessel = Object.fromEntries(Object.keys({ ...fest, ...neu }).map(id => [id, [fest[id], neu[id]]]));
    const r = await ladePakete({ hole, holeBytes, schluessel, wartezeit: paketWartezeit });
    pakete = r;
    anfang = r.anfang;
    serverStand = r.stand;
    nachgesehen = jetzt().getTime();
    zuNeu = r.probleme.some(p => p.paket === null && p.grund === 'zuNeu');
    for (const t of r.teile) {
      if (t.hex) merkeSchluessel(t.id, t.hex);
      else if (t.grund === 'schluessel') verwirfAnwaerter(t.id);
    }
    if (r.bilder.length) setzeBilder(r.bilder, r, r.quellen);
    else await ladeUebersicht();
  }

  /* ---------- Schluessel und Pakete ---------- */
  function liesSchluessel(ort) {
    try { return sauberSchluessel(JSON.parse(imSpeicher(ort))); } catch (e) { return {}; }
  }
  function schreibeSchluessel(ort, werte) {
    try {
      if (Object.keys(werte).length) setze(ort, JSON.stringify(werte));
      else speicher.removeItem(ort);
      return true;
    } catch (e) { return false; }
  }
  // Die Schluessel, mit denen gerade ein Paket offen ist
  const offeneSchluessel = () => Object.fromEntries(pakete.teile.filter(t => t.hex).map(t => [t.id, t.hex]));
  function verwirfAnwaerter(paket) {
    const neu = liesSchluessel(ANWAERTER);
    if (!neu[paket]) return;
    delete neu[paket];
    schreibeSchluessel(ANWAERTER, neu);
  }
  // Dieser Schluessel hat sein Paket geoeffnet: Erst jetzt wird er gemerkt
  function merkeSchluessel(paket, hex) {
    const fest = liesSchluessel(SCHLUESSEL);
    if (fest[paket] !== hex && !schreibeSchluessel(SCHLUESSEL, { ...fest, [paket]: hex })) return meldeFehler();
    verwirfAnwaerter(paket);
  }
  // Aus einem eingelesenen Code: wartet, bis er beim naechsten Start sein Paket oeffnet. Ersetzt keinen gemerkten.
  function merkeAnwaerter(schluessel = {}) {
    const fest = liesSchluessel(SCHLUESSEL), dazu = Object.entries(schluessel).filter(([paket, hex]) => fest[paket] !== hex);
    if (dazu.length) schreibeSchluessel(ANWAERTER, { ...liesSchluessel(ANWAERTER), ...Object.fromEntries(dazu) });
  }
  // { teil, verzeichnis }, { teil, schonOffen: true } oder { grund }. Aendert nichts.
  async function probiere(text) {
    const code = liesPaketCode(text);
    if (code.grund) return { grund: code.grund };
    const da = pakete.teile.find(t => t.id === code.paket && t.manifest);
    if (da && (!da.hex || da.hex === code.hex)) return { teil: da, schonOffen: true };
    // Frisch nachsehen: Vielleicht ist das Netz wieder da oder das Paket neu verschluesselt
    let verzeichnis = await ladeVerzeichnis(hole, paketWartezeit);
    if (verzeichnis.grund) {
      if (!pakete.verzeichnis) return { grund: verzeichnis.grund === 'zuNeu' ? 'zuNeu' : 'netz' };
      verzeichnis = pakete.verzeichnis;
    }
    const ziel = verzeichnis.pakete.find(p => p.id === code.paket && p.verschlossen);
    if (!ziel) return { grund: 'netz' };
    const teil = await ladePaket(ziel, { hole, holeBytes, schluessel: code.hex, wartezeit: paketWartezeit });
    if (!teil.manifest) return { grund: { schluessel: 'falsch', zuNeu: 'zuNeu' }[teil.grund] ?? 'netz' };
    return { teil, verzeichnis };
  }
  function befund({ teil, schonOffen = false }) {
    const { bilder, kategorien } = fuehreZusammen([teil]);
    return { ok: true, schonOffen, bilder: bilder.length, titel: kategorien.map(k => k.titel) };
  }
  // Das geoeffnete Paket zu den geladenen legen. false: Dabei waere etwas verschwunden, dann bleibt alles
  async function nimmDazu({ teil, verzeichnis }) {
    // Kam beim Start kein Verzeichnis, werden jetzt auch die offenen Pakete nachgeholt
    const alte = pakete.verzeichnis ? pakete.teile : await Promise.all(
      verzeichnis.pakete.filter(p => !p.verschlossen).map(p => ladePaket(p, { hole, wartezeit: paketWartezeit })));
    const teile = verzeichnis.pakete.map(p => p.id === teil.id ? teil : alte.find(t => t.id === p.id)).filter(Boolean);
    const alles = fuehreZusammen(teile), dann = new Set(alles.bilder.map(b => b.id));
    if (!ids().every(id => dann.has(id))) return false;
    anfang = verzeichnis.anfang ?? anfang;
    pakete = { verzeichnis, teile, stand: pakete.stand };
    merkeSchluessel(teil.id, teil.hex);
    setzeBilder(alles.bilder, alles, alles.quellen);
    if (!pruefe()) {
      profil = uebernimm(profil, jetzt().toISOString());
      sichere();
    }
    melde();
    return true;
  }
  // Nennt das Profil Bilder, die es gerade nicht gibt?
  function fehltEtwas() {
    const genannt = [...profil.frei, ...Object.keys(profil.fertig), ...(profil.anfang ?? []), ...Object.keys(profil.bezahlt),
      ...Object.keys(profil.etappen ?? {}), profil.zuletzt];
    return genannt.some(id => id && eintrag(id) < 0);
  }

  function bestaetigeInhalte() {
    try { speicher.setItem(INHALTE, pakete.stand); } catch (e) {}
  }
  async function neueInhalte() {
    if (jetzt().getTime() - nachgesehen >= PAKETE.nachsehen) {
      nachgesehen = jetzt().getTime();
      const r = await ladeVerzeichnis(hole, paketWartezeit);
      if (r.grund === 'zuNeu') zuNeu = true;
      else if (!r.grund) serverStand = r.stand;
    }
    if (zuNeu) return 'neuLaden';
    if (!pakete.stand) return false;
    if (serverStand !== pakete.stand) return 'neuLaden';
    const gesehenStand = imSpeicher(INHALTE);
    if (gesehenStand === null) bestaetigeInhalte();   // erster Besuch: nichts ist neu
    return gesehenStand && gesehenStand !== pakete.stand ? 'da' : false;
  }

  /* ---------- Vorschaubilder ---------- */
  const schluessel = () => Array.from({ length: speicher.length }, (_, i) => speicher.key(i));
  function loescheVorschau(id) {
    try { speicher.removeItem(VORSCHAU + id); } catch (e) {}
  }
  // true, wenn dabei etwas frei wurde
  function loescheVorschauen() {
    let weg = false;
    try {
      for (const k of schluessel()) if (k.startsWith(VORSCHAU)) { speicher.removeItem(k); weg = true; }
    } catch (e) {}
    return weg;
  }
  // { k, n, b } oder null. Auseinandergenommen wird nur, was sich seit der letzten Frage geaendert hat.
  function liesVorschau(id) {
    const roh = imSpeicher(VORSCHAU + id);
    if (!roh) return null;
    let da = gelesen.get(id);
    if (da?.roh !== roh) {
      let wert = null;
      try { wert = JSON.parse(roh); } catch (e) {}
      gelesen.set(id, da = { roh, wert });
    }
    return da.wert;
  }

  /* ---------- Sicherung ---------- */
  // Der ganze Stand dieses Geraets: was im Speicher steht, dazu was dieser Tab noch nicht hineinschreiben konnte
  function allesHier() {
    let da = [];
    try { da = schluessel(); } catch (e) {}
    const werte = {};
    for (const k of new Set([...da, ...merker.keys(), EINSTELLUNGEN, HINWEIS])) {
      if (!gehoertDazu(k)) continue;
      const eigen = merker.get(k), fest = imSpeicher(k);
      const offen = eigen != null && eigen !== gesehen.get(k) && !fremd(k);
      const wert = offen || fest === undefined ? eigen : fest;
      if (wert != null) werte[k] = wert;
    }
    werte[PROFIL] ??= JSON.stringify(profil);   // falls der Browser den Speicher unterwegs geleert hat
    return werte;
  }
  // Ersetzt den Spielstand im Speicher durch werte, ganz oder gar nicht. Wirft nicht.
  function ersetze(werte) {
    let alt;
    try {
      alt = schluessel().filter(gehoertDazu).map(k => [k, speicher.getItem(k)]);
    } catch (e) { return { ok: false, heil: true }; }   // noch nichts angefasst
    try {
      for (const [k] of alt) if (!(k in werte)) speicher.removeItem(k);
      for (const [k, v] of Object.entries(werte)) setze(k, v);
      return { ok: true };
    } catch (e) {
      try {
        // Erst alles raeumen: So passt der alte Stand sicher wieder hinein
        for (const k of [...Object.keys(werte), ...alt.map(([k]) => k)]) speicher.removeItem(k);
        for (const [k, v] of alt) setze(k, v);
        return { ok: false, heil: true };
      } catch (e2) { return { ok: false, heil: false }; }
    }
  }
  // Ersetzen und Wiederherstellen sind beide gescheitert: Der alte Stand gilt als noch nicht gespeichert und
  // wird beim naechsten Schreiben nachgeholt, wie immer bei vollem Speicher
  function behalte(werte) {
    for (const [k, v] of Object.entries(werte))
      if (k === PROFIL || k.startsWith(MALSTAND)) {
        merker.set(k, v);
        gesehen.set(k, imSpeicher(k));
      }
    meldeFehler();
  }
  // Nach dem Ersetzen gilt nur noch, was jetzt im Speicher steht. Was die Seite noch offen hat, darf nicht
  // mehr hinein, deshalb die Sperre bis zum Neuladen.
  function stelleUm(werte, heute) {
    merker.clear();
    gesehen.clear();
    for (const [k, v] of Object.entries(werte))
      if (k === PROFIL || k.startsWith(MALSTAND)) {
        merker.set(k, v);
        gesehen.set(k, v);
      }
    profil = uebernimm(ladeProfil(werte[PROFIL], { zufall, heute }).profil, heute);
    gesperrt = true;
    melde();
  }
  const istStand = w => typeof w?.[PROFIL] === 'string'
    && Object.entries(w).every(([k, v]) => gehoertDazu(k) && typeof v === 'string');
  // Die Ablage als [Stand zum Zurueckholen] oder null. Nach einem abgebrochenen Wechsel steht dahinter noch der
  // zweite Stand, der dann an seiner Stelle abgelegt wird.
  function ablage() {
    try {
      const staende = [JSON.parse(speicher.getItem(VORHER))].flat();
      return staende.length && staende.length <= 2 && staende.every(istStand) ? staende : null;
    } catch (e) { return null; }
  }
  // Setzt werte an die Stelle des jetzigen Stands, ganz oder gar nicht, und legt danach den bisherigen ab (oder
  // "dafuer"). Solange der Wechsel laeuft, haelt die Ablage beide: So geht auch bei blockiertem Speicher keiner
  // verloren.
  function wechsle(werte, heute, dafuer) {
    const bisher = allesHier(), zurueck = dafuer ?? bisher;
    let aeltere;
    try {
      aeltere = speicher.getItem(VORHER);
      setze(VORHER, JSON.stringify([zurueck, werte]));
    } catch (e) { return false; }
    const r = ersetze(werte);
    if (r.ok) {
      try { setze(VORHER, JSON.stringify(zurueck)); } catch (e) {}   // sonst bleiben beide liegen
      loescheVorschauen();   // sie zeigen die Malstaende von vorher
      stelleUm(werte, heute);
      return true;
    }
    // Ist der alte Stand wieder da, bleibt auch die aeltere Ablage. Sonst sind die beiden darin die Rettung.
    if (!r.heil) behalte(bisher);
    else try {
      if (aeltere === null) speicher.removeItem(VORHER);
      else setze(VORHER, aeltere);
    } catch (e) {}
    return false;
  }
  // Der Stand aus dem Code, wie ihn importiere() schreibt: mit allem, was uebernimm() ergaenzt.
  // Zufall fest und Datum aus dem Code: Derselbe Code ergibt immer denselben Stand.
  function bereiteAuf(code) {
    const heute = code.datum;
    const neu = uebernimm(ladeProfil(code.werte[PROFIL], { zufall: () => 0, heute }).profil, heute,
      kennung => alsMalstand(code.werte[MALSTAND + kennung]));
    return { ...code.werte, [PROFIL]: JSON.stringify(neu) };
  }
  function importiere(text) {
    const code = entpacke(text);
    if (code.grund) return false;
    const werte = bereiteAuf(code);
    // Noch einmal derselbe Code: Die Ablage mit dem Stand von davor darf nicht ueberschrieben werden. Verglichen
    // wird mit dem aufbereiteten Stand, sonst gaelte ein alter Code ohne die neueren Felder als anders.
    if (imSpeicher(PROFIL) && fortschritt(allesHier()) === fortschritt(werte)) {
      merkeHinweise(code.werte[HINWEIS] ? [...code.hinweise, HINWEIS] : code.hinweise);
      merkeAnwaerter(code.schluessel);
      gesperrt = true;
      return true;
    }
    if (pruefe() || !wechsle(werte, code.datum)) return false;
    merkeHinweise(code.hinweise);
    merkeAnwaerter(code.schluessel);
    return true;
  }
  // Was schon erklaert wurde, kommt nur dazu und wird nie ersetzt oder geloescht
  function merkeHinweise(schluessel) {
    for (const k of schluessel) try { speicher.setItem(k, '1'); } catch (e) {}
  }
  function holeVorherZurueck() {
    const staende = ablage();
    return !!staende && !pruefe() && wechsle(staende[0], jetzt().toISOString(), staende[1]);
  }

  return {
    async starte() {
      await ladeBilder();
      await lade();
    },
    async neuLaden() {
      gesperrt = false;
      veraltet = true;   // bis der neue Stand da ist, wird nichts geschrieben
      merker.clear();
      gesehen.clear();
      await lade();
    },
    pruefe: () => pruefe(),
    beiVeraltet(fn) {
      rufeVeraltet = fn;
      if (veraltet) fn();
    },
    beiSpeicherfehler(fn) {
      rufeFehler = fn;
      if (speicherFehler) fn();
    },

    bilder: () => {
      const alle = ids();
      return liste.map((b, rang) => {
        const gemalt = gemaltVon(b), preis = preisFuer(preisRang(profil, alle, b.id)), frei = istFrei(profil, b.id, rang);
        // Ohne bekannte Kennung ist auch der Malstand unbekannt, dann gibt es keinen Umtausch
        const zurueck = kennungen.has(b.id) ? erstattung(profil, b.id, gemalt, b.felder) : 0;
        return {
          ...b, rang, preis, frei, fehlt: frei ? 0 : Math.max(0, preis - profil.gold),
          gemalt, anteil: b.felder ? gemalt / b.felder : 0, fertig: profil.fertig[b.id] ?? null,
          kategorie: zuordnung.kategorieVon[b.id], moment: zuordnung.momente[b.id] ?? '',
          rueckgabe: zurueck > 0, erstattung: zurueck
        };
      });
    },
    kategorien: () => zuordnung.kategorien.map(k => ({ ...k, bilder: [...k.bilder] })),
    stand() {
      const level = levelStand(profil.ep);
      return {
        gold: profil.gold, ep: profil.ep, felder: profil.felder, laengsteSerie: profil.laengsteSerie, ...level,
        titel: titelFuer(level.level), naechsterTitel: naechsterTitel(level.level)
      };
    },
    nachzahlung: () => profil.nachzahlung ? { ...profil.nachzahlung, titel: titelFuer(profil.nachzahlung.level) } : null,
    bestaetigeNachzahlung() {
      if (pruefe() || !profil.nachzahlung) return false;
      const { nachzahlung, ...rest } = profil;
      profil = rest;
      geaendert();
      return true;
    },
    quests: () => questAnsicht(profil),

    holeQuestAb(id) {
      if (pruefe()) return null;
      const vorher = levelStand(profil.ep).level, r = holeAb(profil, id, zufall);
      if (!r) return null;
      profil = r.profil;
      const auf = aufstieg(vorher);
      geaendert();
      return { ep: r.ep, gold: r.gold, ...auf };
    },
    schalteFrei(id) {
      if (pruefe() || eintrag(id) < 0) return false;
      const neu = schalte(profil, id, preisRang(profil, ids(), id));
      if (!neu) return false;
      profil = neu;
      geaendert();
      return true;
    },
    gibZurueck(id) {
      const b = liste[eintrag(id)];
      if (!b || !kennungen.has(id)) return false;
      const neu = tauscheUm(profil, id, gemaltVon(b), b.felder);
      if (!neu || pruefe()) return false;   // gemaltVon() hat den Malstand gelesen, so prueft pruefe() ihn mit
      const ort = MALSTAND + kennungen.get(id), vorher = imSpeicher(ort), text = JSON.stringify(neu);
      // Ganz oder gar nicht, und erst der Malstand: Bliebe er nach der Rueckgabe liegen, machte er das Bild
      // beim naechsten Start wieder frei, und das Gold waere geschenkt.
      try {
        speicher.removeItem(ort);
        setze(PROFIL, text);
      } catch (e) {
        try { if (vorher) setze(ort, vorher); } catch (e2) {}
        gesehen.set(ort, imSpeicher(ort));   // fehlt er noch, holt ihn das naechste Speichern nach
        meldeFehler();
        return false;
      }
      for (const [k, v] of [[ort, null], [PROFIL, text]]) {
        merker.set(k, v);
        gesehen.set(k, v);
      }
      profil = neu;
      loescheVorschau(id);
      melde();
      return true;
    },
    oeffne(id) {
      const rang = eintrag(id);
      if (pruefe() || rang < 0 || !istFrei(profil, id, rang)) return false;
      profil = { ...profil, zuletzt: id };
      geaendert();
      navigiere('malen');
      return true;
    },
    zuletzt: () => eintrag(profil.zuletzt) < 0 ? null : profil.zuletzt,

    erkenne,
    async pruefePaket(text) {
      const r = await probiere(text);
      return r.grund ? { ok: false, grund: r.grund } : befund(r);
    },
    async oeffnePaket(text) {
      let r = await probiere(text);
      if (!r.grund && !r.schonOffen && !await nimmDazu(r)) r = { grund: 'netz' };
      if (r.grund) return { ok: false, lage: r.grund, grund: r.grund };
      return { ...befund(r), lage: r.schonOffen ? 'schonOffen' : 'geoeffnet' };
    },
    paketHinweis() {
      if (!fehltEtwas()) return null;
      if (pakete.verzeichnis) return pakete.teile.find(t => t.verschlossen && !t.manifest)?.grund ?? null;
      // Ohne Verzeichnis: Wer einen Schluessel hat, dem fehlt wohl nur die Verbindung
      return Object.keys({ ...liesSchluessel(SCHLUESSEL), ...liesSchluessel(ANWAERTER) }).length ? 'netz' : null;
    },
    paketDa: () => !!pakete.verzeichnis?.pakete.some(p => p.verschlossen),
    paketCode() {
      const hex = { ...liesSchluessel(SCHLUESSEL), ...offeneSchluessel() }[PRIVAT];
      return hex ? paketCodeAus(PRIVAT, hex) : null;
    },
    neueInhalte,
    bestaetigeInhalte,
    beiAenderung(fn) {
      hoerer.add(fn);
      return () => hoerer.delete(fn);
    },

    profil: () => profil,
    merkeBild(id, kennung) {
      kennungen.set(id, kennung);
      const b = liste[eintrag(id)];
      if (b) profil = uebernehmeStand(profil, id, gemaltVon(b), b.felder, jetzt().toISOString());
      profil = { ...profil, zuletzt: id };
      geaendert();
    },
    malstand,
    speichereMalstand(kennung, stand) {
      schreibe(MALSTAND + kennung, JSON.stringify(stand));
      // Neu angefangen oder fertig: Das Vorschaubild hat ausgedient
      if (!veraltet && !gesperrt && !(stand.bits.includes('0') && stand.bits.includes('1')))
        for (const [id, k] of kennungen) if (k === kennung) loescheVorschau(id);
      melde();
    },
    vorschau(id) {
      const b = liste[eintrag(id)];
      if (!b || !kennungen.has(id)) return null;
      const gemalt = gemaltVon(b);
      if (!gemalt || gemalt >= b.felder) return null;
      const v = liesVorschau(id);
      return v?.k === kennungen.get(id) && v.n === gemalt && typeof v.b === 'string' && v.b.startsWith('data:image/') ? v.b : null;
    },
    speichereVorschau(id, gemalt, bild) {
      const b = liste[eintrag(id)];
      // gemaltVon() liest den Malstand, so prueft pruefe() ihn mit. Solange vom Spielstand noch etwas auf
      // seinen Platz wartet, bekommt das Beiwerk keinen.
      if (!b || !kennungen.has(id) || !gemalt || gemalt >= b.felder || gemalt !== gemaltVon(b) || pruefe() || offen().length)
        return false;
      try {
        speicher.setItem(VORSCHAU + id, JSON.stringify({ k: kennungen.get(id), n: gemalt, b: bild }));
        return true;
      } catch (e) {
        loescheVorschau(id);
        return false;
      }
    },
    feldGemalt({ bild, wahl, serie, farbeFertig, bildFertig, gemalt, felder, faktor, muenzen }) {
      const vorher = levelStand(profil.ep).level;
      const r = zaehleFeld(profil, { art: wahl, serie, farbeFertig, bildFertig, faktor, muenzen });
      const et = zaehleEtappe(uebernehmeStand(r.profil, bild, gemalt, felder, jetzt().toISOString()), bild, gemalt, felder);
      profil = et.profil;
      const quests = questMelden({ art: 'feld', wahl, serie, farbeFertig, bildFertig, anteilVorher: (gemalt - 1) / felder, anteil: gemalt / felder });
      const neu = erfolge(gemalt / felder), auf = aufstieg(vorher);
      geaendert();
      return { ep: r.ep, bonus: r.bonus, ...auf, etappe: et.etappe, erfolge: neu, quests };
    },
    feldGeschenkt({ bild, gemalt, felder }) {
      const vorher = levelStand(profil.ep).level;
      const r = zaehleGeschenk(profil);
      const et = zaehleEtappe(uebernehmeStand(r.profil, bild, gemalt, felder, jetzt().toISOString()), bild, gemalt, felder);
      profil = et.profil;
      const quests = questMelden({ art: 'geschenk', anteilVorher: (gemalt - 1) / felder, anteil: gemalt / felder });
      const neu = erfolge(gemalt / felder), auf = aufstieg(vorher);
      geaendert();
      return { ep: r.ep, ...auf, etappe: et.etappe, erfolge: neu, quests };
    },
    sternGesammelt() {
      profil = { ...profil, sterne: profil.sterne + 1 };
      return powerupMelden();
    },
    powerupGesammelt(muenzen = 0) {
      profil = mitMuenzen(profil, muenzen);
      return powerupMelden();
    },
    pruefeErfolge(bildAnteil) {
      const neu = erfolge(bildAnteil);
      if (neu.length) geaendert();
      return neu;
    },
    schnappschuss: () => Object.fromEntries(offen()),

    exportiere() {
      const hinweise = WEITERE_HINWEISE.filter(k => imSpeicher(k));
      const schluessel = { ...liesSchluessel(ANWAERTER), ...liesSchluessel(SCHLUESSEL), ...offeneSchluessel() };
      const dazu = Object.keys(schluessel).length ? { [SCHLUESSEL]: JSON.stringify(schluessel) } : {};
      return verpacke({ ...allesHier(), ...Object.fromEntries(hinweise.map(k => [k, '1'])), ...dazu }, jetzt().toISOString());
    },
    merkeExport() {
      if (gesperrt) return;
      exportiertAm = jetzt().toISOString();
      try { speicher.setItem(EXPORTIERT, exportiertAm); } catch (e) {}
    },
    zuletztExportiert: () => imSpeicher(EXPORTIERT) ?? exportiertAm,
    pruefeImport(text) {
      const code = entpacke(text);
      if (code.grund) return { ok: false, grund: code.grund };
      return { ok: true, code: { ...fasseZusammen(bereiteAuf(code)), datum: code.datum }, hier: fasseZusammen(allesHier()) };
    },
    importiere,
    hatVorher: () => !!ablage(),
    holeVorherZurueck,
    gesperrt: () => gesperrt
  };
}
