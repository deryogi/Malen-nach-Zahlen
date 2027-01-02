// Kleine Helfer fuer Hauptseite und Museum, dazu das Einfuegefeld fuer alle Codes, Hinweis und Fenster zum Foto-Paket
// und der Abschnitt zum Uebertragen des Spielstands
import { url } from './dateien.js';
import { UEBERTRAGEN as T, PAKET_TEXTE as P } from './werte.js';

export function el(name, klasse = '', text = '', kinder = []) {
  const e = document.createElement(name);
  if (klasse) e.className = klasse;
  if (text) e.textContent = text;
  e.append(...kinder);
  return e;
}
export const knopf = (klasse, text, tun, kinder = []) => Object.assign(el('button', klasse, text, kinder), { type: 'button', onclick: tun });

export function svg(klasse, inhalt, kasten = '0 0 24 24') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', kasten);
  s.setAttribute('aria-hidden', 'true');
  if (klasse) s.setAttribute('class', klasse);
  s.innerHTML = inhalt;
  return s;
}

// Bild laden, immer ueber dateien.js. Das Bild erscheint erst, wenn es da ist. Liefert ein Versprechen darauf.
export async function setzeBild(img, pfad) {
  img.dataset.pfad = pfad;
  try {
    const adresse = await url(pfad);
    if (img.dataset.pfad !== pfad) return;   // inzwischen wird ein anderes gebraucht
    img.src = adresse;
    await img.decode();
    img.classList.add('da');
  } catch (e) {}
}

// Ein Bild, das schon als Daten-Adresse da ist (Vorschaubild): direkt ins <img>, ohne sie noch einmal als Merker
// abzulegen. Dieselbe Adresse wird nicht neu gesetzt. Ein noch laufendes setzeBild() gilt danach nicht mehr.
export async function setzeDaten(img, adresse) {
  delete img.dataset.pfad;
  if (img.getAttribute('src') === adresse) return;
  img.src = adresse;
  try {
    await img.decode();
    img.classList.add('da');
  } catch (e) {}
}

export function leereBild(img) {
  delete img.dataset.pfad;
  img.removeAttribute('src');
  img.classList.remove('da');
}

// Den Browser bitten, den Speicher nicht aufzuraeumen: hoechstens einmal je Sitzung, ohne Meldung
let gebeten = false;
async function bitteUmBleiben() {
  if (gebeten) return;
  gebeten = true;
  try {
    const lager = navigator.storage;
    if (lager?.persist && !(await lager.persisted?.())) await lager.persist();
  } catch (e) {}
}

