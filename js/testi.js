// Tutte le scritte e le difficolta' del gioco: si cambiano qui senza toccare il resto.

// insieme = quante cose possono essere aperte nello stesso momento; calma = quanto tempo in piu' (o in meno) danno le faccende;
// spinta = secondi che Tamiyo ci mette a buttare giu' il vaso; severa = una faccenda dimenticata costa una luna
export const NOTTI = [
  {
    titolo: 'Prima notte', sotto: 'Tamiyo ha sparso le crocchette.', crocchette: 26, inGiardino: 4, secondi: 400,
    prima: 18, ogni: [24, 32], pazienza: 42, strizzoni: { primo: [28, 45], ogni: [85, 115] }, scatolette: false, eliVelocita: 90, vista: 4.3, udito: 0,
    ansia: 0.45, buio: [74, 84, 138], torcia: 130, insieme: 1,
    faccende: { prima: 30, ogni: [54, 72], calma: 1.3, spinta: 12, severa: false, tipi: ['vaso', 'telefono'] },
  },
  {
    titolo: 'Seconda notte', sotto: 'È più buio. E sta per piovere.', crocchette: 32, inGiardino: 5, secondi: 510,
    prima: 14, ogni: [32, 42], pazienza: 38, strizzoni: { primo: [26, 42], ogni: [78, 105] }, scatolette: true, eliVelocita: 104, vista: 5.2, udito: 2,
    ansia: 0.54, buio: [50, 58, 108], torcia: 116, insieme: 2,
    faccende: { prima: 24, ogni: [50, 66], calma: 1.35, spinta: 9.5, severa: false, tipi: ['vaso', 'telefono', 'palla', 'buio', 'lavatrice'] },
  },
  {
    titolo: 'Ultima notte', sotto: 'Luna piena. Nessuno dorme più.', crocchette: 38, inGiardino: 6, secondi: 600,
    prima: 10, ogni: [36, 46], pazienza: 38, strizzoni: { primo: [22, 38], ogni: [72, 98] }, scatolette: true, eliVelocita: 116, vista: 5.8, udito: 2.6,
    ansia: 0.6, buio: [80, 92, 148], torcia: 120, insieme: 3,
    faccende: { prima: 18, ogni: [50, 66], calma: 1.6, spinta: 8, severa: true, tipi: ['vaso', 'telefono', 'palla', 'buio', 'lavatrice', 'divano'] },
  },
];

export const OGGETTI = [
  ['il caricatore', 'Caricatore'], ["un asciugamano", 'Asciugamano'], ['il telecomando', 'Telecomando'],
  ["un bicchiere d'acqua", 'Acqua'], ['il plaid', 'Plaid'], ['le chiavi', 'Chiavi'], ['gli occhiali', 'Occhiali'],
  ['il telefono', 'Telefono'], ['il portafoglio', 'Portafoglio'],
];

// scheda = riga fissa in alto finche' la richiesta e' aperta; bolla = fumetto corto sopra la testa
export const RICHIESTE = {
  crocchini: { chi: 'gatto', bolla: 'Miao!', scheda: 'Vuole un crocchino' },
  coccole: { chi: 'gatto', bolla: 'Prrr?', scheda: 'Vuole le coccole' },
  scatoletta: { chi: 'gatto', bolla: 'MIAAAO!', scheda: 'Vuole la scatoletta (in giardino)' },
  attenzioni: { chi: 'eli', bolla: 'Ale?', scheda: 'Vuole un abbraccio' },
  aiuto: { chi: 'eli', bolla: 'Mi aiuti?', scheda: 'Vuole una mano' },
  luci: { chi: 'eli', bolla: 'Ale, le luci!', scheda: 'Luci di Natale' },
};

// le faccende di casa: scheda in alto, a seconda di come va
export const FACCENDE = {
  vaso: 'Ferma Tamiyo: il vaso cade!', cocci: 'Raccogli i cocci', palla: 'Acchiappa la palla di pelo', buio: 'Riaccendi il contatore',
  telefono: 'Zittisci il telefono', lavatrice: 'Svuota la lavatrice', panni: 'Stendi i panni in giardino',
  plaid: 'Eli dorme: prendi il plaid', eli: 'Coprila, in punta di piedi',
};

