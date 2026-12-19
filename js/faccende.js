// Le faccende della notte: vaso, telefono, palla di pelo, temporale, lavatrice, divano. E i poteri: caffe' e pantofole.
// Solo regole, nessun disegno: una faccenda e' { tipo, fase, resta, massima, progresso, x, y, ... }.
import { T, centro, distanza } from './mappa.js';
import { Camminatore } from './personaggi.js';
import { BOLLE } from './testi.js';

// tavolino con il vaso, da dove lo spinge Tamiyo e verso quale lato
export const TAVOLINI = [
  { cella: [5, 8], gatto: [6, 8], verso: -1 }, { cella: [18, 8], gatto: [17, 8], verso: 1 },
  { cella: [11, 11], gatto: [12, 11], verso: -1 }, { cella: [18, 11], gatto: [17, 11], verso: 1 },
];
export const LAVATRICE = [18, 4], STENDINO = [1, 7];
export const CONTATORE = { x: 13.5 * T, y: 7.55 * T };                 // sul muro del corridoio
export const DIVANO = { x: 6.5 * T, y: 11.5 * T + 4, cella: [5, 12] };
export const SOLIDI_NUOVI = [...TAVOLINI.map((v) => v.cella), LAVATRICE, STENDINO];

const TENUTA = 1.2, CADUTA = 0.45, HURP = 1.7;                         // secondi
const CORRE = { forte: 160, piano: 58, raffica: 0.85, calma: 1.15 };   // la palla di pelo va a folate
const SQUILLO = 1.7, RUMORE = 0.6, SONNO = 40;
const VALORE = { vaso: 120, cocci: 60, palla: 130, buio: 110, telefono: 90, lavatrice: 140, divano: 160 };
const PAZIENZA = { vaso: 12, cocci: 35, palla: 42, buio: 45, telefono: 24, lavatrice: 55, divano: 60 };
export const POTERI = { caffe: { durata: 10, spinta: 1.3 }, pantofole: { durata: 15, spinta: 1 } };
const POTERE_TRA = [38, 55];
const SUBITO = 12, PAUSA = 4;                                         // prima faccenda se serve alla missione; respiro dopo una cosa finita

const dentroCasa = ([c, r]) => c > 3 && c < 20 && r > 2 && r < 14;

export class Faccende {
  constructor(partita) {
    this.p = partita;
    this.lista = [];
    this.vasi = TAVOLINI.map((t) => ({ ...t, ...centro(t.cella), rotto: false }));
    this.recenti = [];
    this.prima = partita.missione?.serve ?? null;                       // la missione ha bisogno di questa: arriva per prima
    this.tra = this.prima ? Math.min(SUBITO, partita.notte.faccende.prima) : partita.notte.faccende.prima;
    this.dormito = false;
    this.sonno = 0;                                                     // secondi di sonno tranquillo di Eli sotto il plaid
    this.panni = false;
    this.potere = null;
    this.terra = null;
    this.potereTra = partita.tra(...POTERE_TRA) * 0.6;
    this.contaPoteri = partita.caso() < 0.5 ? 0 : 1;
  }

  di(tipo) { return this.lista.find((f) => f.tipo === tipo); }

  get buio() { return !this.p.finita && !!this.di('buio'); }            // finita la notte la luce torna

  // quelle da far vedere: mentre Tamiyo ci sta ancora pensando non si dice niente
  get visibili() { return this.lista.filter((f) => !['va', 'hurp', 'cade'].includes(f.fase)); }

  get eliDorme() { return this.di('divano')?.fase === 'dorme' || this.sonno > 0; }

  // ------------------------------------------------------------------ nascono
  puo(tipo) {
    const p = this.p;
    if (this.di(tipo)) return false;
    if (tipo === 'vaso') return !p.richiestaDi('gatto') && !p.bloccato && !p.natale?.gioco && !this.di('palla') && this.vasi.some((v) => !v.rotto);
    if (tipo === 'palla') return dentroCasa(p.gatto.cellaAttuale()) && !p.bloccato && !this.di('vaso');
    if (tipo === 'divano') return !this.dormito && this.sonno <= 0 && p.eli.modo === 'giro' && !p.richiestaDi('eli') && !this.di('telefono') && p.crocchette.length > 8;
    return true;
  }

