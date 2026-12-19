// Mette insieme tutto: menu, partita, viaggio, salvataggi. Un solo ciclo, con il tempo vero del telefono.
import { Partita } from './regole.js';
import { NOTTI, FINALE, SCONFITTE } from './testi.js';
import { STANZE } from './mappa.js';
import { Disegno } from './disegno.js';
import { Effetti } from './effetti.js';
import { Suono } from './suono.js';
import { Comandi } from './comandi.js';
import { Schermo, stelle } from './schermo.js';
import { Viaggio } from './viaggio.js';
import { periodoNatalizio } from './natale.js';
import { MISSIONI, PREMIO } from './missioni.js';

const $ = (id) => document.getElementById(id);
const FILE = { casa: 'casa.png', mobili: 'mobili.png', ale: 'ale.png', eli: 'eli.png', gatto: 'gatto.png', seduto: 'seduto.png', oggetti: 'oggetti.png',
  faccia_ale: 'faccia_ale.webp', faccia_eli: 'faccia_eli.webp', faccia_tamiyo: 'faccia_tamiyo.webp', aereo: 'aereo.webp', aereo_gatto: 'aereo_gatto.webp', scooter: 'scooter.webp', elisa_corre: 'elisa_corre.webp' };
const CHIAVE = 'crocchette_v3';
const AIUTO = 30, AIUTO_MASSIMO = 60;      // secondi in piu' dalla seconda sconfitta di fila nella stessa notte
const MEZZI = ['aereo', 'scooter', 'aereo_gatto'];

// ------------------------------------------------------------------ salvataggio (se il browser non lo permette si gioca lo stesso)
const salvato = (() => {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(CHIAVE) ?? '{}') ?? {}; } catch { /* vuoto o rovinato: si riparte da zero */ }
  const numero = (v, massimo) => (Number.isFinite(v) ? Math.max(0, Math.min(massimo, Math.floor(v))) : 0);
  const tre = (v, massimo) => [0, 1, 2].map((i) => numero(Array.isArray(v) ? v[i] : 0, massimo));
  return { aperta: numero(s.aperta, 2), stelle: tre(s.stelle, 3), punti: tre(s.punti, 1e7), record: numero(s.record, 1e8), muto: s.muto === true, natale: typeof s.natale === 'boolean' ? s.natale : null, consigli: Array.isArray(s.consigli) ? s.consigli.map(String) : [],
    missioni: Array.isArray(s.missioni) ? s.missioni.filter((m) => Object.hasOwn(MISSIONI, m)) : [], perse: tre(s.perse, 9) };
})();
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(salvato)); } catch { /* navigazione privata */ } };

const suono = new Suono();
const effetti = new Effetti();
let disegno, schermo, comandi, partita = null, viaggio = null, stato = 'carica', t = 0, fermo = 0, battito = 0, tendina = false;
const volanti = [];                       // crocchette che volano verso il contatore

function carica(avanza) {
  return Promise.all(Object.entries(FILE).map(async ([nome, file]) => {
    const img = new Image();
    img.src = `img/${file}`;
    await img.decode();
    avanza();
    return [nome, img];
  })).then(Object.fromEntries);
}

// una crocchetta piu' ricca di quella per PC: tre biscottini dorati con il contorno scuro, si vede su ogni pavimento
function creaCrocca() {
  const a = Object.assign(document.createElement('canvas'), { width: 20, height: 16 }), c = a.getContext('2d');
  for (const [x, y] of [[6, 10], [14, 10], [10, 5]]) {
    c.fillStyle = '#2a1206'; c.fillRect(x - 4, y - 3, 8, 7); c.fillRect(x - 3, y - 4, 6, 9);
    c.fillStyle = '#c97a30'; c.fillRect(x - 3, y - 2, 6, 5); c.fillRect(x - 2, y - 3, 4, 7);
    c.fillStyle = '#ffc56b'; c.fillRect(x - 2, y - 2, 3, 2);
    c.fillStyle = '#8a4a18'; c.fillRect(x, y + 1, 2, 1);
  }
  return a;
}

// ------------------------------------------------------------------ menu
function pagina(html) {
  $('menu').innerHTML = html ? `<section class="pagina">${html}</section>` : '';
  if (comandi && !comandi.tocco) $('menu').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}

