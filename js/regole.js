// Le regole del gioco, senza disegni ne' suoni: si provano da sole con  node test/prova_regole.mjs
// Chi disegna e chi suona legge lo stato e svuota la lista 'eventi'.
import { Mappa, T, DIREZIONI, centro, distanza, conSolidi } from './mappa.js';
import { NOTTI, OGGETTI, RICHIESTE, BOLLE } from './testi.js';
import { Ale, Camminatore } from './personaggi.js';
import { Natale, mappaConAlbero } from './natale.js';
import { Faccende, POTERI, SOLIDI_NUOVI } from './faccende.js';
import { Missione, PREMIO } from './missioni.js';

const CORSA = 150, PUNTA_DI_PIEDI = 74, VELOCITA_GATTO = 92;
const RAGGIO_RACCOLTA = 25, TEMPO_COMBO = 2.6, TASCA_MAX = 9;
const SEDUTA = 2.8, TENUTA = 1.7;
const SCAPPA = 0.6;                  // da qui in su Ale deve andare in bagno
const CRAMPO = 0.8, STRIZZONE = 1.4; // secondi: oltre CRAMPO resta piegato sul posto, sotto cammina a fatica
const DA_STRIZZONE_A_LIMITE = 28;
const RESPIRO = 12;                  // secondi senza richieste nuove dopo aver perso una luna
const REGALO = 40;                   // secondi in piu' a Natale: ci sono anche le luci da accendere e spegnere
const CACCIA = { crocchini: 12, coccole: 11, scatoletta: 32 };

export class Partita {
  // aiuto = secondi regalati a chi ha perso piu' volte la stessa notte; missioni = quelle gia' riuscite
  constructor(indice, { caso = Math.random, natale = false, aiuto = 0, missioni = [] } = {}) {
    this.caso = caso;
    this.indice = indice;
    this.notte = { ...NOTTI[indice], secondi: NOTTI[indice].secondi + (natale ? REGALO : 0) + aiuto };
    const righe = conSolidi(new Mappa().righe, SOLIDI_NUOVI);
    this.mappa = new Mappa(natale ? mappaConAlbero(righe) : righe);
    this.missione = Missione.scegli(indice, missioni, caso);
    this.eventi = [];
    this.tempo = 0;
    this.resto = this.notte.secondi;
    this.punti = 0;
    this.lune = 3;
    this.tasca = 2;
    this.combo = 0;
    this.comboTempo = 0;
    this.comboMassimo = 0;
    this.affanno = 0.05;
    this.pancia = 0;
    this.crampoTra = 5;
    this.crampo = 0;
    this.seduta = null;
    this.mano = null;                // null, 'scatoletta' o { oggetto: indice }
    this.richieste = [];
    this.prossima = this.notte.prima;
    this.bloccato = null;            // Tamiyo tra i piedi: 'crocchini' o 'coccole'
    this.sbloccoTra = 0;
    this.finita = null;
    this.senzaRaccolta = 0;
    const letto = centro(this.mappa.partenze.L);
    this.ale = new Ale(this.mappa, letto.x + 4, letto.y + T + 2);
    this.eli = new Camminatore(this.mappa, this.mappa.partenze.E, this.notte.eliVelocita);
    this.eli.modo = 'giro';
    this.eli.timer = this.tra(10, 16);
    this.eli.sosta = 2;
    this.eli.attesa = 8;             // secondi prima che possa chiedere di nuovo
    this.eli.meta = this.mappa.partenze.E;
    this.gatto = new Camminatore(this.mappa, this.mappa.partenze.G, VELOCITA_GATTO);
    this.gatto.caccia = 0;
    this.gatto.riposo = 6;
    this.natale = natale ? new Natale(this) : null;
    this.faccende = new Faccende(this);
    this.agitata = false;            // gli ultimi minuti dell'ultima notte
    this.spargi();
    this.prossimoStrizzone(this.notte.strizzoni.primo);
  }

  // ------------------------------------------------------------------ aiutanti
  tra(a, b) { return a + (b - a) * this.caso(); }

  scegli(lista) { return lista[Math.floor(this.caso() * lista.length)]; }

  evento(tipo, dati = {}) {
    this.eventi.push({ tipo, ...dati });
    if (!this.missione?.vede(tipo, dati)) return;
    this.punti += PREMIO;
    this.eventi.push({ tipo: 'missione', testo: this.missione.testo, valore: PREMIO });
  }

