// La versione natalizia: dove sono le luci, chi le accende, dove gioca Tamiyo. Nessun disegno qui.
import { T, centro, distanza } from './mappa.js';

export const ALBERO = [9, 8];                              // nel corridoio, tra cucina e camera
const PALETTI = [[9, 1], [1, 12]];                         // gli interruttori in giardino: a nord e fuori dal salotto
const POSTI_GATTO = [                                      // casella da cui Tamiyo arriva alle lucine, e da che parte guarda
  { cella: [8, 8], verso: [1, 0] }, { cella: [10, 8], verso: [-1, 0] },
  { cella: [1, 4], verso: [-1, 0] }, { cella: [1, 9], verso: [-1, 0] }, { cella: [22, 5], verso: [1, 0] }, { cella: [22, 10], verso: [1, 0] },
];
const GIOCA = 6, ZAMPATA = 0.85, RINUNCIA = 14;            // secondi

export const INTERRUTTORI = [
  ...PALETTI.map((c) => ({ circuito: 'giardino', ...centro(c), raggio: 42, su: 34 })),
  { circuito: 'albero', ...centro(ALBERO), raggio: 50, su: 70 },
];

// a Natale il gioco parte gia' vestito a festa, dall'1 dicembre alla Befana
export const periodoNatalizio = (g = new Date()) => g.getMonth() === 11 || (g.getMonth() === 0 && g.getDate() <= 6);

export const mappaConAlbero = (righe) => righe.map((r, i) => (i === ALBERO[1] ? `${r.slice(0, ALBERO[0])}*${r.slice(ALBERO[0] + 1)}` : r));

export class Natale {
  constructor(partita) {
    this.p = partita;
    this.accese = { giardino: true, albero: true };
    this.chieste = 0;
    this.giocoTra = partita.tra(10, 16);
    this.gioco = null;                                     // { cella, verso, t, colpo, resta } mentre Tamiyo va o gioca
  }

  // ------------------------------------------------------------------ interruttori
  prepara(richiesta) {
    const circuito = this.p.scegli(['giardino', 'giardino', 'albero']);
    this.chieste += 1;
    return Object.assign(richiesta, { circuito, accendere: !this.accese[circuito] });
  }

  vicino(circuito) {
    const tutti = INTERRUTTORI.filter((i) => !circuito || i.circuito === circuito);
    return [...tutti].sort((a, b) => distanza(this.p.ale, a) - distanza(this.p.ale, b))[0];
  }

  // il pulsante esce dove Eli ha chiesto; senza richieste, se Ale si ferma li' apposta: passando di corsa non disturba
  azione() {
    const chiesta = this.p.richieste.find((r) => r.circuito)?.circuito, i = this.vicino(chiesta);
    if (distanza(this.p.ale, i) > i.raggio || this.p.seduta || !(chiesta || this.p.ale.fermo)) return null;
    return this.accese[i.circuito] ? { tipo: 'spegni', testo: 'Spegni', interruttore: i } : { tipo: 'accendi', testo: 'Accendi', interruttore: i };
  }

  premi({ circuito, x, y }) {
    this.accese = { ...this.accese, [circuito]: !this.accese[circuito] };
    const r = this.p.richieste.find((q) => q.circuito === circuito);
    this.p.evento('luci', { circuito, accese: this.accese[circuito], x, y });
    if (!r) return;
    this.p.esaudita(r);
    this.p.bolla('ale', 'Fatto!', 1.4);
  }

  // ------------------------------------------------------------------ Tamiyo e le lucine
  scegliGioco() {
    const qui = this.p.cellaAle();
    const vicini = [...POSTI_GATTO].sort((a, b) => this.p.mappa.passi(a.cella, qui) - this.p.mappa.passi(b.cella, qui)).slice(0, 3);
    this.gioco = { ...this.p.scegli(vicini), t: 0, colpo: 0.4, resta: RINUNCIA };
  }

  // vero = Tamiyo e' occupata con le luci
  aggiornaGatto(dt, gatto) {
    if (!this.gioco) {
      this.giocoTra -= dt;
      if (this.giocoTra > 0 || gatto.caccia > 0 || this.p.richiestaDi('gatto')) return false;
      this.scegliGioco();
    }
    const g = this.gioco, [c, r] = g.cella;
    const arrivata = gatto.cella[0] === c && gatto.cella[1] === r && (!gatto.verso || g.t > 0 || gatto.progresso < 0.2);
    if (!arrivata) {
      g.resta -= dt;
      if (g.resta <= 0) { this.smetti(); return false; }
      gatto.meta = g.cella;
      gatto.avanza(dt, (opzioni) => this.p.versoMeta(opzioni, g.cella));
      return true;
    }
    gatto.verso = null;                                    // il passo gia' iniziato verso la casella dopo non conta
    gatto.progresso = 0;
    gatto.ferma();
    gatto.faccia = g.verso;
    g.t += dt;
    g.colpo -= dt;
    if (g.colpo <= 0) {
      g.colpo = ZAMPATA;
      this.p.evento('zampata', { x: (c + 0.5 + g.verso[0] * 0.55) * T, y: (r + 0.5) * T - 8 });
    }
    if (g.t >= GIOCA) this.smetti();
    return true;
  }

  // da 0 a 1: quanto e' alzata la zampina in questo momento
  zampina() {
    if (!this.gioco || this.gioco.t <= 0) return 0;
    return Math.max(0, Math.sin((1 - this.gioco.colpo / ZAMPATA) * Math.PI));
  }

  smetti() { this.gioco = null; this.giocoTra = this.p.tra(26, 40); }
}