const VOLTI = '<div class="volti"><img src="img/faccia_ale.webp" alt="Ale"><img src="img/faccia_tamiyo.webp" alt="Tamiyo" id="tamiyo"><img src="img/faccia_eli.webp" alt="Eli"></div>';

const aNatale = () => salvato.natale ?? periodoNatalizio();

function titolo() {
  stato = 'titolo';
  partita = new Partita(0, { natale: aNatale() });
  disegno.stanzeAccese = {};
  schermo.mostra(false);
  suono.suonaBrano('ninnananna');
  const n = Math.min(salvato.aperta, 2);
  pagina(`${VOLTI}<h1>Non ero calcolato!..<span>Bei tempi!</span></h1>
    <button class="grande" data-notte="${n}">${salvato.aperta ? 'Continua' : 'Gioca'}<small>${NOTTI[n].titolo}</small></button>
    <div class="notti">${NOTTI.map((x, i) => `<button data-notte="${i}" ${i > salvato.aperta ? 'disabled' : ''}>${x.titolo}${stelle(salvato.stelle[i])}</button>`).join('')}</div>
    <div class="fila"><button class="piccolo natale" data-fai="natale" aria-pressed="${aNatale()}">Versione natalizia: ${aNatale() ? 'sì' : 'no'}</button><button class="piccolo" data-fai="muto">${salvato.muto ? 'Accendi il suono' : 'Spegni il suono'}</button></div>
    ${salvato.record ? `<p>Record ${salvato.record}</p>` : ''}`);
}

// lo schermo non si spegne mentre si gioca
async function tieniAcceso() {
  try { if (!tieniAcceso.blocco || tieniAcceso.blocco.released) tieniAcceso.blocco = await navigator.wakeLock?.request('screen'); } catch { /* batteria scarica o non previsto */ }
}

const segreta = (m) => `<p class="segreta"><b>Missione segreta${m.stato === 'fatta' ? ': riuscita!' : m.stato === 'persa' ? ': sfumata' : ''}</b>${m.testo}</p>`;

function pausa() {
  if (stato !== 'gioco') return;
  stato = 'pausa';
  comandi.attivi = false;
  comandi.azzera();
  suono.pausa(true);
  schermo.mostra(false);
  pagina(`<h2>Pausa</h2><p>${NOTTI[partita.indice].titolo}: mancano ${partita.crocchette.length} crocchette.</p>${segreta(partita.missione)}
    <button class="grande" data-fai="riprendi">Riprendi</button>
    <div class="fila"><button class="piccolo" data-notte="${partita.indice}">Ricomincia la notte</button><button class="piccolo" data-fai="muto">${salvato.muto ? 'Accendi il suono' : 'Spegni il suono'}</button><button class="piccolo" data-fai="titolo">Esci</button></div>`);
}

function riprendi() {
  suono.pausa(false);
  schermo.mostra(true);
  pagina('');
  stato = 'gioco';
  comandi.attivi = true;
  tieniAcceso();
}

function risultato() {
  const f = partita.finita, i = partita.indice;
  stato = 'menu';
  schermo.mostra(false);
  comandi.attivi = false;
  if (f.esito !== 'letto') {
    const s = SCONFITTE[f.esito];
    suono.suonaBrano('ninnananna');
    pagina(`${VOLTI}<h2>${s.titolo}</h2><p>${s.frase}</p><p>Mancavano ${partita.crocchette.length} crocchette.${aiuto(i) ? ` La prossima volta hai ${aiuto(i)} secondi in più.` : ''}</p>
      <button class="grande" data-notte="${i}">Riprova</button><div class="fila"><button class="piccolo" data-fai="titolo">Menu</button></div>`);
    return;
  }
  suono.suonaBrano('ninnananna');
  const totale = salvato.punti.reduce((a, b) => a + b, 0), premio = partita.missione.stato === 'fatta' ? PREMIO : 0;
  pagina(`<h2>${NOTTI[i].titolo} fatta!</h2>${stelle(f.stelle, true)}
    <div class="conto"><div>Crocchette e richieste<b>${partita.punti - f.lune - f.tempo - premio}</b></div><div>Ore di sonno salvate<b>${f.lune}</b></div><div>Prima dell'alba<b>${f.tempo}</b></div>${premio ? `<div>Missione segreta<b>${premio}</b></div>` : ''}<div class="totale">Totale<b>${totale}</b></div></div>
    ${segreta(partita.missione)}
    <button class="grande" data-notte="${i + 1}">${NOTTI[i + 1].titolo}<small>${NOTTI[i + 1].sotto}</small></button>
    <div class="fila"><button class="piccolo" data-notte="${i}">Rigioca</button><button class="piccolo" data-fai="titolo">Menu</button></div>`);
  f.stelle && [0, 1, 2].slice(0, f.stelle).forEach((k) => suono.suona('esaudita', { dopo: 0.35 + k * 0.28, tono: k * 3, volume: 0.7 }));
}