  // quante cose aperte in questo momento: ogni notte ha il suo massimo
  get carico() { return this.richieste.length + this.faccende.lista.length; }

  get silenzioso() { return this.ale.piano || this.faccende.potere?.tipo === 'pantofole'; }

  bolla(chi, testo, durata = 1.8) { this.evento('bolla', { chi, testo, durata }); }

  consiglio(nome) { this.evento('consiglio', { nome }); }

  cellaAle() {
    const c = this.ale.cella();
    if (this.mappa.libera(c)) return c;
    const v = this.mappa.vicini(c)[0];
    return v ? v.cella : this.mappa.partenze.L;
  }

  richiestaDi(chi) { return this.richieste.find((r) => r.chi === chi); }

  // ------------------------------------------------------------------ crocchette
  spargi() {
    const m = this.mappa;
    const vietate = [m.partenze.L, m.partenze.E, m.partenze.G];
    const perStanza = new Map();
    for (const cella of m.raggiungibili.values()) {
      if ('dLEG'.includes(m.carattere(cella))) continue;
      if (vietate.some((v) => Math.abs(v[0] - cella[0]) + Math.abs(v[1] - cella[1]) < 2)) continue;
      const s = m.stanzaDi(cella);
      perStanza.set(s, [...(perStanza.get(s) ?? []), cella]);
    }
    const interne = [...perStanza.keys()].filter((s) => s !== 'giardino');
    const posti = interne.reduce((n, s) => n + perStanza.get(s).length, 0);
    const daMettere = this.notte.crocchette - this.notte.inGiardino;
    this.crocchette = [];
    for (const s of interne) this.mettiIn(s, perStanza.get(s), Math.max(2, Math.round((daMettere * perStanza.get(s).length) / posti)));
    this.mettiIn('giardino', perStanza.get('giardino'), this.notte.inGiardino);
    this.totale = this.crocchette.length;
    this.stanze = {};
    for (const c of this.crocchette) this.stanze[c.stanza] = (this.stanze[c.stanza] ?? 0) + 1;
    this.pulite = new Set();
    this.scatolette = [];
    if (this.notte.scatolette) {
      for (const cella of [[2, 2], [21, 2], [2, 15], [21, 15]]) this.scatolette.push({ cella, ...centro(cella) });
    }
  }

  // ogni nuova crocchetta va lontano dalle altre della stanza, con un po' di caso: ogni partita e' diversa
  mettiIn(stanza, celle, quante) {
    const scelte = [];
    while (scelte.length < Math.min(quante, celle.length)) {
      const conDistanza = celle.filter((c) => !scelte.includes(c)).map((c) => ({
        c, d: scelte.length ? Math.min(...scelte.map((s) => Math.hypot(s[0] - c[0], s[1] - c[1]))) : 1,
      }));
      const massima = Math.max(...conDistanza.map((x) => x.d));
      scelte.push(this.scegli(conDistanza.filter((x) => x.d >= massima * 0.75)).c);
    }
    for (const cella of scelte) {
      const p = centro(cella);
      this.crocchette.push({ cella, stanza, x: p.x + this.tra(-6, 6), y: p.y + this.tra(-5, 5), giro: Math.floor(this.tra(0, 4)) });
    }
  }

  raccogli() {
    const corpo = { x: this.ale.x, y: this.ale.y - 7 };
    const prese = this.crocchette.filter((c) => distanza(corpo, c) < RAGGIO_RACCOLTA);
    for (const c of prese) this.prendiCrocchetta(c);
    if (this.mano) return;
    const scatola = this.scatolette.find((s) => distanza(corpo, s) < 24);
    if (scatola) {
      this.scatolette = this.scatolette.filter((s) => s !== scatola);
      this.mano = 'scatoletta';
      if (!scatola.usata) this.resto += 10;
      this.evento('scatoletta', { x: scatola.x, y: scatola.y, bonus: !scatola.usata });
    }
  }