  nasce(voluta) {
    const tipi = this.p.notte.faccende.tipi.filter((t) => this.puo(t));
    const nuove = tipi.filter((t) => !this.recenti.includes(t));
    const aCaso = () => (tipi.length ? this.p.scegli(nuove.length ? nuove : tipi) : null);
    const tipo = voluta ?? (tipi.includes(this.prima) ? this.prima : aCaso());
    if (!tipo) return null;
    if (tipo === this.prima) this.prima = null;
    this.recenti = [tipo, ...this.recenti].slice(0, 2);
    const f = { tipo, fase: 'attiva', t: 0, progresso: 0, ...this.prepara(tipo) };
    this.limite(f, PAZIENZA[tipo] * this.p.notte.faccende.calma);
    this.lista = [...this.lista, f];
    if (this.visibili.includes(f)) this.annuncia(f);
    return f;
  }

  limite(f, secondi) { f.resta = secondi; f.massima = secondi; }

  annuncia(f) {
    this.p.evento('faccenda', { faccenda: f.tipo, fase: f.fase, x: f.x, y: f.y });
    this.p.consiglio(f.fase === 'cocci' ? 'cocci' : f.tipo);
  }

  prepara(tipo) {
    const p = this.p;
    if (tipo === 'vaso') {
      const interi = this.vasi.filter((v) => !v.rotto).sort((a, b) => p.mappa.passi(a.gatto, p.cellaAle()) - p.mappa.passi(b.gatto, p.cellaAle()));
      const vaso = p.scegli(interi.slice(0, 2));
      return { fase: 'va', vaso, x: vaso.x, y: vaso.y };
    }
    if (tipo === 'palla') { p.evento('hurp', { ...p.gatto.piedi() }); return { fase: 'hurp', ...p.gatto.piedi() }; }
    if (tipo === 'buio') { p.bolla('ale', p.scegli(BOLLE.aleBuio), 1.8); return { x: CONTATORE.x, y: CONTATORE.y }; }
    if (tipo === 'telefono') return { ...this.postoLontano(6), squilla: 0.1 };
    if (tipo === 'lavatrice') return { fase: 'balla', ...centro(LAVATRICE) };
    return { fase: 'va', x: DIVANO.x, y: DIVANO.y };
  }

  postoLontano(passi) {
    const m = this.p.mappa, qui = this.p.cellaAle();
    const libere = [...m.raggiungibili.values()].filter((c) => dentroCasa(c) && !'dLEG'.includes(m.carattere(c)) && m.passi(c, qui) >= passi);
    return centro(this.p.scegli(libere));
  }

  // ------------------------------------------------------------------ un passo
  aggiorna(dt) {
    this.aggiornaPoteri(dt);
    const calma = this.p.seduta || this.p.pancia >= 0.6;                // prima il bagno: le faccende aspettano
    for (const f of [...this.lista]) {
      f.t += dt;
      this[`passo_${f.tipo}`]?.(f, dt);
      if (this.p.finita) return;
      if (!this.visibili.includes(f)) continue;
      f.resta -= dt * (calma ? 0.4 : 1);
      if (f.resta <= 0) this.scaduta(f);
      if (this.p.finita) return;
    }
    if (this.sonno > 0 && (this.sonno -= dt) <= 0) { this.p.eliTornaAlGiro(); this.p.eli.attesa = 5; }
    if (!this.p.crocchette.length) return;
    this.tra -= dt * (calma ? 0.3 : 1);
    if (this.tra > 0) return;
    if (this.p.carico >= this.p.notte.insieme) { this.tra = PAUSA; return; }
    this.tra = this.nasce() ? this.p.tra(...this.p.notte.faccende.ogni) * (this.p.agitata ? 0.7 : 1) : 2;
  }

