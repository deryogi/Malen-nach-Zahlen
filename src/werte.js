// Zahlenwerte des Spiels. Nur Daten, keine Logik.

// Power-ups: Es erscheint immer nur eines. Gezaehlt werden nur getippte Felder, nicht gewischte oder geschenkte
export const POWERUPS = {
  abFeldern: 55,          // fruehestens nach so vielen getippten Feldern in dieser Sitzung
  chance: 1 / 50,         // danach Wahrscheinlichkeit je getipptem Feld
  abstand: 65,            // mindestens so viele getippte Felder seit dem Ende des letzten Power-ups
  restFelder: 15,         // keines mehr, wenn weniger Felder offen sind
  sichtbar: 12,           // Sekunden, die es ueber den Bildschirm wandert
  nichtDieLetzten: 2,     // so viele zuletzt erschienene bleiben aussen vor; bleibt nichts uebrig, nur das letzte
  neueZuerst: true,       // auf dem Geraet noch nie erschienene Arten haben Vorrang
  randleuchten: .8,       // Sekunden beim Antippen (Stern: die ganze Wirkung)
  ansichtFahrt: .6,       // Sekunden: Herausfahren, wenn ein Helfer ausserhalb des Ausschnitts malt
  gewicht: { stern: 3, gluehwuermchen: 0, eimer: 2, kroki: 3, goldtopf: 1 }   // 0 = erscheint nicht (Gluehwuermchen seit E-080)
};

// Stern: Wer ihn antippt, malt fuer kurze Zeit durch Wischen
export const STERN = {
  wirkung: 3,             // Sekunden Wischmodus
  warnung: .7,            // so viele Sekunden vor Schluss blinkt das Leuchten und die Melodie wird leiser
  wischAlleFarben: true,  // false: der Wisch malt nur die gewaehlte Farbe
  abtast: 6,              // Wischweg wird alle so viele CSS-Pixel auf Felder geprueft
  ploppAbstand: 45        // Millisekunden zwischen zwei Toenen beim Wischen
};

// Gluehwuermchen: laesst alle offenen Felder der gewaehlten Farbe leuchten
export const GLUEHWUERMCHEN = {
  wirkung: 10,            // Sekunden
  mindestens: 5,          // offene Felder der gewaehlten Farbe, damit es erscheint
  puls: 1.6,              // Sekunden je Atemzug
  scheinMindestens: 14    // CSS-Pixel: so gross ist der Schein auch ganz herausgezoomt
};
// Farbeimer: malt Felder der gewaehlten Farbe
export const EIMER = { felder: 15, mindestens: 10, takt: .25 };   // takt: Sekunden je Feld
// Kroki kommt zu Besuch und malt Felder in ihren eigenen Farben. Am Ende sagt er einen der Sprueche
export const KROKI_MALT = {
  felder: 10,
  mindestens: 10,         // Felder, die er malen darf, damit er erscheint
  takt: .6,               // Sekunden je Feld
  laufen: .7,             // Anteil des Takts, den er zum Feld unterwegs ist
  sprueche: ['Mjam, bunt schmeckt am besten.', 'Schnapp! Das war lecker.', 'Ich hab dir ein bisschen geholfen.',
    'Den Rest schaffst du, ich glaub an dich.', 'Bis bald, ich guck dir weiter zu.']
};
// Goldtopf: doppelte EP je selbst gemaltem Feld und Muenzen
export const GOLDTOPF = {
  wirkung: 60,            // Sekunden
  restFelder: 100,        // offene Felder im Bild, damit er erscheint
  epFaktor: 2,            // auf die EP je Feld samt Serienbonus, nicht auf Farbe oder Bild fertig
  muenzenSofort: 3,
  muenzChance: 1 / 10,    // je gemaltem Feld
  muenzenHoechstens: 12,  // je Topf, die sofortigen eingerechnet
  goldJeMuenze: 1,
  satz: 'Der Goldtopf hat dir {gold} Gold gebracht.'
};
// Felder, die ein Helfer malt (Farbeimer, Kroki): So viele je Farbe bleiben offen, damit das letzte von Hand kommt
export const GESCHENKT = { laesstJeFarbe: 1 };