function finale() {
  stato = 'finale';
  schermo.mostra(false);
  comandi.attivi = false;
  suono.suonaBrano('ninnananna');
  const totale = salvato.punti.reduce((a, b) => a + b, 0), frase = FINALE[Math.floor(Math.random() * FINALE.length)];
  pagina(`${VOLTI}<h2>${partita.natale ? 'Buonanotte e buon Natale!' : 'Buonanotte!'}</h2><p style="font-size:27px;font-weight:700">Ti amo, tutto qua!</p><p>${frase}</p>
    <div class="conto"><div class="totale" style="border:0;margin:0;padding:0">Punti<b>${totale}</b></div></div>
    <button class="grande" data-fai="titolo">Ancora una notte</button>`);
  finale.miao = 1.2;
}

function miagola() {
  const g = $('tamiyo');
  if (!g) return;
  suono.suona('miao', { volume: 0.9, varia: 0.6 });
  g.classList.add('miagola');
  const r = g.getBoundingClientRect(), b = Object.assign(document.createElement('div'), { className: 'miao', textContent: 'Miao!' });
  b.style.left = `${Math.min(innerWidth - 100, r.right - 30)}px`;
  b.style.top = `${r.top - 26}px`;
  $('menu').append(b);
  setTimeout(() => { b.remove(); g.classList.remove('miagola'); }, 900);
}

// ------------------------------------------------------------------ partita
async function cambia(fai) {
  if (tendina) return;
  tendina = true;
  suono.suona('vola', { volume: 0.5 });
  $('velo').classList.add('su');
  await new Promise((r) => setTimeout(r, 390));
  try { fai(); } finally { $('velo').classList.remove('su'); tendina = false; }
}

const aiuto = (i) => Math.min(AIUTO_MASSIMO, Math.max(0, salvato.perse[i] - 1) * AIUTO);

function inizia(i) {
  pagina('');
  if (i === 0) salvato.punti = [0, 0, 0];             // una nuova storia: il totale riparte
  partita = new Partita(i, { natale: aNatale(), aiuto: aiuto(i), missioni: salvato.missioni });
  effetti.svuota();
  volanti.length = 0;
  disegno.fumetti.svuota();
  disegno.stanzeAccese = {};
  disegno.misura();
  disegno.inquadra(partita, 0, true);
  schermo.nuova(partita);
  schermo.visti = new Set(salvato.consigli);
  schermo.mostra(true);
  schermo.festa(NOTTI[i].titolo, NOTTI[i].sotto);
  schermo.avvisa(`Missione segreta: ${partita.missione.testo}`);
  suono.pausa(false);
  suono.suonaBrano('casa');
  suono.tensione(0);
  comandi.azzera();
  comandi.attivi = true;
  comandi.mosso = false;
  battito = 0;
  stato = 'gioco';
  tieniAcceso();
}

// conta solo se arrivi a letto, come i punti; fatte tutte, si ricomincia
function segnaMissione() {
  const { id, stato: esito } = partita.missione;
  if (esito !== 'fatta') return;
  const fatte = [...new Set([...salvato.missioni, id])];
  salvato.missioni = fatte.length === Object.keys(MISSIONI).length ? [] : fatte;
}

