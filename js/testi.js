// Tutte le scritte e le difficolta' del gioco: si cambiano qui senza toccare il resto.

export const NOTTI = [
  {
    titolo: 'Prima notte', sotto: 'Tamiyo ha sparso le crocchette.', crocchette: 26, inGiardino: 4, secondi: 320,
    prima: 20, ogni: [20, 28], pazienza: 38, strizzoni: { primo: [28, 45], ogni: [85, 115] }, scatolette: false, eliVelocita: 92, vista: 4.5, udito: 0,
    ansia: 0.5, buio: [74, 84, 138], torcia: 128,
  },
  {
    titolo: 'Seconda notte', sotto: 'È più buio. E la cena era pesante.', crocchette: 32, inGiardino: 5, secondi: 390,
    prima: 16, ogni: [20, 29], pazienza: 36, strizzoni: { primo: [26, 42], ogni: [78, 105] }, scatolette: true, eliVelocita: 102, vista: 5.2, udito: 2,
    ansia: 0.6, buio: [50, 58, 108], torcia: 116,
  },
  {
    titolo: 'Ultima notte', sotto: 'Luna piena. Nessuno dorme più.', crocchette: 38, inGiardino: 6, secondi: 410,
    prima: 11, ogni: [16, 24], pazienza: 32, strizzoni: { primo: [22, 38], ogni: [72, 98] }, scatolette: true, eliVelocita: 114, vista: 5.8, udito: 2.6,
    ansia: 0.72, buio: [88, 102, 158], torcia: 124,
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

export const BOLLE = {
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
