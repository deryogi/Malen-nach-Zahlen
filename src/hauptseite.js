// Die Hauptseite: Kopf mit Level, Gold, Museum und Ton, Kroki als Questgeber, drei Quests und die Bildauswahl.
// Sie liest nur ueber die Schnittstelle von spielstand.js. Bilddateien kommen immer ueber dateien.js.
// Die Seite wird einmal aufgebaut und danach nur aktualisiert: So springen weder Animationen noch die Scroll-Position.
import * as ton from './ton.js';
import { KROKI, ANZEIGE, AUSWAHL, LEVEL_TEXTE, NACHZAHLUNG_TEXTE, PAKET_TEXTE } from './werte.js';
import { el, knopf, svg, setzeBild, setzeDaten, leereBild, fenster, paketHinweisTeil } from './bausteine.js';

const muenze = () => svg('muenze', '<circle cx="12" cy="12" r="10.5" fill="#f5b81f" stroke="#a86f00" stroke-width="1.5"/><circle cx="12" cy="12" r="7" fill="#ffd75e" stroke="#c98a00" stroke-width="1"/><path d="m12 7.8 1.2 2.8 3 .3-2.3 2 .7 3-2.6-1.6-2.6 1.6.7-3-2.3-2 3-.3z" fill="#c98a00"/>');
const schloss = () => svg('schloss', '<path class="buegel" d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="currentColor"/><path d="M12 14.5v3" stroke="var(--panel)" stroke-width="2.2" stroke-linecap="round"/>');
const wahl = liste => liste[Math.floor(Math.random() * liste.length)];
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const fuelle = (text, werte) => text.replace(/\{(\w+)\}/g, (_, name) => werte[name]);
const fertigText = bilder => fuelle(AUSWAHL.fertigZahl, { fertig: bilder.filter(b => b.fertig).length, alle: bilder.length });

// Welche Kategorien auf- oder zugeklappt sind, merkt sich das Geraet. Das ist kein Teil des Spielstands.
const KLAPPEN = 'mnz-kategorien';
function liesKlappen() {
  try {
    const wert = JSON.parse(localStorage.getItem(KLAPPEN));
    return wert && typeof wert === 'object' && !Array.isArray(wert) ? wert : {};
  } catch (e) { return {}; }
}