function fineNotte() {
  const f = partita.finita;
  comandi.attivi = false;
  comandi.azzera();
  schermo.comandi(comandi, null);
  salvato.consigli = [...schermo.visti];
  salvato.perse[partita.indice] = f.esito === 'letto' ? 0 : salvato.perse[partita.indice] + 1;
  if (f.esito === 'letto') {
    salvato.punti[partita.indice] = partita.punti;
    salvato.stelle[partita.indice] = Math.max(salvato.stelle[partita.indice], f.stelle);
    salvato.aperta = Math.max(salvato.aperta, Math.min(2, partita.indice + 1));
    salvato.record = Math.max(salvato.record, salvato.punti.reduce((a, b) => a + b, 0));
    segnaMissione();
    partita.nascondiAle = true;
    effetti.fumo(partita.ale.x, partita.ale.y - 20, 14);
    effetti.luccichio(partita.ale.x, partita.ale.y - 24, '#ffe066', 18, 120);
    disegno.fumetti.svuota();
    suono.suona('puf');
    suono.suona('tutte', { dopo: 0.15 });
  }
  salva();
  stato = 'saluto';
  fermo = f.esito === 'letto' ? 1.3 : 1.1;
}

function dopoSaluto() {
  stato = 'attesa';
  if (partita.finita.esito !== 'letto') { cambia(risultato); return; }
  cambia(() => { schermo.mostra(false); viaggio = new Viaggio(disegno, effetti, suono, MEZZI[partita.indice]); stato = 'viaggio'; });
}

function dopoViaggio() {
  if (stato !== 'viaggio') return;
  viaggio.chiudi();
  stato = 'attesa';
  const ultima = partita.indice === 2;
  cambia(() => { viaggio = null; if (ultima) finale(); else risultato(); });
}

const lato = (x) => (x - disegno.cx) / (disegno.vw / 2);
const vicino = (x, y) => Math.max(0.15, 1 - Math.hypot(x - partita.ale.x, y - partita.ale.y) / 330);