  passo_vaso(f) {
    if (f.fase === 'va' && f.t > 14) { this.togli(f); return; }
    if (f.fase === 'spinge' && distanza(this.p.ale, f.vaso) < 42) { this.salvaVaso(f); return; }
    if (f.fase !== 'cade' || f.t < CADUTA) return;
    f.fase = 'cocci';
    f.y = f.vaso.y + T * 0.8;
    f.vaso.rotto = true;
    this.limite(f, PAZIENZA.cocci * this.p.notte.faccende.calma);
    this.annuncia(f);
    this.rumore(f);
  }

  salvaVaso(f) {
    this.p.bolla('ale', this.p.scegli(BOLLE.aleVaso), 1.6);
    this.p.evento('vasoSalvo', { x: f.x, y: f.y });
    this.fatta(f, VALORE.vaso);
    this.p.vaiACaccia(7);
  }

  passo_palla(f, dt) {
    if (f.fase === 'hurp') {
      if (f.t < HURP) return;
      f.corpo = new Camminatore(this.p.mappa, this.p.gatto.cellaAttuale(), CORRE.forte);
      Object.assign(f, { fase: 'corre', folata: 0, t: 0 });
      this.annuncia(f);
    }
    f.folata -= dt;
    if (f.folata <= 0) {
      f.forte = !f.forte;
      f.folata = f.forte ? CORRE.raffica : CORRE.calma;
      if (f.forte) this.p.evento('folata', { ...f.corpo.piedi(), dir: f.corpo.dir });
    }
    f.corpo.velocita = f.forte ? CORRE.forte : CORRE.piano;
    f.corpo.meta = f.corpo.cella;
    f.corpo.avanza(dt, (opzioni) => this.scappa(opzioni));
    Object.assign(f, f.corpo.piedi());
    if (f.t > 0.6 && distanza(this.p.ale, f) < 25) { this.p.evento('pallaPresa', { x: f.x, y: f.y, secondi: f.t }); this.fatta(f, VALORE.palla); }
  }

  scappa(opzioni) {
    const dentro = opzioni.filter((o) => dentroCasa(o.cella)), scelte = dentro.length ? dentro : opzioni;
    if (this.p.caso() < 0.35) return this.p.scegli(scelte);
    const qui = this.p.cellaAle(), lontano = (o) => this.p.mappa.passi(o.cella, qui), massimo = Math.max(...scelte.map(lontano));
    return this.p.scegli(scelte.filter((o) => lontano(o) === massimo));
  }

  passo_telefono(f, dt) {
    f.squilla -= dt;
    if (f.squilla <= 0) { f.squilla = SQUILLO; this.p.evento('squillo', { x: f.x, y: f.y }); }
  }

  passo_lavatrice(f, dt) {
    if (f.fase !== 'balla') return;
    f.batte = (f.batte ?? 0.2) - dt;
    if (f.batte <= 0) { f.batte = 1.1; this.p.evento('centrifuga', { x: f.x, y: f.y }); }
  }

  passo_divano(f, dt) {
    const p = this.p;
    if (f.fase === 'va') {
      if (f.t > 16 || p.eli.modo !== 'giro' || p.richiestaDi('eli')) this.togli(f);
      return;
    }
    f.russa = (f.russa ?? 1) - dt;
    if (f.russa <= 0) { f.russa = 3.2; p.evento('russa', { x: DIVANO.x, y: DIVANO.y }); }
    const vicino = distanza(p.ale, DIVANO) < 118 && p.mappa.stanzaDi(p.cellaAle()) === 'salotto';
    f.rumore = Math.max(0, (f.rumore ?? 0) + (vicino && !p.ale.fermo && !p.silenzioso ? dt : -dt * 0.5));
    if (f.rumore > RUMORE) { this.svegliaEli(f); return; }
    if (!f.preso) {
      if (Math.hypot(p.ale.x - f.x, p.ale.y - 7 - f.y) > 26) return;
      f.preso = true;
      p.evento('oggetto', { x: f.x, y: f.y });
      Object.assign(f, { x: DIVANO.x, y: DIVANO.y });
    } else if (distanza(p.ale, DIVANO) < 54) {
      this.sonno = SONNO;
      p.evento('coperta', { x: DIVANO.x, y: DIVANO.y });
      this.fatta(f, VALORE.divano);
    }
  }