  prendiCrocchetta(c) {
    this.crocchette = this.crocchette.filter((x) => x !== c);
    this.combo = this.comboTempo > 0 ? this.combo + 1 : 1;
    this.comboMassimo = Math.max(this.comboMassimo, this.combo);
    this.comboTempo = TEMPO_COMBO;
    this.senzaRaccolta = 0;
    const valore = 10 * Math.min(5, this.combo);
    this.punti += valore;
    this.tasca = Math.min(TASCA_MAX, this.tasca + 1);
    this.evento('crocchetta', { x: c.x, y: c.y, combo: this.combo, valore });
    this.stanze[c.stanza] -= 1;
    if (this.stanze[c.stanza] === 0) {
      this.pulite.add(c.stanza);
      this.punti += 100;
      this.affanno = Math.max(0, this.affanno - 0.12);
      this.evento('stanza', { stanza: c.stanza });
    }
    if (!this.crocchette.length) {
      this.evento('tutte');
      this.consiglio('letto');
    }
  }

  // ------------------------------------------------------------------ un passo di gioco
  aggiorna(dt, { vx = 0, vy = 0, azione = false, azioneNuova = false } = {}) {
    if (this.finita) return;
    this.tempo += dt;
    this.resto -= dt;
    this.senzaRaccolta += dt;
    this.comboTempo = Math.max(0, this.comboTempo - dt);
    if (this.resto <= 0) { this.resto = 0; this.chiudi('sole'); return; }
    this.aggiornaPancia(dt);
    this.aggiornaRichieste(dt);
    if (this.finita) return;
    this.faccende.aggiorna(dt);
    if (this.finita) return;
    if (this.seduta) this.aggiornaSeduta(dt);
    else if (this.bloccato) this.ale.ferma();
    else this.muoviAle(dt, vx, vy);
    const fare = this.azionePossibile(), luce = azioneNuova ? fare?.interruttore : null;
    if (azioneNuova && this.bloccato === 'crocchini') this.daiCrocchino();
    if (luce) this.natale.premi(luce);
    this.faccende.premi(dt, azione, azioneNuova, fare);
    this.aggiornaTenute(dt, azione, azioneNuova);
    this.aggiornaEli(dt);
    this.aggiornaGatto(dt);
    this.raccogli();
    this.consegne();
    this.aggiornaAffanno(dt);
    if (!this.finita) this.controllaLetto();
  }

  muoviAle(dt, vx, vy) {
    const forza = Math.min(1, Math.hypot(vx, vy));
    this.ale.piano = forza > 0 && forza < 0.6;
    this.crampo = Math.max(0, this.crampo - dt);
    const stanchezza = 1 - 0.14 * Math.max(0, (this.affanno - 0.5) / 0.5);
    const velocita = (this.ale.piano ? PUNTA_DI_PIEDI : CORSA) * (POTERI[this.faccende.potere?.tipo]?.spinta ?? 1) * stanchezza * (this.crampo > CRAMPO ? 0 : this.crampo > 0 ? 0.4 : 1);
    const prima = this.mappa.carattere(this.ale.cella());
    if (this.ale.muovi(dt, vx, vy, velocita)) {
      this.evento('passo', { pavimento: this.mappa.pavimento(this.ale.cella()), piano: this.silenzioso, x: this.ale.x, y: this.ale.y });
    }
    if (this.mappa.carattere(this.ale.cella()) === 'd' && prima !== 'd') this.evento('porta', { piano: this.silenzioso });
  }

  // ------------------------------------------------------------------ pancia e bagno
  prossimoStrizzone(tra) {
    this.attesaStrizzone = this.tra(...tra);
    this.strizzoneTra = this.attesaStrizzone;
  }

  // arriva di colpo: Ale si piega in due e da li' deve correre in bagno
  strizzone() {
    this.pancia = SCAPPA + 0.1;
    this.crampo = STRIZZONE;
    this.crampoTra = this.tra(6, 9);
    this.evento('strizzone');
    this.bolla('ale', this.scegli(BOLLE.aleStrizzone), 2.2);
    this.consiglio('bagno');
  }