const REAZIONI = {
  passo(e) {
    suono.passo(e.pavimento, e.piano);
    if (partita.faccende.potere?.tipo === 'caffe') effetti.polvere(e.x, e.y, '#ffcf8a');
    if (!e.piano) effetti.polvere(e.x, e.y, e.pavimento === 'erba' ? (partita.natale ? 'rgba(240,246,255,.8)' : 'rgba(170,220,140,.5)') : undefined);
    if (!e.piano && partita.notte.udito) effetti.onda(e.x, e.y, 24, 'rgba(255,255,255,.3)');
  },
  porta(e) { suono.suona('porta', { volume: e.piano ? 0.2 : 0.6 }); },
  crocchetta(e) {
    suono.campanella(e.combo);
    effetti.briciole(e.x, e.y);
    effetti.numero(e.x, e.y - 14, `+${e.valore}`, e.combo > 4 ? '#ff9ac6' : '#ffe28a', Math.min(1.5, 1 + e.combo * 0.06));
    const da = disegno.aSchermo(e.x, e.y);
    volanti.push({ t: 0, ...da });
    navigator.vibrate?.(8);
    schermo.zittisci('muovi');
    if ([8, 15, 25].includes(e.combo)) { schermo.festa(`${e.combo} di fila!`); suono.suona('esaudita', { volume: 0.7 }); }
  },
  stanza(e) {
    suono.suona('interruttore', { volume: 0.7 });
    suono.suona('stanza', { dopo: 0.08 });
    suono.faiSpazio(0.7, 0.45);
    schermo.festa(`${STANZE[e.stanza].nome} ${e.stanza.endsWith('a') ? 'pulita' : 'pulito'}!`, '+100');
    schermo.consiglia('stanza');
    effetti.luccichio(partita.ale.x, partita.ale.y - 24, '#ffdf8a', 14, 110);
  },
  tutte() { suono.suona('tutte'); suono.faiSpazio(1, 0.4); schermo.festa('Finite!', 'Corri al letto'); effetti.scossa(0.25); },
  scatoletta(e) { suono.suona('oggetto'); effetti.luccichio(e.x, e.y, '#9fe2ff'); if (e.bonus) effetti.numero(e.x, e.y - 18, '+10 secondi', '#9fe2ff', 1.1); },
  oggetto(e) { suono.suona('oggetto'); effetti.luccichio(e.x, e.y); },
  crocchino(e) { suono.suona('gattino', { volume: 0.8, varia: 1 }); effetti.briciole(e.x, e.y - 12, 9); },
  richiesta(e) { suono.suona('richiesta', { tono: e.chi === 'eli' ? 0 : 5 }); if (e.chi === 'gatto') suono.suona('miao', { volume: 0.5, varia: 1, dopo: 0.15 }); navigator.vibrate?.(25); },
  esaudita(e) {
    suono.suona('esaudita');
    if (e.chi === 'gatto') suono.suona('fusa', { dopo: 0.2 });
    suono.faiSpazio(0.6, 0.5);
    effetti.cuori(e.x, e.y, 9);
    effetti.numero(e.x, e.y - 34, `+${e.valore}`, '#ff9ac6', 1.4);
    navigator.vibrate?.([15, 40, 15]);
  },
  cuore(e) { effetti.cuori(e.x, e.y, 1); },
  offesa() { suono.suona('luna', { volume: 0.4, tono: 7 }); },
  miao() { suono.suona('miao', { varia: 1 }); effetti.scossa(0.12); },
  sospetta() { suono.suona('sospetta'); },
  vista() { suono.suona('vista'); suono.faiSpazio(0.5, 0.5); effetti.scossa(0.2); navigator.vibrate?.(30); if (partita.indice > 0 || salvato.aperta) schermo.consiglia('piano'); },
  chiede() { suono.suona('richiesta', { tono: 3 }); },
  chiama() { const e = partita.eli.piedi(); suono.suona('richiesta', { volume: 0.5 * vicino(e.x, e.y), tono: 7, pan: lato(e.x) }); },
  crampo() { suono.suona('crampo'); effetti.scossa(0.22); effetti.goccia(partita.ale.x, partita.ale.y - 46); },
  luci(e) {
    suono.suona('interruttore');
    if (e.accese) suono.suona('stanza', { volume: 0.6, dopo: 0.1 });
    effetti.luccichio(e.x, e.y - 16, e.accese ? '#ffe9a8' : '#8f9ad0', e.accese ? 14 : 6);
    navigator.vibrate?.(12);
  },
  zampata(e) {
    disegno.festa?.colpo(e, t);
    const v = vicino(e.x, e.y);
    if (v > 0.2) suono.suona('croc', { volume: 0.4 * v, tono: 9, varia: 2, pan: lato(e.x) });
    effetti.luccichio(e.x, e.y - 8, '#fff0b8', 3, 40);
  },
  strizzone() {
    suono.suona('crampo', { tono: -3 });
    suono.suona('crampo', { tono: 1, dopo: 0.45 });
    suono.faiSpazio(0.8, 0.45);
    effetti.scossa(0.4);
    for (const dx of [-10, 0, 10]) effetti.goccia(partita.ale.x + dx, partita.ale.y - 44);
    navigator.vibrate?.([40, 60, 40]);
  },
  sforzo(e) { suono.suona('sforzo'); effetti.goccia(e.x - 8, e.y - 10); effetti.goccia(e.x + 8, e.y - 10); },
  seduta() { suono.suona('tocco'); },
  sciacquone() { suono.suona('acqua'); },
  sollievo(e) { suono.suona('esaudita', { tono: -3 }); effetti.luccichio(e.x, e.y, '#9fe2ff'); effetti.numero(e.x, e.y - 20, `+${e.valore}`, '#9fe2ff', 1.2); },
  luna(e) {
    suono.suona('colpo');
    suono.suona('luna', { dopo: 0.08 });
    suono.faiSpazio(1.1, 0.2);
    effetti.scossa(0.75);
    effetti.lampeggia('#ff3050');
    fermo = 0.1;
    schermo.festa(e.motivo === 'eli' ? 'Eli è delusa' : 'Troppe cose!', 'Un\'ora di sonno in meno');
    navigator.vibrate?.(120);
  },
  // ---- faccende, poteri e missioni
  faccenda(e) {
    navigator.vibrate?.(25);
    if (e.faccenda === 'buio') { suono.suona('tuono', { volume: 0.9 }); suono.faiSpazio(1.6, 0.25); effetti.lampeggia('#d5deff', 0.5); effetti.scossa(0.45); return; }
    if (e.fase === 'cocci') { suono.suona('vaso_rotto', { volume: 0.4 + 0.5 * vicino(e.x, e.y), pan: lato(e.x) }); suono.faiSpazio(0.7, 0.4); effetti.scossa(0.3); effetti.fumo(e.x, e.y, 6); return; }
    if (e.faccenda !== 'telefono') suono.suona('richiesta', { tono: -4 });
  },
  spintarella(e) { suono.suona('spinta', { volume: 0.25 + 0.6 * vicino(e.x, e.y), varia: 1.5, pan: lato(e.x) }); effetti.polvere(e.x, e.y - 6); },
  vasoCade(e) { suono.suona('passaggio', { volume: 0.3 * vicino(e.x, e.y), tono: 7, pan: lato(e.x) }); },
  vasoSalvo(e) { suono.suona('oggetto'); effetti.luccichio(e.x, e.y - 18, '#8cc4f0', 14, 90); },
  hurp(e) { const v = vicino(e.x, e.y); suono.suona('hurp', { volume: 0.35 + 0.6 * v, pan: lato(e.x) }); disegno.fumetti.di('gatto', 'Hurp... hurp...', 1.6); },
  folata(e) { suono.suona('folata', { volume: 0.2 + 0.6 * vicino(e.x, e.y), varia: 2, pan: lato(e.x) }); effetti.polvere(e.x, e.y); },
  pallaPresa(e) { suono.suona('puf', { volume: 0.7, tono: 5 }); effetti.fumo(e.x, e.y - 8, 9); },
  squillo(e) { const v = vicino(e.x, e.y); suono.suona('squillo', { volume: 0.2 + 0.6 * v, pan: lato(e.x) }); },
  centrifuga(e) { suono.suona('centrifuga', { volume: 0.12 + 0.6 * vicino(e.x, e.y), pan: lato(e.x) }); if (vicino(e.x, e.y) > 0.4) effetti.goccia(e.x + (Math.random() - 0.5) * 22, e.y - 14); },
  russa(e) { suono.suona('russa', { volume: 0.15 + 0.5 * vicino(e.x, e.y), pan: lato(e.x) }); },
  coperta(e) { suono.suona('fusa', { volume: 0.5 }); effetti.cuori(e.x, e.y - 12, 8); schermo.festa('Dorme come un ghiro', 'Per un po\' non chiede niente'); },
  faccendaFatta(e) {
    suono.suona('esaudita', { tono: 2 });
    suono.faiSpazio(0.5, 0.55);
    if (e.faccenda === 'buio') { suono.suona('interruttore'); suono.suona('stanza', { dopo: 0.1 }); effetti.lampeggia('#ffe9b0', 0.35); }
    if (e.faccenda === 'lavatrice') suono.suona('folata', { volume: 0.4, dopo: 0.2 });
    effetti.luccichio(e.x, e.y - 8, '#6ff0d8', 12, 90);
    effetti.numero(e.x, e.y - 26, `+${e.valore}`, '#8ff5e0', 1.3);
    navigator.vibrate?.([15, 40, 15]);
  },
  faccendaPersa() { suono.suona('luna', { volume: 0.4, tono: 7 }); effetti.scossa(0.2); },
  potere(e) {
    suono.suona(e.potere === 'caffe' ? 'sorso' : 'tocco');
    suono.suona('esaudita', { tono: e.potere === 'caffe' ? 5 : -5, dopo: 0.25, volume: 0.6 });
    effetti.luccichio(e.x, e.y, e.potere === 'caffe' ? '#ffb45e' : '#8fdcff', 14, 90);
    effetti.numero(e.x, e.y - 22, e.potere === 'caffe' ? 'Caffè!' : 'Pantofole!', e.potere === 'caffe' ? '#ffcf8a' : '#9fe2ff', 1.3);
  },
  potereFinito() { suono.suona('tocco', { tono: -7 }); },
  agitazione() { suono.suona('sospetta', { tono: 3 }); schermo.festa('Ultimo sforzo!', 'La casa non dorme più'); effetti.scossa(0.3); },
  missione(e) {
    suono.suona('missione', { dopo: 0.2 });
    suono.faiSpazio(1.2, 0.4);
    schermo.festa('Missione riuscita!', `+${e.valore}`);
    effetti.luccichio(partita.ale.x, partita.ale.y - 28, '#6ff0d8', 20, 140);
  },
  bolla(e) { disegno.fumetti.di(e.chi, e.testo, e.durata); },
  consiglio(e) { schermo.consiglia(e.nome, e.nome === 'primaBagno'); },
  fine() { fineNotte(); },
};