  svegliaEli(f) {
    if (f) { this.togli(f); this.p.evento('faccendaPersa', { faccenda: 'divano' }); }
    this.sonno = 0;
    this.p.eli.attesa = 0;
    this.p.eliArriva();
    this.p.bolla('eli', 'Chi è?!', 1.8);
    this.p.evento('sospetta');
  }

  // un rumore forte: se Eli e' libera viene a vedere, se dorme si sveglia
  rumore({ x, y }) {
    const e = this.p.eli, divano = this.di('divano');
    if (this.eliDorme) { this.svegliaEli(divano); return; }
    if (e.modo !== 'giro' || this.p.richiestaDi('eli')) return;
    if (divano) this.togli(divano);
    this.p.eliCerca();
    const cella = [Math.floor(x / T), Math.floor(y / T)];
    e.meta = this.p.mappa.libera(cella) ? cella : this.p.mappa.vicini(cella)[0]?.cella ?? e.meta;
  }

  // ------------------------------------------------------------------ finiscono
  togli(f) {
    this.lista = this.lista.filter((q) => q !== f);
    if (f.fase === 'va' && f.tipo === this.p.missione?.serve) this.prima = f.tipo;      // saltata prima di cominciare: la missione la aspetta ancora
  }

  fatta(f, valore) {
    this.togli(f);
    this.p.punti += valore;
    this.p.affanno = Math.max(0, this.p.affanno - 0.15);
    this.p.evento('faccendaFatta', { faccenda: f.tipo, fase: f.fase, x: f.x, y: f.y, valore });
  }

  scaduta(f) {
    if (f.tipo === 'vaso' && f.fase === 'spinge') {
      Object.assign(f, { fase: 'cade', t: 0 });
      this.p.evento('vasoCade', { x: f.x, y: f.y });
      this.p.vaiACaccia(8);
      return;
    }
    this.togli(f);
    this.p.affanno = Math.min(0.95, this.p.affanno + 0.2);
    this.p.evento('faccendaPersa', { faccenda: f.tipo });
    if (f.tipo === 'divano') this.svegliaEli();
    if (f.tipo === 'telefono') this.rumore(f);
    if (this.p.notte.faccende.severa) this.p.perdiLuna('faccenda');
  }

  // ------------------------------------------------------------------ il pulsante
  azione() {
    const p = this.p;
    if (p.seduta) return null;
    for (const f of this.visibili) {
      const voce = this.voce(f);
      if (!voce || Math.hypot(p.ale.x - f.x, p.ale.y - 7 - f.y) > voce.raggio) continue;
      return { tipo: 'fai', testo: voce.testo, tieni: voce.tieni, progresso: f.progresso, faccenda: f };
    }
    return null;
  }

  voce(f) {
    if (f.fase === 'cocci') return { testo: 'Raccogli', raggio: 36, tieni: true };
    if (f.tipo === 'telefono') return { testo: 'Zitto!', raggio: 38 };
    if (f.tipo === 'buio') return { testo: 'Luce!', raggio: 54 };
    if (f.fase === 'balla') return { testo: 'Svuota', raggio: 50 };
    if (f.fase === 'stendi') return { testo: 'Stendi', raggio: 50, tieni: true };
    return null;
  }

  premi(dt, premuto, nuovo, azione) {
    for (const f of this.lista) {
      if (azione?.faccenda !== f || !premuto) { f.progresso = Math.max(0, f.progresso - dt * 0.3); continue; }
      if (!azione.tieni) { if (nuovo) this.compi(f); continue; }
      f.progresso += dt / TENUTA + (nuovo ? 0.08 : 0);
      if (f.progresso >= 1) this.compi(f);
    }
  }