  aggiornaPancia(dt) {
    if (this.seduta) return;
    if (this.pancia < SCAPPA) {
      if (!this.crocchette.length) return;                              // sta andando a letto: lo si lascia in pace
      this.strizzoneTra -= dt * (this.richieste.length ? 0.6 : 1);
      this.pancia = 0.5 * Math.min(1, 1 - this.strizzoneTra / this.attesaStrizzone);
      if (this.strizzoneTra <= 0 && !this.bloccato) this.strizzone();
      return;
    }
    this.pancia = Math.min(1, this.pancia + (dt * 0.3) / DA_STRIZZONE_A_LIMITE);
    const wc = centro(this.mappa.water);
    if (Math.hypot(this.ale.x - wc.x, this.ale.y - 8 - wc.y) < 38 && !this.bloccato) { this.siediti(wc); return; }
    this.crampoTra -= dt;
    if (this.crampoTra <= 0) {
      this.crampoTra = this.pancia < 1 ? this.tra(7, 10) : this.tra(3.5, 5);
      this.crampo = CRAMPO;
      this.evento('crampo');
      this.bolla('ale', this.scegli(BOLLE.alePancia), 1.3);
    }
  }

  siediti(wc) {
    this.seduta = { t: 0, sforzi: 0 };
    this.ale.x = wc.x;
    this.ale.y = wc.y + 14;
    this.ale.ferma();
    this.ale.faccia = [0, 1];
    this.evento('seduta');
  }

  aggiornaSeduta(dt) {
    const s = this.seduta;
    s.t += dt;
    if (s.sforzi < 2 && s.t > 0.8 + s.sforzi * 0.7) { s.sforzi += 1; this.evento('sforzo', { x: this.ale.x, y: this.ale.y - 34 }); }
    if (!s.acqua && s.t > SEDUTA - 0.7) { s.acqua = true; this.evento('sciacquone'); }
    if (s.t < SEDUTA) return;
    this.seduta = null;
    const uscita = centro(this.mappa.vicini(this.mappa.water)[0].cella);
    this.ale.x = uscita.x;
    this.ale.y = uscita.y + 6;
    this.pancia = 0;
    this.crampoTra = 5;
    this.crampo = 0;
    this.prossimoStrizzone(this.notte.strizzoni.ogni);
    this.punti += 60;
    this.affanno = Math.max(0, this.affanno - 0.15);
    this.evento('sollievo', { x: this.ale.x, y: this.ale.y - 30, valore: 60 });
    this.bolla('ale', this.scegli(BOLLE.aleSollievo));
  }

  // ------------------------------------------------------------------ richieste
  nuovaRichiesta(tipo) {
    let scelto = tipo;
    if (!scelto) {
      const scelte = [];
      if (!this.richiestaDi('gatto') && this.gatto.caccia <= 0 && !this.natale?.gioco && !this.faccende.di('vaso')) {
        scelte.push('crocchini', 'crocchini', 'coccole', 'coccole');
        if (this.notte.scatolette && this.scatolette.length && !this.mano) scelte.push('scatoletta', 'scatoletta');
      }
      if (!this.richiestaDi('eli') && this.eli.attesa <= 0 && !this.faccende.eliDorme && !this.faccende.di('divano')) scelte.push(...this.cosaChiedeEli());
      if (!scelte.length) return null;
      scelto = this.scegli(scelte);
    }
    const chi = RICHIESTE[scelto].chi;
    const r = { tipo: scelto, chi, pazienza: this.notte.pazienza, massima: this.notte.pazienza, attiva: chi === 'gatto', progresso: 0 };
    if (scelto === 'luci') this.natale.prepara(r);
    this.richieste.push(r);
    if (chi === 'eli' && this.eli.modo !== 'chiede') this.eliArriva();
    this.evento('richiesta', { chi, richiesta: scelto });
    this.bolla(chi, RICHIESTE[scelto].bolla, 2.4);
    return r;
  }

  // a Natale la prima cosa che chiede sono le luci, poi si alternano
  cosaChiedeEli() {
    if (!this.natale) return ['attenzioni', 'aiuto', 'aiuto'];
    return this.natale.chieste ? ['attenzioni', 'aiuto', 'aiuto', 'luci', 'luci'] : ['luci'];
  }