function giocaPasso(dt) {
  const mossa = comandi.leggi();
  partita.aggiorna(dt, mossa);
  for (const e of partita.eventi.splice(0)) REAZIONI[e.tipo]?.(e);
  if (stato !== 'gioco') return;
  if (partita.tempo > 1.6 && !comandi.mosso) schermo.consiglia('muovi');
  if (partita.affanno > 0.3 && Math.random() < dt * partita.affanno * 2.6) effetti.goccia(partita.ale.x + (Math.random() - 0.5) * 14, partita.ale.y - 46);
  const allarme = Math.max(partita.eli.modo === 'arriva' || partita.eli.modo === 'sospetta' ? 1 : partita.eli.modo === 'cerca' ? 0.55 : 0, partita.affanno > 0.75 ? 0.8 : 0, partita.resto < 25 ? 1 : 0, partita.agitata ? 0.5 : 0);
  if (giocaPasso.allarme !== allarme) { giocaPasso.allarme = allarme; suono.tensione(allarme); }
  battito -= dt;
  if (battito <= 0 && (partita.affanno > 0.72 || partita.resto < 15)) { battito = 1.05 - partita.affanno * 0.35; suono.suona('cuore', { volume: 0.8 }); }
  const azione = partita.azionePossibile();
  if (!azione) comandi.lascia();
  schermo.comandi(comandi, azione);
}