// Ein Satz je Power-up, beim ersten Erscheinen auf diesem Geraet
export const POWERUP_HINWEISE = {
  stern: `Ein Stern! Tipp ihn an, dann malst du ${STERN.wirkung} Sekunden lang durch Wischen alle Farben.`,
  gluehwuermchen: `Ein Glühwürmchen! Tipp es an, dann leuchten ${GLUEHWUERMCHEN.wirkung} Sekunden lang alle offenen Felder deiner Farbe.`,
  eimer: `Ein Farbeimer! Tipp ihn an, dann malt er bis zu ${EIMER.felder} Felder deiner Farbe für dich.`,
  kroki: `Kroki kommt zu Besuch! Tipp ihn an, dann schnappt er zu und malt ${KROKI_MALT.felder} Felder für dich.`,
  goldtopf: 'Ein Goldtopf! Tipp ihn an, dann gibt jedes Feld eine Minute lang doppelte EP und manchmal eine Münze.'
};

// Erfahrungspunkte
export const EP = {
  feld: { druck: 10, palette: 15, wisch: 15 },   // je Feld, nach Art der Farbwahl (langes Druecken, Palette, Stern)
  geschenk: 5,            // je Feld, das ein Power-up malt, ohne Serienbonus
  farbeFertig: 50,
  bildFertig: 500,
  rueckwirkend: 10        // je Feld, das schon gemalt war, bevor es EP gab
};
// Serie: Felder in Folge ohne Fehlgriff
export const SERIE = {
  zeigenAb: 5,
  bonus: [{ ab: 10, ep: 2 }, { ab: 25, ep: 4 }, { ab: 50, ep: 6 }]   // aufsteigend, zusaetzliche EP je Feld
};
// Von Level n nach n+1 braucht es grund + zuwachs * (n - 1) EP
export const LEVEL = { grund: 300, zuwachs: 150 };

// Belohnung je Level (B-028): Gold beim Erreichen von Level n ist gold + n / plusJe (abgerundet), alle titelAlle Level
// kommen titelGold und ein neuer Titel dazu. rueck...: einmalige Anrechnung fuer Level, die vor dieser Regel erreicht waren
export const LEVEL_LOHN = { gold: 5, plusJe: 10, titelAlle: 5, titelGold: 25, rueckJeLevel: 5, rueckHoechstens: 300 };
// Titel: liste[0] ab Level 5, dann alle LEVEL_LOHN.titelAlle Level der naechste. Danach ohne Ende "Hueterin ..." in der
// Reihenfolge von folge, ab der zweiten Runde mit Zahl
export const TITEL = {
  liste: [
    'Kleckserin', 'Farbentupferin', 'Pinselfreundin', 'Buntstiftheldin', 'Farbensammlerin',
    'Krokis Malfreundin', 'Farbenflüsterin', 'Regenbogenmalerin', 'Mondscheinmalerin', 'Pinselkünstlerin',
    'Blütenmalerin', 'Wolkenmalerin', 'Krokis Lieblingsmalerin', 'Farbenfee', 'Meisterin der kleinen Felder',
    'Sonnenstrahlmalerin', 'Sternenmalerin', 'Pinselzauberin', 'Wellenmalerin', 'Krokis Hofmalerin',
    'Morgenrotmalerin', 'Laternenmalerin', 'Träumerin am Pinsel', 'Farbenkomponistin', 'Nordlichtmalerin',
    'Schneeflockenmalerin', 'Glücksmalerin', 'Waldlichtmalerin', 'Galeristin', 'Große Pinselmeisterin',
    'Farbkapitänin', 'Seerosenmalerin', 'Glühwürmchenfreundin', 'Königin der Palette', 'Himmelsmalerin',
    'Traumfängerin', 'Zauberin der tausend Farben', 'Krokis rechte Pfote', 'Farbenkaiserin', 'Krokis Herzensmalerin'
  ],
  vorsatz: 'Hüterin',
  folge: [
    'der Pinsel', 'der Farbtöpfe', 'des Regenbogens', 'der Seerosen', 'der Laternen',
    'des Morgenrots', 'der Schmetterlinge', 'des Mondscheins', 'der Wolken', 'der Sterne',
    'der Pusteblumen', 'des Waldlichts', 'der Glühwürmchen', 'der Schneeflocken', 'des Nordlichts',
    'der Wellen', 'der Träume', 'der Galerie', 'des Gartens', 'von Krokis Herz'
  ]
};
export const LEVEL_TEXTE = {
  gold: '+{gold} Gold',
  neuerTitel: 'Neuer Titel: {titel}',
  naechsterTitel: 'Nächster Titel bei Level {level}: {titel}',
  titelDauer: 2400        // Millisekunden: so lange steht das Level-Banner mit neuem Titel (sonst ANZEIGE.levelFeier)
};
// Einmalige Anrechnung der schon erreichten Level: Kroki sagt es auf der Hauptseite, bis sie auf den Knopf tippt
export const NACHZAHLUNG_TEXTE = {
  text: 'Kroki hat nachgezählt: Level {level}, {titel}! Dafür bekommst du {gold} Gold.',
  ohneTitel: 'Kroki hat nachgezählt: Level {level}! Dafür bekommst du {gold} Gold.',
  knopf: 'Danke, Kroki'
};
// Kleine Etappen (B-037): bei 10, 20 ... 90 % der Felder, je Bild und Etappe nur einmal
export const ETAPPEN = { anzahl: 9, muenzen: 3 };
export const FUNKELN = { dauer: 1200 };   // Millisekunden am Fortschrittsbalken
// Erfolge in der Uebersicht: Die Gruppe ergibt sich aus "wert", die Reihenfolge der Stufen aus werte und "ab"
export const ERFOLG_GRUPPEN = [
  { id: 'felder', titel: 'Gemalte Felder', werte: ['felder'] },
  { id: 'bilder', titel: 'Fertige Bilder', werte: ['bildAnteil', 'bilderFertig'] },
  { id: 'farben', titel: 'Fertige Farben', werte: ['farbenFertig'] },
  { id: 'serie', titel: 'Serie', werte: ['laengsteSerie'] },
  { id: 'palette', titel: 'Palette', werte: ['palettenFelder'] },
  { id: 'sterne', titel: 'Sterne', werte: ['sterne'] }
];
export const ALLES_GESCHAFFT = 'Alles geschafft';