export const BOLLE = {
  aleBuio: ['Chi ha spento?', 'Il contatore!', 'Ci mancava!'],
  aleVaso: ['Preso!', 'Tamiyo, no!', 'Al volo!'],
  eliCerca: ['Ale?', 'Dove sei?', 'Aleee?', 'Amore?'],
  eliGrazie: ['Grazie amore!', 'Che bello averti!', 'Mi hai salvata!'],
  eliDelusa: ['Uffa, Ale!', 'Non mi ascolti mai!'],
  eliBagno: ['Ops! Scusa!', 'Ma... la porta?'],
  gattoFelice: ['Prrr prrr', 'Prrrrr!'],
  gattoOffesa: ['Pfff.', 'Hmpf!'],
  aleAffanno: ['Non ce la faccio!', 'Troppe cose!'],
  alePancia: ['Uhhh...', 'Il bagno!', 'Ngh...'],
  aleStrizzone: ['Che strizzone!', 'Oddio, la pancia!', 'Non ora, pancia!'],
  aleSollievo: ['Ahhh!', 'Che sollievo!'],
  aleVisto: ['Glup!'],
};

// una riga sola, la prima volta che serve davvero
export const CONSIGLI = {
  muovi: { tocco: 'Trascina il dito dove vuoi per camminare', tasti: 'Cammina con le frecce o WASD' },
  piano: { tocco: 'Spingi poco il dito: cammini in punta di piedi', tasti: 'Tieni Maiusc: cammini in punta di piedi' },
  stanza: { tocco: 'Stanza pulita: si accende la luce!', tasti: 'Stanza pulita: si accende la luce!' },
  crocchino: { tocco: 'Tocca il pulsante per darle un crocchino', tasti: 'Premi SPAZIO per darle un crocchino' },
  tieni: { tocco: 'Tieni premuto il pulsante', tasti: 'Tieni premuto SPAZIO' },
  aiuto: { tocco: 'Segui la freccia gialla', tasti: 'Segui la freccia gialla' },
  vaso: { tocco: 'Corri al vaso prima che cada', tasti: 'Corri al vaso prima che cada' },
  cocci: { tocco: 'Vai ai cocci e tieni premuto il pulsante', tasti: 'Vai ai cocci e tieni premuto SPAZIO' },
  palla: { tocco: 'Rincorri la palla di pelo e acchiappala', tasti: 'Rincorri la palla di pelo e acchiappala' },
  buio: { tocco: 'Vai al contatore e tocca il pulsante', tasti: 'Vai al contatore e premi SPAZIO' },
  telefono: { tocco: 'Raggiungi il telefono e tocca il pulsante', tasti: 'Raggiungi il telefono e premi SPAZIO' },
  lavatrice: { tocco: 'Vai in bagno e svuota la lavatrice', tasti: 'Vai in bagno e svuota la lavatrice' },
  stendi: { tocco: 'Porta i panni allo stendino e tieni premuto', tasti: 'Porta i panni allo stendino e tieni SPAZIO' },
  divano: { tocco: 'Portale il plaid senza correre vicino a lei', tasti: 'Portale il plaid: vicino a lei tieni Maiusc' },
  caffe: { tocco: "Caffè: per un po' corri più forte", tasti: "Caffè: per un po' corri più forte" },
  pantofole: { tocco: "Pantofole: per un po' non ti sente nessuno", tasti: "Pantofole: per un po' non ti sente nessuno" },
  luci: { tocco: 'Vai alla freccia verde e tocca il pulsante', tasti: 'Vai alla freccia verde e premi SPAZIO' },
  bagno: { tocco: 'Segui la freccia azzurra: bagno!', tasti: 'Segui la freccia azzurra: bagno!' },
  letto: { tocco: 'Finite! Corri al letto!', tasti: 'Finite! Corri al letto!' },
  primaBagno: { tocco: 'Prima il bagno, poi il letto', tasti: 'Prima il bagno, poi il letto' },
};

export const FINALE = [
  'Le crocchette finiscono, noi no.', 'Tamiyo approva. Con riserva.', 'Gli occhiali erano in testa. Come sempre.',
  'Il bagno può aspettare. Noi no.', 'Anche stanotte, insieme.', 'Dormi, che domani si ricomincia.',
  'Ti porto il portafoglio quando vuoi.', 'Eli ha sempre ragione. Quasi sempre. Va bene, sempre.',
  'Buonanotte, amore. E buonanotte a Tamiyo.', 'Non ero calcolato. Per fortuna.',
];

export const SCONFITTE = {
  lune: { titolo: 'Notte insonne', frase: 'Eli: «Sai che ti amo, vero?» Ale: «No, non lo so.»' },
  sole: { titolo: "È sorto il sole", frase: 'Le crocchette sono ancora lì. Tamiyo vuole la colazione.' },
};
