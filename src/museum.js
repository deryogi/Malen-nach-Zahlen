// Das Museum: Alle fertigen Bilder haengen im Rahmen unter einer Bilderleuchte, fuer die uebrigen haengen leere Rahmen.
import { el, knopf, svg, setzeBild, paketHinweisTeil } from './bausteine.js';

// Messing-Arm mit laenglichem Schirm, darunter der warme Spalt der Lampe
const leuchte = () => svg('leuchte', `
  <defs><linearGradient id="messing" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f6dc94"/><stop offset=".45" stop-color="#c9a24c"/><stop offset="1" stop-color="#6f5420"/></linearGradient></defs>
  <rect x="52" y="1" width="16" height="7" rx="3.5" fill="url(#messing)"/>
  <rect x="58" y="7" width="4" height="10" fill="url(#messing)"/>
  <path d="M8 27c0-8 6-12 14-12h76c8 0 14 4 14 12z" fill="url(#messing)"/>
  <rect x="7" y="26" width="106" height="3.5" rx="1.75" fill="#8a6a2b"/>
  <rect class="gluehen" x="14" y="29.5" width="92" height="3" rx="1.5" fill="#fff3c4"/>`, '0 0 120 34');

const datum = iso => {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
};

// aktionen: zurueck() fuehrt zur Hauptseite
export function zeigeMuseum(wurzel, spielstand, aktionen) {
  const zurueck = knopf('museum-zurueck', '', () => aktionen.zurueck(), [
    svg('', '<path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')
  ]);
  zurueck.setAttribute('aria-label', 'Zurück zur Hauptseite');
  const zahl = el('span', 'zaehler');
  const hinweis = el('p', 'museum-hinweis');
  const wand = el('ul', 'galerie');
  // Solange Bilder verschlossen sind, darf es nicht nach Verlust aussehen: derselbe Hinweis wie auf der Hauptseite
  const verschlossen = paketHinweisTeil(spielstand, { nachOeffnen: () => { wurzel.scrollTop = 0; zurueck.focus({ preventScroll: true }); } });

  /* ---------- Grossansicht ---------- */
  const grossBild = el('img'), grossTitel = el('h2'), grossDatum = el('p'), grossMoment = el('p', 'moment-zeile');
  grossTitel.id = 'grossTitel';
  const gemaelde = knopf('', 'Gemälde', () => zeige('gemalt.jpg'));
  const foto = knopf('', 'Foto', () => zeige('foto.jpg'));
  const zu = knopf('gross-zu', 'Schließen', schliesse);
  const gross = el('div', 'grossansicht', '', [
    zu,
    el('div', 'gross-rahmen', '', [grossBild]),
    grossTitel, grossDatum, grossMoment,
    el('div', 'umschalter', '', [gemaelde, foto])
  ]);
  gross.setAttribute('role', 'dialog');
  gross.setAttribute('aria-modal', 'true');
  gross.setAttribute('aria-labelledby', 'grossTitel');
  gross.hidden = true;
  gross.onclick = e => { if (e.target === gross) schliesse(); };
  // Der Fokus bleibt in der Grossansicht
  gross.onkeydown = e => {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const folge = [zu, gemaelde, foto];
    folge[(folge.indexOf(document.activeElement) + (e.shiftKey ? 2 : 1)) % 3].focus();
  };
  let offen = null, von = null;

  function zeige(datei) {
    grossBild.classList.remove('da');
    setzeBild(grossBild, `bilder/${offen.id}/${datei}`);
    grossBild.alt = (datei === 'foto.jpg' ? 'Foto: ' : 'Gemälde: ') + offen.titel;
    gemaelde.setAttribute('aria-pressed', datei === 'gemalt.jpg');
    foto.setAttribute('aria-pressed', datei === 'foto.jpg');
  }
  function oeffne(b, quelle) {
    offen = b; von = quelle;
    grossTitel.textContent = b.titel;
    grossDatum.textContent = 'Fertig am ' + datum(b.fertig);
    grossMoment.textContent = b.moment;
    grossMoment.hidden = !b.moment;
    gross.classList.toggle('mit-moment', !!b.moment);
    grossBild.removeAttribute('src');
    grossBild.style.aspectRatio = `${b.w} / ${b.h}`;
    grossBild.style.setProperty('--r', b.w / b.h);
    zeige('gemalt.jpg');
    gross.hidden = false;
    zu.focus({ preventScroll: true });
  }
  function schliesse() {
    if (gross.hidden) return;
    gross.hidden = true;
    von?.focus({ preventScroll: true });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') schliesse(); });

  /* ---------- Wand ---------- */
  const sichtbar = new IntersectionObserver(eintraege => {
    for (const e of eintraege) if (e.isIntersecting) {
      sichtbar.unobserve(e.target);
      setzeBild(e.target, e.target.dataset.quelle);
    }
  }, { rootMargin: '250px' });

  function exponat(b) {
    const haengt = !!b.fertig;
    const motiv = el(haengt ? 'img' : 'span', 'motiv');
    motiv.style.aspectRatio = `${b.w} / ${b.h}`;
    const rahmen = el('span', 'rahmen', '', [el('span', 'passepartout', '', [motiv])]);
    const schild = el('span', 'schild', '', haengt ? [el('b', '', b.titel), el('span', '', datum(b.fertig))] : [el('b', '', 'Noch frei')]);
    const inhalt = [leuchte(), rahmen, schild];
    // die Zeile zum Foto (B-033), nur bei Bildern, die haengen
    if (haengt && b.moment) inhalt.push(el('span', 'moment-zeile', b.moment));
    const li = el('li', `exponat ${haengt ? 'haengt' : 'frei-platz'} ${b.w > b.h ? 'quer' : 'hochkant'}`);
    li.dataset.bild = b.id;
    if (!haengt) {
      li.setAttribute('aria-label', 'Leerer Rahmen für ein Bild, das noch fehlt');
      li.append(...inhalt);
      return li;
    }
    motiv.alt = b.titel;
    motiv.dataset.quelle = `bilder/${b.id}/gemalt.jpg`;
    sichtbar.observe(motiv);
    const taste = knopf('', '', () => oeffne(b, taste), inhalt);
    taste.setAttribute('aria-label', `${b.titel}, fertig am ${datum(b.fertig)}. ${b.moment ? b.moment + ' ' : ''}Groß ansehen`);
    li.append(taste);
    return li;
  }

  wurzel.replaceChildren(
    el('header', 'museum-kopf', '', [el('div', 'spalte', '', [zurueck, el('h1', '', 'Museum'), zahl])]),
    el('main', 'museum-wand', '', [el('div', 'spalte', '', [verschlossen.knoten, hinweis, wand])]),
    el('div', 'museum-boden'),
    gross
  );

  function zeichne() {
    const bilder = spielstand.bilder();
    const fertig = bilder.filter(b => b.fertig).sort((a, b) => a.fertig.localeCompare(b.fertig));
    verschlossen.zeichne();
    const zu = !verschlossen.knoten.hidden;
    // "0 von 10" und "noch leer" stimmen nicht, solange ein Teil der Bilder verschlossen ist
    zahl.textContent = zu ? '' : `${fertig.length} von ${bilder.length}`;
    hinweis.textContent = fertig.length || zu ? ''
      : 'Noch sind die Rahmen leer. Male ein Bild fertig, dann hängt es hier und bekommt sein eigenes Licht.';
    hinweis.hidden = !hinweis.textContent;
    sichtbar.disconnect();
    wand.replaceChildren(...[...fertig, ...bilder.filter(b => !b.fertig)].map(exponat));
    wurzel.scrollTop = 0;
  }
  // Ein geoeffnetes Paket haengt seine Bilder gleich auf
  spielstand.beiAenderung(() => { if (!wurzel.hidden) zeichne(); });
  return { zeichne, verlasse: () => { gross.hidden = true; verschlossen.schliesse(); } };
}