// Wie die Belohnungen angezeigt werden (Zeiten in Millisekunden)
export const ANZEIGE = {
  epSichtbar: 1200,       // so lange stehen gewonnene EP am Level-Kreis; was in dieser Zeit dazukommt, wird addiert
  levelFeier: 1400,
  levelFunken: 14,
  erfolgDauer: 2600       // so lange steht die Karte eines Achievements
};

// Achievements: erreicht, sobald der Zaehler "wert" im Profil den Stand "ab" hat.
// bildAnteil ist der gemalte Anteil des offenen Bildes (0 bis 1).
export const ACHIEVEMENTS = [
  { id: 'erstesFeld', titel: 'Erster Klecks', text: 'Das erste Feld ausgemalt', wert: 'felder', ab: 1 },
  { id: 'felder100', titel: 'Warm gemalt', text: '100 Felder ausgemalt', wert: 'felder', ab: 100 },
  { id: 'felder500', titel: 'Pinselprofi', text: '500 Felder ausgemalt', wert: 'felder', ab: 500 },
  { id: 'farbe1', titel: 'Farbe komplett', text: 'Eine Farbe ganz ausgemalt', wert: 'farbenFertig', ab: 1 },
  { id: 'serie25', titel: 'Im Fluss', text: '25 Felder in Folge ohne Fehlgriff', wert: 'laengsteSerie', ab: 25 },
  { id: 'serie100', titel: 'Traumhand', text: '100 Felder in Folge ohne Fehlgriff', wert: 'laengsteSerie', ab: 100 },
  { id: 'halbesBild', titel: 'Halbzeit', text: 'Ein Bild zur Hälfte ausgemalt', wert: 'bildAnteil', ab: .5 },
  { id: 'bild1', titel: 'Meisterwerk', text: 'Das erste Bild fertig gemalt', wert: 'bilderFertig', ab: 1 },
  { id: 'palette100', titel: 'Gute Wahl', text: '100 Felder mit einer Farbe aus der Palette', wert: 'palettenFelder', ab: 100 },
  { id: 'stern1', titel: 'Sternstunde', text: 'Den ersten Stern eingesammelt', wert: 'sterne', ab: 1 },
  // Weitere Stufen fuer lange Sitzungen (E-054). Neue Stufen immer hinten anhaengen: Kennungen stehen im Spielstand.
  { id: 'felder2000', titel: 'Fleißpinsel', text: '2.000 Felder ausgemalt', wert: 'felder', ab: 2000 },
  { id: 'felder5000', titel: 'Farbenmeer', text: '5.000 Felder ausgemalt', wert: 'felder', ab: 5000 },
  { id: 'felder10000', titel: 'Zehntausend Kleckse', text: '10.000 Felder ausgemalt', wert: 'felder', ab: 10000 },
  { id: 'felder25000', titel: 'Unermüdlich', text: '25.000 Felder ausgemalt', wert: 'felder', ab: 25000 },
  { id: 'felder50000', titel: 'Der Pinsel glüht', text: '50.000 Felder ausgemalt', wert: 'felder', ab: 50000 },
  { id: 'felder100000', titel: 'Hunderttausend!', text: '100.000 Felder ausgemalt', wert: 'felder', ab: 100000 },
  { id: 'felder250000', titel: 'Legende am Pinsel', text: '250.000 Felder ausgemalt', wert: 'felder', ab: 250000 },
  { id: 'bild3', titel: 'Kleine Galerie', text: '3 Bilder fertig gemalt', wert: 'bilderFertig', ab: 3 },
  { id: 'bild5', titel: 'Fünf an der Wand', text: '5 Bilder fertig gemalt', wert: 'bilderFertig', ab: 5 },
  { id: 'bild10', titel: 'Eigene Ausstellung', text: '10 Bilder fertig gemalt', wert: 'bilderFertig', ab: 10 },
  { id: 'bild25', titel: 'Museumsflügel', text: '25 Bilder fertig gemalt', wert: 'bilderFertig', ab: 25 },
  { id: 'bild50', titel: 'Großes Museum', text: '50 Bilder fertig gemalt', wert: 'bilderFertig', ab: 50 },
  { id: 'bild100', titel: 'Hundert Meisterwerke', text: '100 Bilder fertig gemalt', wert: 'bilderFertig', ab: 100 },
  { id: 'farben10', titel: 'Zehn auf einen Streich', text: '10 Farben ganz ausgemalt', wert: 'farbenFertig', ab: 10 },
  { id: 'farben50', titel: 'Farbkasten leer', text: '50 Farben ganz ausgemalt', wert: 'farbenFertig', ab: 50 },
  { id: 'farben100', titel: 'Regenbogen', text: '100 Farben ganz ausgemalt', wert: 'farbenFertig', ab: 100 },
  { id: 'farben500', titel: 'Farbenrausch', text: '500 Farben ganz ausgemalt', wert: 'farbenFertig', ab: 500 },
  { id: 'farben1000', titel: 'Tausend Farben', text: '1.000 Farben ganz ausgemalt', wert: 'farbenFertig', ab: 1000 },
  { id: 'serie250', titel: 'Ruhige Hand', text: '250 Felder in Folge ohne Fehlgriff', wert: 'laengsteSerie', ab: 250 },
  { id: 'serie500', titel: 'Wie im Schlaf', text: '500 Felder in Folge ohne Fehlgriff', wert: 'laengsteSerie', ab: 500 },
  { id: 'serie1000', titel: 'Unfehlbar', text: '1.000 Felder in Folge ohne Fehlgriff', wert: 'laengsteSerie', ab: 1000 },
  { id: 'palette500', titel: 'Treffsicher', text: '500 Felder mit einer Farbe aus der Palette', wert: 'palettenFelder', ab: 500 },
  { id: 'palette2000', titel: 'Farbgefühl', text: '2.000 Felder mit einer Farbe aus der Palette', wert: 'palettenFelder', ab: 2000 },
  { id: 'palette10000', titel: 'Palettenprofi', text: '10.000 Felder mit einer Farbe aus der Palette', wert: 'palettenFelder', ab: 10000 },
  { id: 'palette50000', titel: 'Palettenlegende', text: '50.000 Felder mit einer Farbe aus der Palette', wert: 'palettenFelder', ab: 50000 },
  { id: 'stern5', titel: 'Sternenjagd', text: '5 Sterne eingesammelt', wert: 'sterne', ab: 5 },
  { id: 'stern10', titel: 'Sternenregen', text: '10 Sterne eingesammelt', wert: 'sterne', ab: 10 },
  { id: 'stern25', titel: 'Sternenhimmel', text: '25 Sterne eingesammelt', wert: 'sterne', ab: 25 },
  { id: 'stern50', titel: 'Milchstraße', text: '50 Sterne eingesammelt', wert: 'sterne', ab: 50 },
  { id: 'stern100', titel: 'Sternenmeer', text: '100 Sterne eingesammelt', wert: 'sterne', ab: 100 }
];