  aggiornaRichieste(dt) {
    this.prossima -= dt;
    this.eli.attesa -= dt;
    if (this.indice === 0 && this.faccende.lista.length) this.eli.attesa = Math.max(this.eli.attesa, 3);      // la prima notte, una cosa alla volta
    if (!this.agitata && this.indice === 2 && this.crocchette.length && this.crocchette.length <= this.totale * 0.3) { this.agitata = true; this.evento('agitazione'); }
    if (this.prossima <= 0 && this.crocchette.length && this.carico < this.notte.insieme) {
      this.prossima = this.tra(...this.notte.ogni) * (this.agitata ? 0.8 : 1);
      this.nuovaRichiesta();
    }
    for (const r of [...this.richieste]) {
      r.pazienza -= dt * (r.attiva && this.pancia < SCAPPA ? 1 : 0.4);
      if (r.pazienza <= 0) this.fallita(r);
      if (this.finita) return;
    }
  }

  chiudiRichiesta(r) {
    this.richieste = this.richieste.filter((x) => x !== r);
    if (r.chi === 'gatto') { this.bloccato = null; this.gatto.riposo = 8; return; }
    if (this.mano && this.mano !== 'scatoletta') this.mano = null;
    this.eliTornaAlGiro();
    this.eli.attesa = 9;
  }

  esaudita(r) {
    this.chiudiRichiesta(r);
    const dove = r.chi === 'gatto' ? this.gatto.piedi() : this.eli.piedi();
    if (r.chi === 'gatto') this.vaiACaccia(CACCIA[r.tipo]);
    const valore = 80 + Math.round((r.pazienza / r.massima) * 40);
    this.punti += valore;
    this.affanno = Math.max(0, this.affanno - 0.25);
    this.evento('esaudita', { chi: r.chi, x: dove.x, y: dove.y - 24, valore });
    this.bolla(r.chi, this.scegli(r.chi === 'gatto' ? BOLLE.gattoFelice : BOLLE.eliGrazie), 2.2);
  }

  fallita(r) {
    this.chiudiRichiesta(r);
    this.affanno = Math.min(0.95, this.affanno + 0.15);
    if (r.chi === 'gatto') {
      this.vaiACaccia(9);
      this.evento('offesa');
      this.bolla('gatto', this.scegli(BOLLE.gattoOffesa), 2);
    } else {
      this.bolla('eli', this.scegli(BOLLE.eliDelusa), 2.4);
      this.perdiLuna('eli');
    }
  }

  daiCrocchino() {
    if (this.tasca <= 0) return;
    this.tasca -= 1;
    const r = this.richiestaDi('gatto');
    this.evento('crocchino', { ...this.gatto.piedi() });
    if (r) { this.esaudita(r); return; }
    this.bloccato = null;
    this.punti += 20;
    this.vaiACaccia(CACCIA.crocchini);
  }

  // cosa fa adesso il pulsante (null = niente da fare): chi disegna i comandi lo mostra solo quando serve
  azionePossibile() {
    if (this.bloccato === 'crocchini') return this.tasca > 0 ? { tipo: 'crocchino', testo: 'Crocchino' } : null;
    for (const r of this.richieste) {
      if (!r.attiva || !['coccole', 'attenzioni'].includes(r.tipo)) continue;
      const dove = r.chi === 'gatto' ? this.gatto.piedi() : this.eli.piedi();
      if (Math.hypot(this.ale.x - dove.x, this.ale.y - dove.y) < 52) {
        return { tipo: r.tipo, testo: r.tipo === 'coccole' ? 'Coccole' : 'Abbraccio', progresso: r.progresso, richiesta: r, tieni: true };
      }
    }
    return this.faccende.azione() ?? this.natale?.azione() ?? null;
  }

  // si tiene premuto, oppure si tocca piu' volte: vanno bene tutti e due
  aggiornaTenute(dt, premuto, nuovo) {
    const a = this.azionePossibile();
    for (const r of this.richieste) {
      if (a?.richiesta !== r || !premuto) { r.progresso = Math.max(0, r.progresso - dt * 0.25); continue; }
      r.progresso += dt / TENUTA + (nuovo ? 0.08 : 0);
      const dove = r.chi === 'gatto' ? this.gatto.piedi() : this.eli.piedi();
      if (this.caso() < dt * 7) this.evento('cuore', { x: dove.x, y: dove.y - 26 });
      if (r.progresso >= 1) this.esaudita(r);
    }
  }