/* ---------- Spielstand uebertragen ---------- */
const MARKE = '#stand=';
const datumText = iso => {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '\u00a0Uhr';
};
function textfeld(beschriftung, nurLesen) {
  const feld = el('textarea', 'code-feld');
  feld.rows = 4;
  feld.readOnly = nurLesen;
  for (const [name, wert] of Object.entries({ 'aria-label': beschriftung, autocapitalize: 'off', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false' }))
    feld.setAttribute(name, wert);
  return feld;
}
// Ueberschrift einer Ansicht, sie nimmt beim Oeffnen den Fokus, ohne die Tastatur aufzuklappen
const ansichtTitel = text => Object.assign(el('h4', '', text), { tabIndex: -1 });
const zeigen = e => e.scrollIntoView({ block: 'nearest' });
const meldezeile = (klasse, rolle, text = '') => {
  const p = el('p', klasse, text);
  p.setAttribute('role', rolle);
  return p;
};

// Gegenueberstellung aus pruefeImport()
function vergleich(r) {
  const kopf = (inhalt, kinder = []) => Object.assign(el('th', '', inhalt, kinder), { scope: 'col' });
  const kopfzeile = el('tr', '', '', [el('td'), kopf(T.imCode, [el('small', '', datumText(r.code.datum))]), kopf(T.hier)]);
  const zeilen = Object.entries(T.zeilen).map(([k, name]) =>
    el('tr', '', '', [Object.assign(el('th', '', name), { scope: 'row' }), el('td', '', String(r.code[k])), el('td', '', String(r.hier[k]))]));
  const tabelle = el('table', 'vergleich', '', [el('thead', '', '', [kopfzeile]), el('tbody', '', '', zeilen)]);
  tabelle.tabIndex = -1;
  return tabelle;
}

// Fenster im Stil der Rueckfragen. Es haengt an body, damit die Regeln der Uebersicht nicht greifen.
// Der Fokus bleibt darin, Escape schliesst nur dieses Fenster.
export function fenster(klasse, titel, inhalt, knoepfe, abbruch) {
  const kopf = el('h2', '', titel);
  kopf.id = klasse + '-titel';
  const kasten = el('div', 'frage-kasten', '', [kopf, ...inhalt, el('div', 'frage-knoepfe', '', knoepfe)]);
  kasten.setAttribute('role', 'dialog');
  kasten.setAttribute('aria-modal', 'true');
  kasten.setAttribute('aria-labelledby', kopf.id);
  const huelle = el('div', 'frage ' + klasse, '', [kasten]);
  huelle.onkeydown = e => {
    if (e.key === 'Escape') { e.stopPropagation(); abbruch(); }
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const frei = [...kasten.querySelectorAll('button, textarea')].filter(k => k.offsetParent && !k.disabled);
    const da = frei.indexOf(document.activeElement);
    frei[da < 0 ? (e.shiftKey ? frei.length - 1 : 0) : (da + (e.shiftKey ? frei.length - 1 : 1)) % frei.length]?.focus();
  };
  document.body.append(huelle);
  knoepfe[0].focus({ preventScroll: true });
  return huelle;
}

// Nach Import und Tausch: nichts mehr anfassen, bis die neue Seite da ist
function neuStarten() {
  for (const kind of document.body.children) kind.inert = true;
  const decke = el('div', 'sperre', T.neuLaden);
  decke.setAttribute('role', 'alert');
  document.body.append(decke);
  setTimeout(() => { decke.textContent = T.neuLadenHaengt; }, 10000);
  location.reload();
}

// Wer einen alten Link noch einmal antippt, soll sehen, dass er damit Neueres ersetzen wuerde
const ersetztText = r => (r.hier.felder > r.code.felder || r.hier.ep > r.code.ep ? T.geraetWeiter : '') + T.ersetzt;

// "Uebernehmen" mit seiner Fehlerzeile, fuer das Feld und fuer den Link
function uebernehmeKnopf(spielstand, klasse, code) {
  const fehler = meldezeile('fehler', 'alert');
  const k = knopf(klasse + ' import-ja', T.uebernehmen, () => {
    if (spielstand.gesperrt()) return;
    k.disabled = true;
    if (spielstand.importiere(code)) return neuStarten();
    k.disabled = false;
    fehler.textContent = T.fehlgeschlagen;
    zeigen(fehler);
  });
  return [k, fehler];
}

// Das eine Feld fuer alles, was man bekommen kann: Paket-Code, Paket-Link, Spielstand-Code oder Spielstand-Link.
// Liefert { kinder, einfuegeKnopf }. geoeffnet(ergebnis) nach dem Oeffnen eines Pakets, dann ist das Feld schon leer.
// abbrechen() beim Nein zum Spielstand. Der Code wird nirgends abgelegt.
export function baueEinfuegen(spielstand, { beschriftung, geoeffnet, abbrechen }) {
  const feld = textfeld(beschriftung, false), ergebnis = el('div', 'ergebnis'), reihe = el('div', 'reihe');
  feld.rows = 3;
  if (spielstand.paketDa()) feld.placeholder = P.platzhalter;
  let lauf = 0;   // was beim Pruefen unterwegs war, gilt nach einer Aenderung nicht mehr
  const verwirf = () => {
    lauf++;
    ergebnis.replaceChildren();
    reihe.hidden = false;
  };
  const zeige = (...kinder) => {
    ergebnis.replaceChildren(...kinder);
    zeigen(ergebnis);
  };
  // Ein Satz zum Paket ist ein Hinweis, keine rote Fehlermeldung
  const satz = text => {
    const p = meldezeile('paket-satz', 'status', text);
    reihe.hidden = false;
    zeige(p);
  };
  feld.oninput = verwirf;   // was geprueft wurde, steht dann nicht mehr im Feld
  // Nach dem Einfuegen ueber das System geht es ohne "Pruefen" weiter
  feld.addEventListener('paste', () => setTimeout(pruefe));

  let einfuegeKnopf = null;
  if (navigator.clipboard?.readText) einfuegeKnopf = knopf('code-einfuegen', T.einfuegen, async () => {
    let text = '';
    try { text = await navigator.clipboard.readText(); } catch (e) {}   // nicht erlaubt: dann von Hand
    if (!feld.isConnected) return;
    if (!text) { verwirf(); satz(P.vonHand); return feld.focus(); }
    feld.value = text;
    verwirf();
    pruefe();
  });
  const pruefKnopf = knopf('haupt-knopf code-pruefen', T.pruefen, () => pruefe());
  reihe.append(...[einfuegeKnopf, pruefKnopf].filter(Boolean));

  function pruefe() {
    verwirf();
    const text = feld.value, { art, code } = spielstand.erkenne(text);
    if (art === 'paketCode' || art === 'paketLink') return pruefePaket(code);
    if (art === 'standCode' || art === 'standLink') return pruefeStand(code);
    if (!text.trim()) return zeige(meldezeile('fehler', 'alert', T.gruende.leer));
    // ohne verschlossenes Paket bleibt es beim Satz zum Spielstand
    if (spielstand.paketDa()) return satz(P.gruende.unlesbar);
    zeige(meldezeile('fehler', 'alert', T.gruende.unlesbar));
  }

  async function pruefePaket(code) {
    const meiner = lauf;
    satz(P.moment);
    const r = await spielstand.pruefePaket(code);
    if (meiner !== lauf || !feld.isConnected) return;
    if (!r.ok) return satz(P.gruende[r.grund] ?? P.gruende.unlesbar);
    feld.blur();   // die Bildschirmtastatur geht zu
    if (r.schonOffen) {
      feld.value = '';
      return satz(P.schonOffen);
    }
    const auf = knopf('haupt haupt-knopf paket-auf', P.oeffnen, async () => {
      auf.disabled = true;
      auf.textContent = P.moment;
      const neu = await spielstand.oeffnePaket(code);
      if (!neu.ok) { if (meiner === lauf) satz(P.gruende[neu.grund] ?? P.gruende.unlesbar); return; }
      feld.value = '';
      verwirf();
      if (feld.isConnected) geoeffnet(neu);
    });
    reihe.hidden = true;
    zeige(paketInhalt(r), auf);
    auf.focus({ preventScroll: true });
  }

  function pruefeStand(code) {
    const r = spielstand.pruefeImport(code);
    if (!r.ok) return zeige(meldezeile('fehler', 'alert', T.gruende[r.grund] ?? T.gruende.unlesbar));
    const tabelle = vergleich(r);
    const nein = knopf('import-nein', T.abbrechen, abbrechen);
    const [ja, fehler] = uebernehmeKnopf(spielstand, 'haupt-knopf', code);
    zeige(tabelle, el('p', 'warnung', ersetztText(r)), el('div', 'reihe', '', [nein, ja]), fehler);
    tabelle.focus({ preventScroll: true });
  }

  return { kinder: [feld, reihe, ergebnis], einfuegeKnopf };
}

// Was in einem Paket steckt: die Kategorien, darunter die Anzahl der Bilder
const paketInhalt = r => el('div', 'paket-inhalt', '', [
  el('b', '', r.titel.join(', ')),
  el('span', '', r.bilder === 1 ? P.einBild : P.bilder.replace('{n}', r.bilder))
]);

// Das Fenster nach dem Oeffnen: "Paket geoeffnet" oder der passende Satz. mitCode: wer ueber den Link kam, kann den
// Code fuer die App auf dem Home-Bildschirm kopieren. Er kommt allein aus paketCode() und steht nur da, wenn das
// Kopieren nicht klappt. zu() nach dem Schliessen. Liefert { schliesse }
export function paketFenster(spielstand, r, { knopfText = T.allesKlar, mitCode = false, zu = () => {} } = {}) {
  let huelle = null;
  const schliesse = () => { huelle?.remove(); huelle = null; };
  const fertig = () => { schliesse(); zu(); };
  const inhalt = [], knoepfe = [];
  const code = r.ok && mitCode ? spielstand.paketCode() : null;
  if (r.ok) inhalt.push(paketInhalt(r));
  else inhalt.push(el('p', 'fehlertext', P.gruende[r.grund] ?? P.gruende.unlesbar));
  const weiter = knopf(code ? 'pille frage-nein' : 'haupt frage-ja', knopfText, fertig);
  knoepfe.push(weiter);
  if (code) {
    const meldung = meldezeile('meldetext', 'status'), feld = textfeld(T.codeFeld, true);
    feld.hidden = true;
    const kopieren = knopf('haupt frage-ja code-kopieren', T.codeKopieren, async () => {
      try {
        await navigator.clipboard.writeText(code);
      } catch (e) {
        feld.value = code;
        feld.hidden = false;
        feld.select();
        feld.setSelectionRange(0, code.length);
        meldung.textContent = T.vonHand;
        return;
      }
      meldung.textContent = '';
      kopieren.textContent = T.kopiert;
    });
    kopieren.setAttribute('aria-live', 'polite');
    inhalt.push(el('p', '', P.fuerDieApp), feld, meldung);
    knoepfe.push(kopieren);
  }
  huelle = fenster('frage-paket', r.ok ? P.geoeffnet : P.nichtGeoeffnet, inhalt, knoepfe, fertig);
  knoepfe.at(-1).focus({ preventScroll: true });
  return { schliesse };
}

const schlossZeichen = () => svg('schloss', '<path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor"/><path d="M12 14.5v3" stroke="var(--panel)" stroke-width="2.2" stroke-linecap="round"/>');

// Der Hinweis auf ein verschlossenes Paket, auf der Hauptseite und im Museum. Antippen oeffnet das Einfuegefeld.
// zeichne() bei jedem Neuzeichnen der Seite, schliesse() beim Verlassen. nachOeffnen(vorher) nach dem Fenster
// "Paket geoeffnet", vorher sind die Bild-Kennungen von vor dem Oeffnen
export function paketHinweisTeil(spielstand, { nachOeffnen }) {
  const knoten = el('div', 'paket-hinweis');
  knoten.hidden = true;
  let gezeigt = null, einfuegeFenster = null, ergebnisFenster = null;

  function zeichne() {
    const grund = spielstand.paketHinweis();
    if (grund === gezeigt) return;
    gezeigt = grund;
    knoten.hidden = !grund;
    if (!grund) return knoten.replaceChildren();
    if (grund === 'verschlossen' || grund === 'schluessel') {
      const neu = grund === 'schluessel';
      return knoten.replaceChildren(knopf('hinweis-karte', '', oeffneEinfuegen, [
        schlossZeichen(),
        el('span', 'hinweis-text', '', [
          el('b', '', neu ? P.hinweis.schluessel : P.karte),
          el('span', '', neu ? P.neuerCodeTun : P.karteTun)
        ]),
        svg('hinweis-pfeil', '<path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')
      ]));
    }
    const karte = el('div', 'hinweis-satz', '', [el('p', '', P.hinweis[grund] ?? P.hinweis.netz)]);
    if (grund === 'zuNeu') karte.append(knopf('pille', P.neuLadenKnopf, () => location.reload()));
    knoten.replaceChildren(karte);
  }
  function oeffneEinfuegen() {
    if (einfuegeFenster) return;
    const vorher = new Set(spielstand.bilder().map(b => b.id));
    const { kinder, einfuegeKnopf } = baueEinfuegen(spielstand, {
      beschriftung: P.einfuegenTitel,
      abbrechen: () => schliesseEinfuegen(),
      geoeffnet: r => {
        schliesseEinfuegen(false);
        ergebnisFenster = paketFenster(spielstand, r, { knopfText: P.ansehen, zu: () => nachOeffnen(vorher) });
      }
    });
    const nein = knopf('pille frage-nein', T.abbrechen, () => schliesseEinfuegen());
    einfuegeFenster = fenster('frage-einfuegen', P.einfuegenTitel, [el('p', '', P.einfuegenText), ...kinder], [nein], () => schliesseEinfuegen());
    einfuegeFenster.onclick = e => { if (e.target === einfuegeFenster) schliesseEinfuegen(); };
    einfuegeKnopf?.focus({ preventScroll: true });
  }
  function schliesseEinfuegen(fokus = true) {
    if (!einfuegeFenster) return;
    einfuegeFenster.remove();
    einfuegeFenster = null;
    if (fokus) knoten.querySelector('button')?.focus({ preventScroll: true });
  }
  // falls der Fokus einmal neben dem Fenster liegt
  addEventListener('keydown', e => { if (e.key === 'Escape') schliesseEinfuegen(); });

  return {
    knoten,
    zeichne,
    schliesse() {
      schliesseEinfuegen(false);
      ergebnisFenster?.schliesse();
    }
  };
}

// Der Abschnitt ganz unten in der Uebersicht. zeige() beim Oeffnen der Uebersicht, schliesse() raeumt ihn leer,
// ausLink() zeigt den Stand aus einem Link mit "#stand=…" und fragt nach, ausPaketLink() das Ergebnis eines Links mit
// "#paket=…".
export function baueUebertragen(wurzel, spielstand) {
  const ansicht = el('div', 'ansicht'), zuletzt = el('p', 'zuletzt');
  const oeffnerExport = knopf('export-auf', T.exportieren, zeigeExport);
  const oeffnerImport = knopf('import-auf', T.importieren, () => zeigeImport(oeffnerImport));
  // nur wenn die Seite ein verschlossenes Paket hat: derselbe Weg, unter einem Namen, den man sucht
  const oeffnerPaket = knopf('paket-code', P.uebersichtKnopf, () => zeigeImport(oeffnerPaket));
  const oeffner = [oeffnerExport, oeffnerImport, oeffnerPaket];
  const zurueck = knopf('import-zurueck', T.zurueck, frageZurueck);
  const titel = el('h3', '', T.titel);
  titel.id = 'uebertragenTitel';
  const abschnitt = el('section', '', '', [titel, el('p', '', T.wozu), el('div', 'reihe', '', [oeffnerExport, oeffnerImport]), oeffnerPaket, zuletzt, ansicht, zurueck]);
  abschnitt.id = 'uebertragen';
  abschnitt.setAttribute('aria-labelledby', titel.id);
  wurzel.append(abschnitt);
  let rueckfrage = null, linkFenster = null, ergebnisFenster = null;

  function zeigeZuletzt() {
    const datum = spielstand.zuletztExportiert();
    zuletzt.hidden = !datum;
    zuletzt.textContent = datum ? `${T.zuletzt} ${datumText(datum)}` : '';
  }
  function gemerkt() {
    spielstand.merkeExport();
    zeigeZuletzt();
  }

  function oeffneAnsicht(von, kinder) {
    ansicht.replaceChildren(...kinder);
    ansicht.hidden = false;
    for (const k of oeffner) k.setAttribute('aria-expanded', String(k === von));
  }

  function zeigeExport() {
    const code = spielstand.exportiere(), link = location.origin + location.pathname + MARKE + code;
    const meldung = meldezeile('meldetext', 'status');
    const melde = (text, leise = false) => {
      meldung.classList.toggle('nur-vorlesen', leise);
      meldung.textContent = text;
    };
    const feldFuer = (beschriftung, text) => {
      const feld = textfeld(beschriftung, true);
      feld.value = text;
      feld.onclick = () => markiere(feld);
      // von Hand kopiert zaehlt nur, wenn alles markiert war
      feld.addEventListener('copy', () => { if (feld.selectionEnd - feld.selectionStart === text.length) gemerkt(); });
      return feld;
    };
    const markiere = feld => { feld.focus(); feld.select(); feld.setSelectionRange(0, feld.value.length); };
    const linkFeld = feldFuer(T.linkFeld, link), codeFeld = feldFuer(T.codeFeld, code);
    linkFeld.classList.add('link-feld');
    linkFeld.hidden = true;   // nur zum Kopieren von Hand
    const kopierKnopf = (klasse, beschriftung, text, feld) => {
      let uhr = 0;
      const k = knopf(klasse, beschriftung, async () => {
        clearTimeout(uhr);
        melde('');
        try {
          await navigator.clipboard.writeText(text);
        } catch (e) {
          feld.hidden = false;
          markiere(feld);
          melde(T.vonHand);
          return zeigen(meldung);
        }
        gemerkt();
        k.textContent = T.kopiert;
        melde(T.kopiert, true);   // sichtbar sagt es schon der Knopf
        uhr = setTimeout(() => { k.textContent = beschriftung; melde(''); }, 2000);
      });
      return k;
    };
    const linkKnoepfe = [kopierKnopf('link-kopieren', T.linkKopieren, link, linkFeld)];
    if (navigator.share) linkKnoepfe.unshift(knopf('link-teilen', T.linkTeilen, async () => {
      melde('');
      try {
        await navigator.share({ url: link });
        gemerkt();
      } catch (e) {
        if (e?.name !== 'AbortError') melde(T.teilenFehler);
      }
    }));
    linkKnoepfe[0].classList.add('haupt-knopf');
    oeffneAnsicht(oeffnerExport, [ansichtTitel(T.exportTitel), el('p', '', T.exportHilfe), el('div', 'reihe', '', linkKnoepfe), linkFeld, meldung,
      el('p', 'code-hilfe', T.codeHilfe), codeFeld, el('div', 'reihe', '', [kopierKnopf('code-kopieren', T.codeKopieren, code, codeFeld)])]);
    linkKnoepfe[0].focus({ preventScroll: true });
    zeigen(ansicht);
  }

  function zeigeImport(von) {
    const kopf = ansichtTitel(T.importTitel);
    const { kinder } = baueEinfuegen(spielstand, {
      beschriftung: T.importTitel,
      abbrechen: () => { zu(); von.focus({ preventScroll: true }); },
      geoeffnet: r => {
        zu();
        ergebnisFenster = paketFenster(spielstand, r, { zu: () => von.focus({ preventScroll: true }) });
      }
    });
    oeffneAnsicht(von, [kopf, ...kinder]);
    kopf.focus({ preventScroll: true });
    zeigen(ansicht);
  }

  function ausLink(roh) {
    const { code } = spielstand.erkenne(MARKE + roh), r = spielstand.pruefeImport(code);
    schliesseLink();
    const nein = knopf('pille frage-nein', r.ok ? T.abbrechen : T.allesKlar, schliesseLink);
    if (!r.ok) {
      const grund = r.grund === 'leer' ? 'unlesbar' : r.grund;
      linkFenster = fenster('frage-link', T.linkFehlerTitel, [el('p', 'fehlertext', T.gruende[grund])], [nein], schliesseLink);
      return;
    }
    const [ja, fehler] = uebernehmeKnopf(spielstand, 'haupt frage-ja', code);
    linkFenster = fenster('frage-link', T.linkTitel, [vergleich(r), el('p', '', ersetztText(r)), fehler], [nein, ja], schliesseLink);
  }
  function ausPaketLink(ergebnis) {
    ergebnisFenster?.schliesse();
    ergebnisFenster = paketFenster(spielstand, ergebnis, { mitCode: true });
  }
  function schliesseLink() {
    linkFenster?.remove();
    linkFenster = null;
  }

  function frageZurueck() {
    schliesseFrage();
    const text = meldezeile('', 'status', T.zurueckText);
    const abbruch = () => { schliesseFrage(); zurueck.focus({ preventScroll: true }); };
    const nein = knopf('pille frage-nein', T.abbrechen, abbruch);
    const ja = knopf('haupt frage-ja', T.zurueckJa, () => {
      if (spielstand.gesperrt()) return;
      ja.disabled = true;
      if (spielstand.holeVorherZurueck()) return neuStarten();
      text.textContent = T.fehlgeschlagen;
      ja.hidden = true;
      nein.focus();
    });
    rueckfrage = fenster('frage-zurueck', T.zurueckFrage, [text], [nein, ja], abbruch);
    rueckfrage.onclick = e => { if (e.target === rueckfrage) abbruch(); };
  }
  function schliesseFrage() {
    rueckfrage?.remove();
    rueckfrage = null;
  }

  function zu() {
    ansicht.replaceChildren();
    ansicht.hidden = true;
    for (const k of oeffner) k.setAttribute('aria-expanded', 'false');
  }
  function schliesse() {
    schliesseFrage();
    zu();
  }
  return {
    schliesse,
    ausLink,
    ausPaketLink,
    zeige() {
      schliesse();
      zeigeZuletzt();
      oeffnerPaket.hidden = !spielstand.paketDa();
      zurueck.hidden = !spielstand.hatVorher();
      bitteUmBleiben();
    }
  };
}