// Quests: immer die grosse und so viele kleine wie "kleine" aus dem Vorrat. wert sagt, was zaehlt.
export const QUESTS = {
  kleine: 2,
  gross: { id: 'bild', text: 'Male ein Bild fertig', wert: 'bild', ziel: 1, ep: 500, gold: 100 },
  vorrat: [
    { id: 'felder60', text: 'Male 60 Felder', wert: 'felder', ziel: 60, ep: 100, gold: 15 },
    { id: 'farben3', text: 'Mach 3 Farben fertig', wert: 'farben', ziel: 3, ep: 120, gold: 20 },
    { id: 'serie30', text: 'Schaffe eine Serie von 30', wert: 'serie', ziel: 30, ep: 150, gold: 20 },
    { id: 'stern1', text: 'Sammle ein Power-up ein', wert: 'stern', ziel: 1, ep: 100, gold: 25 },
    { id: 'palette40', text: 'Male 40 Felder mit einer Farbe aus der Palette', wert: 'palette', ziel: 40, ep: 100, gold: 15 },
    { id: 'halb', text: 'Bring ein Bild auf 50 %', wert: 'halb', anteil: .5, ziel: 1, ep: 200, gold: 30 }
  ]
};

// Bilder freischalten: die leichtesten sind von Anfang an offen. Jedes weitere kostet halb so viel, wie ein fertiges Bild
// einbringt (QUESTS.gross.gold): ein fertiges Bild bezahlt zwei neue (E-070), und niemand bleibt ohne Gold haengen (E-035). zuschlag: Aufpreis je Platz, derzeit keiner
export const FREISCHALTEN = { anfangsFrei: 3, preis: 50, zuschlag: 0 };
// Umtausch (B-036): Ein gekauftes Bild laesst sich zurueckgeben, solange der gemalte Anteil der Felder darunter liegt
export const UMTAUSCH = { hoechstens: .1 };
// Bildauswahl (B-033): Bilder ohne Eintrag in bilder/kategorien.json stehen in dieser Sammel-Kategorie am Ende
// wartezeit: so viele Millisekunden wartet der Start hoechstens auf die Datei, danach geht es ohne Kategorien weiter
export const KATEGORIEN = { weitere: { id: 'weitere', titel: 'Weitere Bilder' }, wartezeit: 3500 };
// Bilder-Pakete (0003). wartezeit: so viele Millisekunden hoechstens je Datei (Verzeichnis, Manifest), dann
// geht es ohne sie weiter. nachsehen: fruehestens so lange nach dem letzten Mal wird das Verzeichnis noch einmal
// geholt, um neue Inhalte zu bemerken
export const PAKETE = { wartezeit: 8000, nachsehen: 10 * 60 * 1000 };
// Die Zeile zum Foto, die beim fertigen Bild erscheint: so viele Zeichen hoechstens
export const MOMENT = { hoechstens: 200 };
// Das einzige Bild der Spielstaende aus der Zeit vor der Bildauswahl
export const ERSTES_BILD = '001';