  consegne() {
    if (this.mano === 'scatoletta' && distanza(this.ale, this.gatto.piedi()) < 38) {
      const r = this.richiestaDi('gatto') ?? { tipo: 'scatoletta', chi: 'gatto', pazienza: 1, massima: 1 };
      this.mano = null;
      r.tipo = 'scatoletta';
      this.evento('crocchino', { ...this.gatto.piedi() });
      this.esaudita(r);
      return;
    }
    const r = this.richiestaDi('eli');
    if (!r || r.tipo !== 'aiuto' || !r.attiva) return;
    if (this.mano?.oggetto !== undefined) {
      if (distanza(this.ale, this.eli.piedi()) < 42) { this.mano = null; this.esaudita(r); }
    } else if (r.posto && Math.hypot(this.ale.x - r.posto.x, this.ale.y - 7 - r.posto.y) < 26) {
      if (this.mano === 'scatoletta') this.scatolette.push({ cella: this.cellaAle(), x: r.posto.x, y: r.posto.y, usata: true });   // la posa li' e la riprende dopo
      this.mano = { oggetto: r.oggetto };
      this.evento('oggetto', { x: r.posto.x, y: r.posto.y });
      r.posto = null;
    }
  }

  aggiornaAffanno(dt) {
    const pesi = this.richieste.length + this.faccende.visibili.length * 0.4 + (this.pancia > 0.9 ? 1 : 0);
    const salita = pesi ? (0.004 + 0.0105 * pesi) * this.notte.ansia : -0.022;
    this.affanno = Math.max(0, Math.min(1, this.affanno + salita * dt));
    if (this.affanno < 1) return;
    this.affanno = 0.5;
    this.bolla('ale', this.scegli(BOLLE.aleAffanno), 2);
    this.perdiLuna('affanno');
  }

  perdiLuna(motivo) {
    this.lune -= 1;
    this.prossima = Math.max(this.prossima, RESPIRO);                  // dopo un guaio, un attimo di respiro
    this.faccende.tra = Math.max(this.faccende.tra, RESPIRO);
    this.evento('luna', { motivo, rimaste: this.lune });
    if (this.lune <= 0) this.chiudi('lune');
  }

  // ------------------------------------------------------------------ Eli
  eliArriva() {
    this.eli.modo = 'arriva';
    this.eli.timer = 14;
    this.eli.sosta = 0;
    this.eli.velocita = this.notte.eliVelocita * 1.08;
  }

  eliTornaAlGiro() {
    this.eli.modo = 'giro';
    this.eli.velocita = this.notte.eliVelocita * 0.8;
    this.eli.timer = this.tra(12, 20);
    this.eli.meta = this.nuovaTappa();
  }

  nuovaTappa() {
    const altre = [...this.mappa.raggiungibili.values()].filter((c) => this.mappa.stanzaDi(c) !== 'giardino' && this.mappa.passi(this.eli.cella, c) > 4);
    return this.scegli(altre);
  }

  eliVede() {
    const a = this.eli.cellaAttuale(), b = this.cellaAle();
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const portata = this.notte.vista * (this.silenzioso || this.ale.fermo ? 0.6 : 1) * (this.faccende.buio ? 0.6 : 1);
    if (d > portata) return false;
    if (d > 0.5) {
      const davanti = ((b[0] - a[0]) * this.eli.faccia[0] + (b[1] - a[1]) * this.eli.faccia[1]) / d;
      const sente = !this.silenzioso && !this.ale.fermo && d < this.notte.udito;
      if (davanti < 0.35 && !sente) return false;
    }
    return this.mappa.lineaLibera(a, b);
  }