// ------------------------------------------------------------------ ciclo
function disegnaVolanti(dt) {
  const c = disegno.c, meta = schermo.centroConta(), r = disegno.r;
  c.setTransform(r, 0, 0, r, 0, 0);
  for (const v of volanti) {
    v.t += dt / 0.42;
    const k = Math.min(1, v.t), e = k * k * (3 - 2 * k), l = 30 * (1 - e * 0.25);
    c.drawImage(disegno.img.crocca, v.x + (meta.x - v.x) * e - l / 2, v.y + (meta.y - v.y) * e - Math.sin(k * 3.14) * 46 - l / 2, l, l * 0.8);
    if (v.t >= 1) schermo.colpoConta();
  }
  for (let i = volanti.length - 1; i >= 0; i--) if (volanti[i].t >= 1) volanti.splice(i, 1);
}

// se il telefono resta sotto i 26 fotogrammi per due secondi di fila si abbassa la risoluzione, una volta o due
// (non a 30: quelli sono il risparmio energetico dell'iPhone, e abbassarla non servirebbe)
function controllaFluidita(dtVero) {
  const f = controllaFluidita;
  f.media = (f.media ?? 1 / 60) * 0.97 + dtVero * 0.03;
  f.lenti = f.media > 1 / 26 ? (f.lenti ?? 0) + dtVero : 0;
  if (f.lenti > 2 && disegno.qualita > 0.7) { disegno.qualita -= 0.2; f.lenti = 0; f.media = 1 / 60; disegno.misura(); }
}

function ciclo(adesso) {
  requestAnimationFrame(ciclo);
  const vero = Math.min(0.25, (adesso - (ciclo.prima ?? adesso)) / 1000);
  ciclo.prima = adesso;
  const dt = Math.min(0.05, vero);
  t += dt;
  if (stato === 'gioco' || stato === 'saluto' || stato === 'viaggio') controllaFluidita(vero);
  effetti.aggiorna(dt);
  if (stato === 'viaggio' || viaggio) {
    viaggio.aggiorna(dt);
    viaggio.disegna();
    if (viaggio.finito) dopoViaggio();
    return;
  }
  if (stato === 'finale' && (finale.miao -= dt) <= 0) { finale.miao = 3.4; miagola(); }
  if (fermo > 0 && (fermo -= dt) <= 0 && stato === 'saluto') dopoSaluto();
  if (stato === 'gioco' && fermo <= 0) giocaPasso(dt);
  if (stato === 'titolo' || stato === 'finale') {                    // dietro al menu la telecamera passeggia per casa
    const casa = { ...partita, ale: { ...partita.ale, x: 384 + Math.sin(t * 0.11) * 210, y: 272 + Math.sin(t * 0.17) * 120, vx: 0, vy: 0 } };
    disegno.inquadra(casa, dt);
  } else if (stato !== 'pausa') disegno.inquadra(partita, dt);
  disegno.segnali = stato === 'gioco' || stato === 'saluto';
  disegno.mondo(partita, t, stato === 'pausa' ? 0 : dt, effetti);
  if (stato === 'gioco' || stato === 'saluto') { schermo.aggiorna(partita, dt, comandi.tocco); disegnaVolanti(dt); }
  if (stato === 'titolo' || stato === 'finale' || stato === 'menu' || stato === 'pausa') {
    const c = disegno.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = 'rgba(20,13,43,.66)';
    c.fillRect(0, 0, disegno.w, disegno.h);
  }
}