// Vorschaubild des Malstands fuer die Karte (B-042). seite: laengste Seite in Bildpunkten, linie: Strichbreite der
// Feldgrenzen in Bildpunkten des Vorschaubilds. qualitaet: JPEG-Stufen der Reihe nach, bis das Bild samt
// Daten-Adresse hoechstens "hoechstens" Zeichen hat, sonst bleibt die letzte
export const VORSCHAUBILD = { seite: 360, linie: .6, hoechstens: 25600, qualitaet: [.75, .65, .55, .45, .35] };

// Rand um gemalte Felder
export const RAND = {
  breite: .8,        // CSS-Pixel
  hoechstens: 1.4,   // Bildpunkte: im ganzen Bild wird der Rand nicht dicker als das
  dunkler: .25,      // Anteil, um den der Rand dunkler ist als das Feld
  dunkelAb: .18,     // Farben unter dieser Helligkeit (0 bis 1) bekommen stattdessen einen helleren Rand
  heller: .22        // Anteil Richtung Weiss
};

// Kroki, der Questgeber auf der Hauptseite
export const KROKI = {
  liebeJedes: 5,           // bei jedem so vielten Antippen erscheint "Ich liebe dich"
  spruchDauer: 3800,       // Millisekunden, danach sagt Kroki wieder, was ansteht
  eineFertig: 'Eine Quest ist fertig, hol dir die Belohnung!',
  mehrereFertig: 'Quests sind fertig, hol dir die Belohnungen!',
  weiter: 'Schön, dass du da bist. Malen wir weiter?',
  beginn: 'Hallo du! Such dir ein Bild aus.',
  alles: 'Alles ausgemalt. Du bist großartig!',
  belohnt: ['Juhu, gut gemacht!', 'Das hast du dir verdient.', 'Schnapp! Alles für dich.'],
  freigeschaltet: 'Ein neues Bild! Ich bin gespannt.',
  zurueckgegeben: 'Kein Problem. Such dir in Ruhe ein anderes aus.',
  sprueche: [
    'Hihi, das kitzelt!',
    'Schön, dass du da bist.',
    'Ich halte dir den Platz warm.',
    'Mach es dir gemütlich.',
    'Ein Feld nach dem anderen.',
    'Grün ist übrigens eine sehr gute Farbe.',
    'Hast du heute schon etwas getrunken?',
    'Ich schau dir so gern beim Malen zu.'
  ]
};