// aktionen: uebersicht(knopf) oeffnet das Profil, museum() wechselt die Seite, tonGeaendert() haelt den Knopf beim Malen gleich
export function zeigeHauptseite(wurzel, spielstand, aktionen) {
  const beschaeftigt = new Set();      // Quest-Plaetze (und 'geschenk'), deren Muenzen gerade fliegen: so lange ruht die Gold-Anzeige
  const karten = new Map();            // Bild-Kennung -> Karte
  const plaetze = [];                  // die drei Quest-Karten
  let neues = false;                   // 'da' oder 'neuLaden': steht bei Kroki
  let goldZahl = null, goldLauf = 0, ausgegeben = false, tipps = 0, letzterSpruch = '', spruchT = 0;

  /* ---------- Kopf ---------- */
  const levelZahl = el('span');
  const levelKnopf = knopf('start-level', '', () => aktionen.uebersicht(levelKnopf), [levelZahl]);
  levelKnopf.setAttribute('aria-haspopup', 'dialog');
  const goldText = el('b', 'gold-zahl');
  const goldFeld = el('div', 'goldfeld', '', [muenze(), goldText]);
  const museumKnopf = knopf('pille start-museum', '', () => aktionen.museum(), [
    svg('', '<path d="M3 9.5 12 4l9 5.5M5 11v7m4.7-7v7m4.6-7v7M19 11v7M3 20.5h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
    el('span', '', 'Museum')
  ]);
  const tonKnopf = knopf('pille start-ton', '', () => { if (spielstand.gesperrt()) return; ton.schalten(!ton.istAn()); zeigeTon(); aktionen.tonGeaendert(); }, [
    svg('', '<path d="M4 9h4l5-4v14l-5-4H4z"/><path class="laut" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="stumm" d="m16.5 9.5 5 5m0-5-5 5"/>')
  ]);
  function zeigeTon() {
    tonKnopf.classList.toggle('aus', !ton.istAn());
    tonKnopf.setAttribute('aria-label', ton.istAn() ? 'Ton aus' : 'Ton an');
  }
  const kopf = el('header', 'start-kopf', '', [el('div', 'spalte', '', [levelKnopf, goldFeld, museumKnopf, tonKnopf])]);

  /* ---------- Kroki ---------- */
  const krokiBild = el('img');
  krokiBild.alt = '';
  setzeBild(krokiBild, 'bilder/kroki/vorn.webp');
  const kroki = knopf('kroki', '', antippen, [el('span', 'kroki-atmet', '', [krokiBild])]);
  kroki.setAttribute('aria-label', 'Kroki antippen');
  const blase = el('div', 'blase');
  blase.setAttribute('role', 'status');
  // Die einmalige Anrechnung steht anstelle der Sprechblase, bis sie auf den Knopf tippt
  const geschenkText = el('p');
  const danke = knopf('haupt danke', NACHZAHLUNG_TEXTE.knopf, nimmGeschenk);
  const geschenk = el('div', 'blase geschenk', '', [geschenkText, danke]);
  geschenk.setAttribute('role', 'group');
  geschenk.setAttribute('aria-label', 'Geschenk von Kroki');
  geschenk.hidden = true;
  const buehne = el('div', 'buehne', '', [blase, geschenk, kroki]);

  function zeichneGeschenk() {
    const n = spielstand.nachzahlung();
    geschenk.hidden = !n;
    blase.hidden = !!n;
    if (n) geschenkText.textContent = fuelle(n.titel ? NACHZAHLUNG_TEXTE.text : NACHZAHLUNG_TEXTE.ohneTitel, n);
  }
  // Das Gold der Anrechnung ist schon gebucht, die Anzeige zaehlt es erst beim Antippen dazu. Hat sie vorher Gold
  // ausgegeben, gilt der echte Stand: So steht nie eine Zahl da, die zu wenig oder unter null ist.
  function goldSoll() {
    const gold = spielstand.stand().gold, offen = spielstand.nachzahlung()?.gold ?? 0;
    return ausgegeben || gold < offen ? gold : gold - offen;
  }
  function nimmGeschenk() {
    const von = danke.getBoundingClientRect();
    beschaeftigt.add('geschenk');
    // false: Die Meldung bleibt stehen
    if (!spielstand.bestaetigeNachzahlung()) { beschaeftigt.delete('geschenk'); return; }
    zeichneGeschenk();
    ton.muenzen();
    huepfen();
    blase.classList.remove('liebe');
    sage(wahl(KROKI.belohnt));
    const flug = ruhig.matches ? 0 : fliegeMuenzen(von);
    setTimeout(() => zaehleGold(goldSoll()), flug * .65);
    setTimeout(() => { beschaeftigt.delete('geschenk'); zeichne(); }, flug + 350);
    kroki.focus({ preventScroll: true });
  }

  function sage(inhalt, dauer = KROKI.spruchDauer) {
    clearTimeout(spruchT);
    blase.replaceChildren(inhalt);
    blase.animate([{ opacity: 0, scale: ruhig.matches ? 1 : .9 }, { opacity: 1, scale: 1 }], { duration: 220, easing: 'ease-out' });
    spruchT = dauer ? setTimeout(() => { spruchT = 0; lage(); }, dauer) : 0;
  }
  // Was gerade ansteht
  function lage() {
    if (spruchT) return;
    blase.classList.remove('liebe');
    if (neues) {
      if (blase.firstElementChild?.dataset.neues !== neues) blase.replaceChildren(neuesKnopf());
      return;
    }
    const fertig = spielstand.quests().filter(q => q.abholbereit).length, bilder = spielstand.bilder();
    const text = fertig === 1 ? KROKI.eineFertig : fertig ? KROKI.mehrereFertig
      : bilder.every(b => b.fertig) && !spielstand.paketHinweis() ? KROKI.alles
      : spielstand.zuletzt() ? KROKI.weiter : KROKI.beginn;
    if (blase.textContent !== text) blase.replaceChildren(text);
  }
  function wackeln() {
    if (ruhig.matches) return;
    kroki.animate([0, -7, 6, -4, 3, 0].map(w => ({ rotate: w + 'deg' })), { duration: 620, easing: 'ease-in-out' });
  }
  function huepfen() {
    if (ruhig.matches) return;
    kroki.animate([{ translate: '0 0' }, { translate: '0 -22px' }, { translate: '0 0' }, { translate: '0 -10px' }, { translate: '0 0' }], { duration: 800, easing: 'ease-in-out' });
  }
  function antippen() {
    wackeln();
    if (!geschenk.hidden) return;        // seine Blase ist gerade nicht zu sehen
    if (++tipps % KROKI.liebeJedes === 0) {
      const liebe = el('img', 'liebe-bild');
      liebe.alt = 'Ich liebe dich';
      setzeBild(liebe, 'bilder/kroki/ich-liebe-dich.webp');
      blase.classList.add('liebe');
      return sage(liebe);
    }
    blase.classList.remove('liebe');
    letzterSpruch = wahl(KROKI.sprueche.filter(t => t !== letzterSpruch));
    sage(letzterSpruch);
  }

  /* ---------- Neue Bilder ---------- */
  function neuesKnopf() {
    const laden = neues === 'neuLaden';
    const k = knopf('neues', '', () => {
      if (laden) return location.reload();
      neues = false;
      clearTimeout(spruchT);
      spruchT = 0;
      lage();
      zeigeAbschnitt(bilderKopf);
      kroki.focus({ preventScroll: true });
    }, [
      el('span', '', laden ? PAKET_TEXTE.neuLadenText : PAKET_TEXTE.neuDa),
      el('span', 'neues-tun', laden ? PAKET_TEXTE.neuLadenKnopf : PAKET_TEXTE.neuDaTun)
    ]);
    k.dataset.neues = neues;
    return k;
  }
  // Nur auf der Hauptseite. Gezeigt gilt als gesehen: Beim naechsten Besuch ist die Meldung weg
  async function fragNeues() {
    const r = await spielstand.neueInhalte();
    if (!r || wurzel.hidden || !geschenk.hidden) return;
    if (r === 'da') spielstand.bestaetigeInhalte();
    neues = r;
    lage();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !wurzel.hidden) fragNeues(); });

  /* ---------- Verschlossene Bilder ---------- */
  const hinweis = paketHinweisTeil(spielstand, { nachOeffnen: zeigeNeue });
  function zeigeAbschnitt(teil) {
    teil.scrollIntoView({ block: 'start', behavior: ruhig.matches ? 'auto' : 'smooth' });
  }
  // nach dem Oeffnen: zur ersten Kategorie mit neuen Bildern
  function zeigeNeue(vorher) {
    const k = spielstand.kategorien().find(k => k.bilder.some(id => !vorher.has(id)));
    const a = k && abschnitte.get(k.id);
    if (!a) return;
    a.teil.querySelector('button')?.focus({ preventScroll: true });
    zeigeAbschnitt(a.teil);
  }

  /* ---------- Quests ---------- */
  const questListe = el('ul', 'quests');

  function questKarte(q, platz) {
    const balken = el('i');
    const stand = el('span', 'quest-stand');
    const abholen = knopf('haupt abholen', 'Abholen', () => hole(platz));
    // Die Belohnung der grossen Quest waechst mit jedem fertigen Bild (B-024)
    const ep = document.createTextNode(''), gold = document.createTextNode('');
    const karte = el('li', 'quest' + (q.gross ? ' gross' : ''), '', [
      q.gross ? el('span', 'quest-marke', 'Große Quest') : '',
      el('b', 'quest-text', q.text),
      el('div', 'balken', '', [balken]),
      el('div', 'quest-fuss', '', [
        stand,
        el('span', 'lohn', '', [el('span', '', '', [ep]), el('span', 'lohn-gold', '', [muenze(), gold])])
      ]),
      abholen
    ]);
    karte.dataset.quest = q.id;
    karte.aktualisiere = neu => {
      stand.textContent = `${neu.stand} / ${neu.ziel}`;
      ep.data = `+${neu.ep} EP`;
      gold.data = `+${neu.gold}`;
      balken.style.width = Math.min(100, neu.stand / neu.ziel * 100) + '%';
      karte.classList.toggle('bereit', neu.abholbereit);
      abholen.hidden = !neu.abholbereit;
    };
    karte.aktualisiere(q);
    return karte;
  }
  function zeichneQuests() {
    spielstand.quests().forEach((q, platz) => {
      if (beschaeftigt.has(platz)) return;
      const da = plaetze[platz];
      if (da?.dataset.quest === q.id) return da.aktualisiere(q);
      const neu = plaetze[platz] = questKarte(q, platz);
      if (da) da.replaceWith(neu); else questListe.append(neu);
    });
  }
  function hole(platz) {
    const karte = plaetze[platz];
    if (beschaeftigt.has(platz)) return;
    const von = karte.querySelector('.abholen').getBoundingClientRect();
    beschaeftigt.add(platz);
    const r = spielstand.holeQuestAb(karte.dataset.quest);
    if (!r) { beschaeftigt.delete(platz); return zeichne(); }
    karte.classList.add('geholt');
    karte.querySelector('.abholen').disabled = true;
    ton.muenzen();
    huepfen();
    blase.classList.remove('liebe');
    sage(wahl(KROKI.belohnt));
    const flug = ruhig.matches ? 0 : fliegeMuenzen(von);
    setTimeout(() => zaehleGold(goldSoll()), flug * .65);
    setTimeout(async () => {
      await karte.animate(ruhig.matches ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '60px 0' }],
        { duration: 260, fill: 'forwards', easing: 'ease-in' }).finished;
      beschaeftigt.delete(platz);
      const q = spielstand.quests()[platz], neu = plaetze[platz] = questKarte(q, platz);
      karte.replaceWith(neu);
      neu.animate(ruhig.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '-60px 0' }, { opacity: 1, translate: '0 0' }],
        { duration: 420, easing: 'ease-out' });
      zeichne();
      if (r.level) feiereLevel(r);
    }, flug + 350);
  }
  // Muenzen vom Knopf zum Goldstand; liefert die Flugdauer
  function fliegeMuenzen(von) {
    const nach = goldFeld.querySelector('svg').getBoundingClientRect();
    const x = von.left + von.width / 2 - 12, y = von.top + von.height / 2 - 12;
    for (let k = 0; k < 9; k++) {
      const m = el('span', 'flugmuenze', '', [muenze()]);
      wurzel.append(m);
      const sx = x + (Math.random() - .5) * 90, sy = y - 20 - Math.random() * 40;
      m.animate([
        { transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 1 },
        { transform: `translate(${sx}px,${sy}px) scale(1.15)`, opacity: 1, offset: .3 },
        { transform: `translate(${nach.left}px,${nach.top}px) scale(.9)`, opacity: 1 }
      ], { duration: 700, delay: k * 45, easing: 'ease-in-out', fill: 'both' }).finished.then(() => {
        m.remove();
        goldFeld.animate([{ scale: 1.1 }, { scale: 1 }], { duration: 140 });
      });
    }
    return 1060;
  }
  function setzeGold(wert) { goldZahl = wert; goldText.textContent = wert; goldFeld.setAttribute('aria-label', `${wert} Gold`); }
  function zaehleGold(ziel) {
    const lauf = ++goldLauf, von = goldZahl, beginn = performance.now();
    if (ruhig.matches) return setzeGold(ziel);
    const schritt = jetzt => {
      if (lauf !== goldLauf) return;
      const t = Math.min(1, Math.max(0, (jetzt - beginn) / 600));
      setzeGold(Math.round(von + (ziel - von) * t));
      if (t < 1) requestAnimationFrame(schritt);
    };
    requestAnimationFrame(schritt);
  }
  // Neues Level durch eine Quest: dazu das Level-Gold und, wenn einer dazukam, der neue Titel
  function feiereLevel({ level, levelLohn, titel }) {
    const banner = el('div', 'levelfeier', '', [el('b', '', `Level ${level}!`)]);
    if (levelLohn) banner.append(el('span', 'levelfeier-gold', '', [muenze(), fuelle(LEVEL_TEXTE.gold, { gold: levelLohn })]));
    if (titel) banner.append(el('span', 'levelfeier-titel', fuelle(LEVEL_TEXTE.neuerTitel, { titel })));
    banner.setAttribute('role', 'status');
    wurzel.querySelector('.levelfeier')?.remove();
    wurzel.append(banner);
    ton.levelAuf();
    const dauer = titel ? LEVEL_TEXTE.titelDauer : ANZEIGE.levelFeier + 400;
    banner.animate(ruhig.matches
      ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .85 }, { opacity: 0 }]
      : [{ opacity: 0, scale: .5 }, { opacity: 1, scale: 1.1, offset: .15 }, { opacity: 1, scale: 1, offset: .25 }, { opacity: 1, scale: 1, offset: .85 }, { opacity: 0, scale: 1.05 }],
      { duration: dauer, fill: 'forwards' }).finished.then(() => banner.remove());
  }

  /* ---------- Weiter malen ---------- */
  const weiterBild = el('img');
  weiterBild.alt = '';
  const weiterTitel = el('span');
  let weiterId = null, weiterQuelle = null;
  const weiter = knopf('weiter', '', () => spielstand.oeffne(weiterId), [
    el('span', 'weiter-bild', '', [weiterBild]),
    el('span', 'weiter-text', '', [el('b', '', 'Weiter malen'), weiterTitel]),
    svg('weiter-pfeil', '<path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')
  ]);
  function zeichneWeiter(bilder) {
    const id = spielstand.zuletzt();
    const b = bilder.find(b => b.id === id && b.frei && b.anteil < 1 && !(b.fertig && !b.gemalt));
    weiter.hidden = !b;
    if (!b) return;
    // der echte Malstand (B-042), ohne Vorschaubild nur die Linien; auch fuer dasselbe Bild kann es ein neues geben
    const vorschau = spielstand.vorschau(b.id), quelle = vorschau ?? `bilder/${b.id}/linien.png`;
    if (quelle !== weiterQuelle) {
      if (weiterId !== b.id) leereBild(weiterBild);     // nie kurz das andere Bild unter diesem Titel
      (vorschau ? setzeDaten : setzeBild)(weiterBild, quelle);
    }
    weiterId = b.id;
    weiterQuelle = quelle;
    weiterTitel.textContent = b.titel;
  }

  /* ---------- Bildauswahl ---------- */
  const auswahl = el('div', 'auswahl');
  const abschnitte = new Map();        // Kategorie-Kennung -> Abschnitt
  const klappen = liesKlappen();       // { Kategorie-Kennung: offen }, ohne Eintrag offen
  const zaehler = el('span', 'zaehler');
  // Vorschauen werden erst geladen, wenn die Karte in die Naehe des Bildschirms kommt
  const sichtbar = new IntersectionObserver(eintraege => {
    for (const e of eintraege) if (e.isIntersecting) {
      sichtbar.unobserve(e.target);
      karten.get(e.target.dataset.bild).lade();
    }
  }, { rootMargin: '200px' });

  function bildKarte(b) {
    // Unten die Linien, darueber die Farbe: das fertige Bild oder das Vorschaubild des echten Malstands (B-042)
    const linien = el('img', 'linien'), farbe = el('img', 'farbe');
    linien.alt = farbe.alt = '';
    farbe.hidden = true;
    const blatt = el('span', 'blatt ' + (b.w / b.h > .8 ? 'breit' : 'hoch'), '', [linien, farbe]);
    blatt.style.aspectRatio = `${b.w} / ${b.h}`;
    const preis = el('span', 'preis');
    const riegel = el('span', 'riegel', '', [schloss(), preis]);
    const marke = el('span', 'marke', 'Fertig');
    const titel = el('b', 'karte-titel', b.titel), info = el('span', 'karte-info'), balken = el('i');
    const taste = knopf('karte-tipp', '', () => tippeBild(b.id), [
      el('span', 'passe', '', [blatt, riegel, marke]),
      titel,
      el('span', 'balken', '', [balken]),
      info
    ]);
    const umtausch = knopf('karte-zurueck', '', () => frageZurueck(b.id), [
      svg('', '<path d="M9 7 4.5 11.5 9 16M5 11.5h9a5 5 0 0 1 0 10h-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
      el('span', '', AUSWAHL.zurueckgeben)
    ]);
    const li = el('li', 'karte', '', [taste, umtausch]);
    li.dataset.bild = b.id;
    const gemaltBild = `bilder/${b.id}/gemalt.jpg`;
    // soll: gemaltBild, die Daten-Adresse der Vorschau oder null. hat: was im <img> steht
    let geladen = false, soll = null, hat = null;
    function zeigeFarbe() {
      if (!geladen || soll === hat) return;
      hat = soll;
      farbe.hidden = !soll;
      if (!soll) leereBild(farbe);
      else if (soll === gemaltBild) setzeBild(farbe, soll);
      else setzeDaten(farbe, soll);
    }
    const karte = {
      li,
      lade() {
        geladen = true;
        setzeBild(linien, `bilder/${b.id}/linien.png`);
        zeigeFarbe();
      },
      // kurzer Blick auf das fertige Bild, nachdem es freigeschaltet wurde
      blick() {
        const kurz = el('img', 'farbe blick');
        kurz.alt = '';
        blatt.append(kurz);
        setzeBild(kurz, gemaltBild)
          .then(() => kurz.animate([{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: 2200, fill: 'forwards' }).finished)
          .then(() => kurz.remove());
      },
      aktualisiere(n) {
        const fertig = !!n.fertig, prozent = n.gemalt ? Math.max(1, Math.floor(n.anteil * 100)) : 0;
        const anteil = fertig && !n.gemalt ? 1 : n.anteil;
        li.classList.toggle('gesperrt', !n.frei);
        li.classList.toggle('fertig', fertig);
        li.dataset.gemalt = n.gemalt;
        riegel.hidden = n.frei;
        marke.hidden = !fertig;
        preis.replaceChildren(muenze(), String(n.preis));
        balken.parentElement.classList.toggle('leer', !n.frei);
        balken.style.width = anteil * 100 + '%';
        info.textContent = !n.frei ? (n.fehlt ? `Noch ${n.fehlt} Gold` : 'Du kannst es freischalten')
          : fertig && (!n.gemalt || n.anteil === 1) ? 'Hängt im Museum' : n.gemalt ? `${prozent} % ausgemalt` : 'Noch leer';
        taste.setAttribute('aria-label', n.frei ? `${n.titel}, ${info.textContent}. Zum Malen öffnen`
          : `${n.titel}, gesperrt, kostet ${n.preis} Gold. Freischalten`);
        umtausch.hidden = !n.rueckgabe;
        umtausch.setAttribute('aria-label', `${n.titel} ${AUSWAHL.zurueckgeben.toLowerCase()}`);
        soll = !n.frei ? null : fertig && (!n.gemalt || n.anteil === 1) ? gemaltBild : spielstand.vorschau(b.id);
        zeigeFarbe();
      }
    };
    return karte;
  }
  // Ein Abschnitt je Kategorie: Ueberschrift mit Zaehler, darunter die Karten
  function abschnitt(k) {
    const titel = el('span', 'kategorie-titel'), zahl = el('span', 'zaehler');
    const liste = el('ul', 'raster'), klappe = el('div', 'klappe', '', [liste]);
    klappe.id = 'kategorie-' + abschnitte.size;
    let kopfzeile, taste = null, lauf = null;
    if (k.klappbar) {
      let offen = klappen[k.id] !== false;
      taste = knopf('klapp-knopf', '', () => {
        offen = !offen;
        klappen[k.id] = offen;
        try { localStorage.setItem(KLAPPEN, JSON.stringify(klappen)); } catch (e) {}
        taste.setAttribute('aria-expanded', offen);
        bewege(offen);
      }, [titel, zahl, svg('klapp-pfeil', '<path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')]);
      taste.setAttribute('aria-expanded', offen);
      taste.setAttribute('aria-controls', klappe.id);
      klappe.hidden = !offen;
      kopfzeile = el('h3', 'kategorie-kopf', '', [taste]);
    } else {
      kopfzeile = el('h3', 'kategorie-kopf fest', '', [titel, zahl]);
    }
    // Ruhig auf- und zuschieben. Ein zweiter Tipp waehrenddessen faengt von der sichtbaren Hoehe aus an.
    function bewege(offen) {
      const von = klappe.hidden ? 0 : klappe.getBoundingClientRect().height;
      lauf?.cancel();
      klappe.hidden = false;
      klappe.inert = !offen;
      if (ruhig.matches) { klappe.hidden = !offen; return; }
      const nach = offen ? liste.getBoundingClientRect().height : 0;
      klappe.style.overflow = 'hidden';
      lauf = klappe.animate([{ height: von + 'px', opacity: von ? 1 : 0 }, { height: nach + 'px', opacity: offen ? 1 : 0 }],
        { duration: 280, easing: 'ease-in-out', fill: 'forwards' });
      lauf.onfinish = () => {
        klappe.hidden = !offen;
        klappe.style.overflow = '';
        lauf.cancel();
        lauf = null;
      };
    }
    const teil = el('section', 'kategorie', '', [kopfzeile, klappe]);
    teil.dataset.kategorie = k.id;
    return { teil, titel, zahl, liste, kopfzeile, klappe, klappbar: k.klappbar };
  }
  // Nur verschieben, was nicht schon richtig steht: So bleiben Fokus und Scroll-Position
  const ordne = (eltern, kinder) => {
    kinder.forEach((kind, i) => { if (eltern.children[i] !== kind) eltern.insertBefore(kind, eltern.children[i] ?? null); });
    while (eltern.children.length > kinder.length) eltern.lastChild.remove();
  };
  function zeichneBilder(bilder) {
    const nach = new Map(bilder.map(b => [b.id, b])), kategorien = spielstand.kategorien();
    // Ohne brauchbare kategorien.json gibt es nur die Sammel-Kategorie: dann ohne Ueberschrift
    const ohne = kategorien.length === 1 && kategorien[0].id === 'weitere';
    const teile = kategorien.map(k => {
      let a = abschnitte.get(k.id);
      if (!a || a.klappbar !== k.klappbar) abschnitte.set(k.id, a = abschnitt(k));
      a.titel.textContent = k.titel;
      a.zahl.textContent = fertigText(k.bilder.map(id => nach.get(id)));
      a.kopfzeile.hidden = ohne;
      if (ohne) a.klappe.hidden = false;
      ordne(a.liste, k.bilder.map(id => {
        let karte = karten.get(id);
        if (!karte) {
          karten.set(id, karte = bildKarte(nach.get(id)));
          sichtbar.observe(karte.li);
        }
        karte.aktualisiere(nach.get(id));
        return karte.li;
      }));
      return a.teil;
    });
    ordne(auswahl, teile);
    for (const [id, karte] of karten) if (!nach.has(id)) { sichtbar.unobserve(karte.li); karten.delete(id); }
    zaehler.textContent = fertigText(bilder);
  }
  function tippeBild(id) {
    const b = spielstand.bilder().find(b => b.id === id);
    if (b.frei) spielstand.oeffne(id); else frage(b);
  }

  /* ---------- Rueckfrage beim Freischalten ---------- */
  const dialogTitel = el('h2'), dialogText = el('p');
  dialogTitel.id = 'frageTitel';
  const dialogBild = el('img');
  dialogBild.alt = '';
  const dialogMasse = el('p', 'frage-masse');
  const ja = knopf('haupt frage-ja', 'Freischalten', bestaetige);
  const nein = knopf('pille frage-nein', '', schliesseFrage);
  const kasten = el('div', 'frage-kasten', '', [el('span', 'frage-bild', '', [dialogBild]), dialogTitel, dialogText, dialogMasse, el('div', 'frage-knoepfe', '', [nein, ja])]);
  kasten.setAttribute('role', 'dialog');
  kasten.setAttribute('aria-modal', 'true');
  kasten.setAttribute('aria-labelledby', 'frageTitel');
  const dialog = el('div', 'frage frage-kauf', '', [kasten]);
  dialog.hidden = true;
  dialog.onclick = e => { if (e.target === dialog) schliesseFrage(); };
  // Der Fokus bleibt in der Rueckfrage
  dialog.onkeydown = e => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    (document.activeElement === nein && !ja.hidden ? ja : nein).focus();
  };
  let gefragt = null;

  function frage(b) {
    gefragt = b.id;
    const reicht = !b.fehlt;
    dialogTitel.textContent = reicht ? `Für ${b.preis} Gold freischalten?` : `Dir fehlen noch ${b.fehlt} Gold`;
    dialogText.textContent = reicht ? `„${b.titel}“ wartet auf dich.` : `„${b.titel}“ kostet ${b.preis} Gold. Gold bekommst du für geschaffte Quests.`;
    ja.hidden = !reicht;
    nein.textContent = reicht ? 'Abbrechen' : 'Alles klar';
    dialogMasse.textContent = fuelle(AUSWAHL.masse, b);
    // das fertige Bild, gross, aber in Grau (seiten.css): Sie sieht das Motiv, die Farben bleiben die Ueberraschung (E-081)
    dialogBild.classList.remove('da');
    dialogBild.removeAttribute('src');
    dialogBild.alt = `So sieht „${b.titel}“ fertig aus`;
    dialogBild.style.aspectRatio = `${b.w} / ${b.h}`;
    dialogBild.style.setProperty('--r', b.w / b.h);
    setzeBild(dialogBild, `bilder/${b.id}/gemalt.jpg`);
    dialog.hidden = false;
    (reicht ? ja : nein).focus({ preventScroll: true });
  }
  function schliesseFrage() {
    if (dialog.hidden) return;
    dialog.hidden = true;
    karten.get(gefragt)?.li.querySelector('button').focus({ preventScroll: true });
  }
  function bestaetige() {
    const id = gefragt, karte = karten.get(id), offen = karte.li.querySelector('.riegel').cloneNode(true);
    dialog.hidden = true;
    const vorher = ausgegeben;
    ausgegeben = true;               // schon hier: schalteFrei zeichnet sofort neu
    if (!spielstand.schalteFrei(id)) { ausgegeben = vorher; return; }
    ton.schlossAuf();
    huepfen();
    blase.classList.remove('liebe');
    sage(KROKI.freigeschaltet);
    // das Schloss springt noch einmal sichtbar auf
    offen.hidden = false;
    offen.classList.add('auf');
    karte.li.querySelector('.passe').append(offen);
    offen.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0, scale: ruhig.matches ? 1 : 1.25 }], { duration: 1300, fill: 'forwards' })
      .finished.then(() => offen.remove());
    karte.li.classList.add('neu');
    setTimeout(() => karte.li.classList.remove('neu'), 2400);
    if (!ruhig.matches) karte.li.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 500, delay: 250 });
    karte.blick();
    karte.li.querySelector('button').focus({ preventScroll: true });
  }

  /* ---------- Zurueckgeben ---------- */
  let umtauschFenster = null, umtauschId = null;
  function schliesseUmtausch(fokus = true) {
    if (!umtauschFenster) return;
    umtauschFenster.remove();
    umtauschFenster = null;
    if (fokus) karten.get(umtauschId)?.li.querySelector('.karte-zurueck').focus({ preventScroll: true });
  }
  function frageZurueck(id) {
    const b = spielstand.bilder().find(b => b.id === id);
    if (!b?.rueckgabe || umtauschFenster) return;
    umtauschId = id;
    const inhalt = [el('p', '', fuelle(AUSWAHL.erstattung, { gold: b.erstattung }))];
    if (b.gemalt > 0) inhalt.push(el('p', 'verlust', b.gemalt === 1 ? AUSWAHL.verlustEins : fuelle(AUSWAHL.verlust, { n: b.gemalt })));
    const behalten = knopf('haupt umtausch-nein', AUSWAHL.behalten, () => schliesseUmtausch());
    const zurueck = knopf('pille umtausch-ja', AUSWAHL.zurueckgeben, () => gibZurueck(id));
    umtauschFenster = fenster('frage-umtausch', fuelle(AUSWAHL.frage, b), inhalt, [behalten, zurueck], () => schliesseUmtausch());
    umtauschFenster.onclick = e => { if (e.target === umtauschFenster) schliesseUmtausch(); };
  }
  function gibZurueck(id) {
    const von = umtauschFenster.querySelector('.umtausch-ja').getBoundingClientRect(), vorher = goldZahl;
    if (!spielstand.gibZurueck(id)) {
      // Das Fenster bleibt und sagt es, sonst saehe es aus wie ein Erfolg
      const [behalten, zurueck] = umtauschFenster.querySelectorAll('button');
      umtauschFenster.querySelector('p').textContent = AUSWAHL.nichtGeklappt;
      umtauschFenster.querySelector('p').setAttribute('role', 'alert');
      umtauschFenster.querySelector('.verlust')?.remove();
      zurueck.hidden = true;
      behalten.textContent = AUSWAHL.verstanden;
      behalten.focus({ preventScroll: true });
      return;
    }
    schliesseUmtausch(false);
    // Das Gold zaehlt sichtbar hoch wie bei einer Quest
    setzeGold(vorher);
    ton.muenzen();
    const flug = ruhig.matches ? 0 : fliegeMuenzen(von);
    setTimeout(() => zaehleGold(goldSoll()), flug * .65);
    huepfen();
    blase.classList.remove('liebe');
    sage(KROKI.zurueckgegeben);
    karten.get(id).li.querySelector('.karte-tipp').focus({ preventScroll: true });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') { schliesseFrage(); schliesseUmtausch(); } });
  const bilderKopf = el('div', 'abschnitt', '', [el('h2', '', 'Deine Bilder'), zaehler]);

  wurzel.replaceChildren(
    kopf,
    el('main', 'spalte start-inhalt', '', [
      el('h1', 'nur-vorlesen', 'Malen nach Zahlen'),
      buehne,
      questListe,
      weiter,
      hinweis.knoten,
      bilderKopf,
      auswahl
    ]),
    dialog
  );

  function zeichne() {
    const s = spielstand.stand(), bilder = spielstand.bilder();
    levelZahl.textContent = s.level;
    levelKnopf.style.setProperty('--lp', s.imLevel / s.bedarf * 100);
    // Der Titel passt nicht mehr in den Kopf, zu sehen ist er in der Uebersicht
    levelKnopf.setAttribute('aria-label', `Level ${s.level}${s.titel ? ', ' + s.titel : ''}, Übersicht öffnen`);
    if (!beschaeftigt.size) { goldLauf++; setzeGold(goldSoll()); }
    zeichneGeschenk();
    zeigeTon();
    zeichneQuests();
    zeichneWeiter(bilder);
    hinweis.zeichne();
    zeichneBilder(bilder);
    lage();
    fragNeues();
  }
  spielstand.beiAenderung(() => { if (!wurzel.hidden) zeichne(); });
  return {
    zeichne,
    verlasse() {
      dialog.hidden = true;
      schliesseUmtausch(false);
      hinweis.schliesse();
      if (neues === 'da') neues = false;
    }
  };
}