  aggiornaEli(dt) {
    const e = this.eli;
    if (this.faccende.aggiornaEli(dt, e)) return;
    e.timer -= dt;
    if (e.modo === 'chiede') { e.ferma(); return; }
    const vicino = distanza(this.ale, e.piedi()) < 37;
    if (vicino && (this.richiestaDi('eli') || (e.attesa <= 0 && e.modo !== 'giro'))) { this.eliChiede(); return; }
    if (e.modo === 'sospetta') {
      e.ferma();
      if (e.timer <= 0) {
        if (this.eliVede()) { this.eliArriva(); this.evento('vista'); this.bolla('ale', this.scegli(BOLLE.aleVisto), 1.1); } else this.eliCerca();
      }
      return;
    }
    if (e.modo !== 'arriva' && e.attesa <= 0 && this.eliVede()) {
      e.modo = 'sospetta';
      e.timer = 0.8;
      e.guarda(this.cellaAle());
      this.evento('sospetta');
      return;
    }
    if (e.modo === 'arriva') {
      e.meta = this.cellaAle();
      if (e.timer <= 0 && !this.richiestaDi('eli')) { this.eliCerca(); return; }
    } else if (e.modo === 'cerca') {
      e.chiamaTra -= dt;
      if (e.chiamaTra <= 0) { e.chiamaTra = this.tra(2.6, 3.6); this.evento('chiama'); this.bolla('eli', this.scegli(BOLLE.eliCerca), 1.5); }
      if (e.timer <= 0) this.eliTornaAlGiro();
    }
    if (e.sosta > 0) { e.sosta -= dt; e.ferma(); return; }
    if (!e.verso && e.arrivata()) {
      if (e.modo === 'arriva') { e.ferma(); return; }
      e.sosta = this.tra(0.8, 1.9);
      e.faccia = this.scegli(DIREZIONI);
      e.meta = e.modo === 'cerca' ? this.vicinoA(e.cella, 5) : this.nuovaTappa();
      return;
    }
    e.avanza(dt, (opzioni) => this.versoMeta(opzioni, e.meta));
  }

  eliCerca() {
    this.eli.modo = 'cerca';
    this.eli.timer = 7;
    this.eli.chiamaTra = 0.4;
    this.eli.velocita = this.notte.eliVelocita * 0.8;
    this.eli.meta = this.cellaAle();
  }

  vicinoA(cella, passi) {
    const celle = [...this.mappa.raggiungibili.values()].filter((c) => { const d = this.mappa.passi(c, cella); return d > 0 && d <= passi; });
    return this.scegli(celle);
  }

  versoMeta(opzioni, meta) {
    const dist = this.mappa.distanze(meta);
    const migliore = Math.min(...opzioni.map((o) => dist.get(this.mappa.chiave(o.cella)) ?? 999));
    return this.scegli(opzioni.filter((o) => (dist.get(this.mappa.chiave(o.cella)) ?? 999) === migliore));
  }

  eliChiede() {
    const r = this.richiestaDi('eli') ?? this.nuovaRichiesta(this.scegli(this.cosaChiedeEli()));
    r.attiva = true;
    r.pazienza = r.massima;
    this.eli.modo = 'chiede';
    this.eli.ferma();
    this.eli.guarda(this.cellaAle());
    if (r.tipo === 'aiuto') {
      r.oggetto = Math.floor(this.caso() * OGGETTI.length);
      const libere = [...this.mappa.raggiungibili.values()].filter((c) => this.mappa.stanzaDi(c) !== 'giardino'
        && !'dLEG'.includes(this.mappa.carattere(c)) && this.mappa.passi(c, this.eli.cella) >= 6);
      r.posto = centro(this.scegli(libere));
      this.bolla('eli', `${OGGETTI[r.oggetto][1]}?`, 2.6);
      this.consiglio('aiuto');
    } else if (r.tipo === 'luci') {
      this.bolla('eli', `${r.accendere ? 'Accendi' : 'Spegni'} ${r.circuito === 'albero' ? "l'albero" : 'le luci'}?`, 2.6);
      this.consiglio('luci');
    } else {
      this.bolla('eli', 'Un abbraccio?', 2.6);
      this.consiglio('tieni');
    }
    if (this.seduta) this.bolla('eli', this.scegli(BOLLE.eliBagno), 2.4);
    this.evento('chiede', { richiesta: r.tipo });
  }

  // ------------------------------------------------------------------ Tamiyo
  vaiACaccia(secondi) {
    this.gatto.caccia = secondi;
    this.gatto.meta = this.scegli(this.mappa.giardino);
  }