// Bildauswahl, Rueckfrage beim Kauf und Zurueckgeben eines Bildes (B-033, B-036)
export const AUSWAHL = {
  fertigZahl: '{fertig} von {alle} fertig',
  masse: '{felder} Felder · {farben} Farben',
  zurueckgeben: 'Zurückgeben',
  behalten: 'Behalten',
  frage: '„{titel}“ zurückgeben?',
  erstattung: 'Du bekommst {gold} Gold zurück.',
  verlust: 'Die {n} gemalten Felder in diesem Bild gehen verloren.',
  verlustEins: 'Das eine gemalte Feld in diesem Bild geht verloren.',
  nichtGeklappt: 'Das ging gerade nicht. Es wurde nichts verändert.',
  verstanden: 'Alles klar'
};

// Hinweise ueber der ganzen Seite
export const MELDUNGEN = {
  nichtGespeichert: 'Dein Stand kann gerade nicht gespeichert werden. Was du jetzt malst, ist nach dem Schließen vielleicht weg. '
    + 'Oft hilft es, Speicher freizugeben oder den privaten Modus zu verlassen.',
  neuerStand: 'Du hattest das Spiel noch woanders offen. Hier ist der neueste Stand.',
  neuerStandDauer: 4500   // Millisekunden
};

// Spielstand per Link oder Text-Code auf ein anderes Geraet mitnehmen (unten in der Uebersicht)
export const UEBERTRAGEN = {
  titel: 'Spielstand übertragen',
  wozu: 'Dein Spielstand wird automatisch auf diesem Gerät gespeichert. Hier kannst du ihn auf ein anderes Gerät mitnehmen.',
  exportieren: 'Exportieren',
  importieren: 'Importieren',
  zuletzt: 'Zuletzt exportiert:',
  exportTitel: 'Dein Link',
  exportHilfe: 'Öffne den Link auf dem anderen Gerät. Dort fragt das Spiel nach, bevor es etwas ersetzt.',
  linkTeilen: 'Link teilen',
  linkKopieren: 'Link kopieren',
  linkFeld: 'Link zu deinem Spielstand',
  codeHilfe: 'Läuft das Spiel über das Symbol auf dem Home-Bildschirm, kopiere den Code und füge ihn dort unter „Importieren“ ein.',
  codeFeld: 'Dein Code',
  codeKopieren: 'Code kopieren',
  kopiert: 'Kopiert',
  vonHand: 'Das Kopieren hat nicht geklappt. Der Text ist markiert, du kannst ihn von Hand kopieren.',
  teilenFehler: 'Das Teilen hat nicht geklappt. Du kannst stattdessen kopieren.',
  importTitel: 'Link oder Code einfügen',
  einfuegen: 'Einfügen',
  pruefen: 'Prüfen',
  gruende: {
    leer: 'Das Feld ist noch leer. Füge zuerst deinen Link oder Code ein.',
    unlesbar: 'Hier ist kein Spielstand zu finden.',
    beschaedigt: 'Der Code ist unvollständig oder verändert. Bitte kopiere ihn noch einmal ganz.',
    zuNeu: 'Der Code stammt aus einer neueren Version des Spiels. Lade die Seite neu und versuche es noch einmal.'
  },
  linkTitel: 'Spielstand aus dem Link',
  linkFehlerTitel: 'Das hat nicht geklappt',
  allesKlar: 'Alles klar',
  imCode: 'Im Code',
  hier: 'Auf diesem Gerät',
  zeilen: { level: 'Level', gold: 'Gold', bilderFertig: 'Fertige Bilder', bilderAngefangen: 'Angefangene Bilder', felder: 'Gemalte Felder' },
  ersetzt: 'Der Stand auf diesem Gerät wird durch den Stand aus dem Code ersetzt.',
  geraetWeiter: 'Achtung: Auf diesem Gerät ist schon mehr gemalt als im Code. ',
  uebernehmen: 'Übernehmen',
  abbrechen: 'Abbrechen',
  fehlgeschlagen: 'Das hat nicht geklappt. Es wurde nichts verändert.',
  zurueck: 'Vorherigen Stand zurückholen',
  zurueckFrage: 'Vorherigen Stand zurückholen?',
  zurueckText: 'Der Stand von vor dem Import kommt zurück. Der jetzige wird aufgehoben, mit demselben Knopf holst du ihn wieder.',
  zurueckJa: 'Zurückholen',
  neuLaden: 'Wird neu geladen …',
  neuLadenHaengt: 'Bitte lade die Seite neu.'
};