// ------------------------------------------------------------------ avvio
function collega() {
  comandi = new Comandi($('scena'), $('azione'));
  $('menu').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || tendina) return;
    suono.suona('tocco');
    if (b.dataset.notte) { if (stato === 'pausa') suono.pausa(false); cambia(() => inizia(Number(b.dataset.notte))); }
    if (b.dataset.fai === 'riprendi') riprendi();
    if (b.dataset.fai === 'titolo') { suono.pausa(false); cambia(titolo); }
    if (b.dataset.fai === 'natale') { salvato.natale = !aNatale(); salva(); titolo(); $('menu').querySelector('.natale')?.focus({ preventScroll: true }); }
    if (b.dataset.fai === 'muto') { salvato.muto = !salvato.muto; salva(); suono.cambiaMuto(salvato.muto); b.textContent = salvato.muto ? 'Accendi il suono' : 'Spegni il suono'; }
  });
  $('pausa').addEventListener('click', pausa);
  $('scena').addEventListener('pointerup', () => { if (stato === 'viaggio' && viaggio.t > 0.8) dopoViaggio(); });
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (stato === 'gioco') pausa(); else if (stato === 'pausa') riprendi(); }
    if (stato === 'viaggio' && viaggio.t > 0.8 && (e.code === 'Space' || e.code === 'Enter')) dopoViaggio();
  });
  for (const tipo of ['pointerup', 'touchend', 'keydown']) addEventListener(tipo, () => suono.sveglia(), { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (stato === 'gioco') pausa(); else suono.pausa(true); } else if (stato !== 'pausa') suono.pausa(false); });
  for (const tipo of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(tipo, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('#menu') || $('menu').scrollHeight <= $('menu').clientHeight) e.preventDefault(); }, { passive: false });
  const misura = () => { disegno.misura(); if (partita) disegno.inquadra(partita, 0, true); const h = $('hud'); disegno.margini = { alto: innerHeight < 520 ? 60 : 150, basso: innerHeight < 520 ? 24 : 110 }; h.style.width = ''; };
  addEventListener('resize', misura);
  addEventListener('orientationchange', () => setTimeout(misura, 350));     // Safari da' le misure giuste un attimo dopo
  misura();
}

async function avvia() {
  suono.muto = salvato.muto;
  const quanti = Object.keys(FILE).length + suono.quanti;
  let fatti = 0;
  const avanza = () => { fatti += 1; const b = document.querySelector('.carica i'); if (b) b.style.transform = `scaleX(${Math.min(1, fatti / quanti)})`; };
  pagina('<h1>Non ero calcolato!..<span>Bei tempi!</span></h1><div class="carica"><i></i></div><p>Accendo le luci...</p>');
  try {
    const [img] = await Promise.all([carica(avanza), suono.scarica(avanza), document.fonts.load('700 20px Fredoka')]);
    img.crocca = creaCrocca();
    disegno = new Disegno($('scena'), img);
    disegno.margini = { alto: 150, basso: 110 };
    schermo = new Schermo(img, disegno.faccende.icone);
    collega();
    titolo();
    requestAnimationFrame(ciclo);
    if (location.hash === '#prova') window.prova = { get partita() { return partita; }, get stato() { return stato; }, get disegno() { return disegno; }, get viaggio() { return viaggio; }, suono, effetti, inizia, salvato, fluidita: controllaFluidita };
  } catch (errore) {
    pagina(`<h2>Non riesco a partire</h2><p>Controlla la connessione e riprova.</p><button class="grande" onclick="location.reload()">Riprova</button>`);
    throw errore;
  }
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

avvia();