  aggiornaGatto(dt) {
    const k = this.gatto;
    k.riposo -= dt;
    if (k.caccia > 0) {
      k.caccia -= dt;
      if (!k.verso && k.arrivata()) k.meta = this.vicinoA(k.cella, 6);
      if (k.caccia <= 0) k.riposo = Math.max(k.riposo, 3);
    }
    if (this.bloccato) {
      k.ferma();
      this.sbloccoTra -= dt;
      if (this.sbloccoTra <= 0) { this.bloccato = null; k.riposo = 5; }
      return;
    }
    if (this.faccende.aggiornaGatto(dt, k)) return;
    if (this.natale?.aggiornaGatto(dt, k)) return;
    const r = this.richiestaDi('gatto');
    const vuole = r && k.caccia <= 0;
    if (k.caccia <= 0) k.meta = this.cellaAle();
    const vicino = distanza(this.ale, k.piedi()) < 24;
    if (vicino && vuole && r.tipo !== 'scatoletta' && k.riposo <= 0 && !this.seduta) { this.gattoBlocca(r); return; }
    if (vicino && !k.caccia) { k.ferma(); return; }
    const distratto = !vuole && k.caccia <= 0 && this.caso() > 0.35;
    k.velocita = VELOCITA_GATTO * (vuole ? 1.12 : 0.75);
    k.avanza(dt, (opzioni) => (distratto ? this.scegli(opzioni) : this.versoMeta(opzioni, k.meta)));
  }

  gattoBlocca(r) {
    this.bloccato = r.tipo;
    this.sbloccoTra = Infinity;
    this.gatto.ferma();
    this.evento('miao');
    if (r.tipo === 'crocchini' && this.tasca <= 0) {
      this.sbloccoTra = 1.6;
      this.bolla('gatto', '...', 1.5);
      return;
    }
    this.consiglio(r.tipo === 'crocchini' ? 'crocchino' : 'tieni');
  }

  // ------------------------------------------------------------------ indicazioni e fine
  // dove andare: chi disegna mette una freccia per ognuno (solo se e' fuori dallo schermo o lontano)
  indicazioni() {
    const lista = [];
    const rEli = this.richiestaDi('eli'), rGatto = this.richiestaDi('gatto');
    if (rEli?.circuito) {
      const i = this.natale.vicino(rEli.circuito);
      lista.push({ tipo: 'luci', x: i.x, y: i.y, su: i.su });
    } else if (rEli?.attiva) {
      if (rEli.posto) lista.push({ tipo: 'oggetto', oggetto: rEli.oggetto, ...rEli.posto });
      else lista.push({ tipo: 'eli', ...this.eli.piedi() });
    }
    if (this.mano === 'scatoletta') lista.push({ tipo: 'gatto', ...this.gatto.piedi() });
    else if (rGatto?.tipo === 'scatoletta' && this.scatolette.length) {
      const s = [...this.scatolette].sort((a, b) => distanza(this.ale, a) - distanza(this.ale, b))[0];
      lista.push({ tipo: 'scatoletta', x: s.x, y: s.y });
    } else if (rGatto?.tipo === 'coccole') lista.push({ tipo: 'gatto', ...this.gatto.piedi() });
    lista.push(...this.faccende.indicazioni());
    if (this.pancia >= SCAPPA && !this.seduta) lista.push({ tipo: 'bagno', ...centro(this.mappa.water) });
    if (!this.crocchette.length) lista.push({ tipo: 'letto', ...centro(this.mappa.partenze.L) });
    else if (!lista.length && this.senzaRaccolta > 4) lista.push({ tipo: 'crocchetta', ...this.crocchettaVicina() });
    return lista;
  }

  crocchettaVicina() {
    const qui = this.cellaAle();
    const c = [...this.crocchette].sort((a, b) => this.mappa.passi(a.cella, qui) - this.mappa.passi(b.cella, qui))[0];
    return { x: c.x, y: c.y, cella: c.cella };
  }

  controllaLetto() {
    if (this.crocchette.length || this.seduta || this.bloccato) return;
    const letto = centro(this.mappa.partenze.L);
    if (Math.hypot(this.ale.x - letto.x, this.ale.y - 8 - letto.y) > 34) return;
    if (this.pancia >= 1) { this.consiglio('primaBagno'); return; }
    this.chiudi('letto');
  }

  chiudi(esito) {
    if (this.finita) return;
    const dettagli = { lune: 0, tempo: 0, stelle: 0 };
    if (esito === 'letto') {
      dettagli.lune = this.lune * 100;
      dettagli.tempo = Math.round(this.resto) * 3;
      dettagli.stelle = 1 + (this.lune === 3 ? 1 : 0) + (this.resto > this.notte.secondi / 3 ? 1 : 0);
      this.punti += dettagli.lune + dettagli.tempo;
    }
    this.finita = { esito, ...dettagli };
    this.evento('fine', this.finita);
  }
}