// Das verschlossene Foto-Paket: Hinweis auf der Hauptseite, Einfuegen, Oeffnen und neue Bilder (B-029).
// Die Saetze zu beschaedigt und falsch stehen in Entscheidung 0003.
const PASST_NICHT = 'Dieser Code passt nicht mehr. Lass dir den neuen schicken.';
export const PAKET_TEXTE = {
  karte: 'Ein Teil deiner Bilder ist noch verschlossen',
  karteTun: 'Antippen und Code einfügen',
  neuerCodeTun: 'Antippen und neuen Code einfügen',
  hinweis: {
    netz: 'Ein Teil deiner Bilder lädt gerade nicht. Später noch einmal.',
    kaputt: 'Ein Teil deiner Bilder lässt sich gerade nicht öffnen. Später noch einmal.',
    zuNeu: 'Für einen Teil deiner Bilder muss das Spiel neu geladen werden.',
    schluessel: PASST_NICHT
  },
  gruende: {
    unlesbar: 'Hier ist kein Code zu finden.',
    beschaedigt: 'Der Code ist unvollständig, bitte noch einmal ganz kopieren.',
    falsch: PASST_NICHT,
    netz: 'Diese Bilder laden gerade nicht. Später noch einmal.',
    zuNeu: 'Dafür muss das Spiel einmal neu geladen werden.'
  },
  uebersichtKnopf: 'Code für Bilder einfügen',
  einfuegenTitel: 'Code einfügen',
  einfuegenText: 'Füge hier den Code ein, den du bekommen hast.',
  platzhalter: 'Lange tippen und „Einfügen“ wählen',
  vonHand: 'Tippe lange in das Feld und wähle „Einfügen“.',
  moment: 'Einen Moment …',
  oeffnen: 'Öffnen',
  schonOffen: 'Diese Bilder sind schon offen.',
  geoeffnet: 'Paket geöffnet',
  nichtGeoeffnet: 'Noch nicht geöffnet',
  einBild: '1 Bild',
  bilder: '{n} Bilder',
  ansehen: 'Bilder ansehen',
  fuerDieApp: 'Spielst du über das Symbol auf dem Home-Bildschirm? Die App dort braucht den Code eigens. Kopiere ihn und füge ihn dort ein.',
  neuDa: 'Neue Bilder sind da!',
  neuDaTun: 'Ansehen',
  neuLadenText: 'Es gibt Neues zum Malen.',
  neuLadenKnopf: 'Neu laden'
};