  compi(f) {
    if (f.fase === 'balla') {
      Object.assign(f, { fase: 'stendi', ...centro(STENDINO), progresso: 0 });
      this.p.evento('oggetto', { ...centro(LAVATRICE) });
      this.p.consiglio('stendi');
      return;
    }
    if (f.tipo === 'lavatrice') this.panni = true;
    this.fatta(f, f.fase === 'cocci' ? VALORE.cocci : VALORE[f.tipo]);
  }

  // ------------------------------------------------------------------ poteri
  aggiornaPoteri(dt) {
    const p = this.p;
    if (this.potere && (this.potere.resta -= dt) <= 0) { this.potere = null; p.evento('potereFinito'); }
    if (this.terra) {
      const { tipo, x, y } = this.terra;
      if (Math.hypot(p.ale.x - x, p.ale.y - 7 - y) > 26 || p.seduta) return;
      const { durata } = POTERI[tipo];
      this.terra = null;
      this.potere = { tipo, resta: durata, massima: durata };
      p.evento('potere', { potere: tipo, x, y });
      p.consiglio(tipo);
      return;
    }
    if (this.potere || (this.potereTra -= dt) > 0) return;
    this.potereTra = p.tra(...POTERE_TRA);
    this.terra = { tipo: ['caffe', 'pantofole'][this.contaPoteri++ % 2], ...this.postoLontano(3) };
  }

  // ------------------------------------------------------------------ Tamiyo ed Eli presi da altro: vero = ci pensa questo file
  aggiornaGatto(dt, k) {
    if (this.di('palla')?.fase === 'hurp') { k.ferma(); return true; }
    const f = this.di('vaso');
    if (!f || (f.fase !== 'va' && f.fase !== 'spinge')) return false;
    const [c, r] = f.vaso.gatto;
    if (f.fase === 'va' && (k.cella[0] !== c || k.cella[1] !== r || (k.verso && k.progresso > 0.2))) {
      k.meta = f.vaso.gatto;
      k.velocita = 105;
      k.avanza(dt, (opzioni) => this.p.versoMeta(opzioni, f.vaso.gatto));
      return true;
    }
    if (f.fase === 'va') {
      k.verso = null;
      k.progresso = 0;
      f.fase = 'spinge';
      this.limite(f, this.p.notte.faccende.spinta);
      this.annuncia(f);
      this.p.evento('miao');
    }
    k.ferma();
    k.faccia = [f.vaso.verso, 0];
    f.zampa = (f.zampa ?? 0) + dt;
    if (f.zampa >= 0.9) { f.zampa = 0; this.p.evento('spintarella', { x: f.x, y: f.y }); }
    return true;
  }

  aggiornaEli(dt, e) {
    if (this.sonno > 0) { e.ferma(); return true; }
    const f = this.di('divano');
    if (!f) return false;
    if (f.fase === 'dorme') { e.ferma(); return true; }
    if (e.cella[0] !== DIVANO.cella[0] || e.cella[1] !== DIVANO.cella[1] || (e.verso && e.progresso > 0.25)) {
      e.meta = DIVANO.cella;
      e.avanza(dt, (opzioni) => this.p.versoMeta(opzioni, DIVANO.cella));
      return true;
    }
    e.verso = null;                                                     // il passo gia' iniziato non conta
    e.progresso = 0;
    this.dormito = true;
    Object.assign(f, { fase: 'dorme', ...this.postoLontano(5) });
    e.ferma();
    this.p.bolla('eli', 'Solo cinque minuti...', 2.4);
    this.annuncia(f);
    return true;
  }

  // ------------------------------------------------------------------ per chi disegna
  indicazioni() {
    const su = (f) => (f.fase === 'spinge' ? 50 : { buio: 34, lavatrice: 42 }[f.tipo] ?? 24);
    return this.visibili.map((f) => ({ tipo: 'faccenda', icona: this.icona(f), x: f.x, y: f.y, su: su(f) }));
  }

  icona(f) {
    if (f.fase === 'cocci') return 'cocci';
    if (f.fase === 'stendi') return 'panni';
    if (f.tipo === 'divano') return f.preso ? 'eli' : 'plaid';
    return f.tipo;
  }
}
