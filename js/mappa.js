// La casa di Via Castelfidardo: muri, stanze, percorsi e linee di vista. Nessun disegno qui.
import dati from './dati_casa.js';

export const T = 32;
const SOLIDI = new Set('#wqHZTASKNVFPBWYUXDMIp*');
const MURI = new Set('#wqH');
export const DIREZIONI = [[0, -1], [0, 1], [-1, 0], [1, 0]];

// rettangoli in caselle: colonna da, riga da, colonna a, riga a (tutto il resto, all'aperto, e' giardino)
export const STANZE = {
  cucina: { nome: 'Cucina', r: [4, 4, 8, 6] },
  camera: { nome: 'Camera', r: [10, 4, 14, 6] },
  bagno: { nome: 'Bagno', r: [16, 4, 19, 6] },
  corridoio: { nome: 'Corridoio', r: [4, 8, 19, 9] },
  salotto: { nome: 'Salotto', r: [4, 10, 8, 13] },
  studio: { nome: 'Studio', r: [10, 11, 14, 13] },
  cameretta: { nome: 'Cameretta', r: [16, 11, 19, 13] },
  giardino: { nome: 'Giardino', r: null },
};

export class Mappa {
  constructor(righe = dati.casa.mappa) {
    this.righe = righe;
    this.colonne = righe[0].length;
    this.altezza = righe.length;
    this.partenze = {};
    this.cacheDistanze = new Map();
    righe.forEach((riga, r) => [...riga].forEach((ch, c) => {
      if ('LEG'.includes(ch)) this.partenze[ch] = [c, r];
      if (ch === 'Y') this.water = [c, r];
    }));
    this.raggiungibili = this.esplora(this.partenze.L);
    this.giardino = [...this.raggiungibili.values()].filter((k) => this.stanzaDi(k) === 'giardino' && this.carattere(k) !== 'd');
  }

  chiave([c, r]) { return r * this.colonne + c; }

  carattere([c, r]) {
    return c >= 0 && r >= 0 && c < this.colonne && r < this.altezza ? this.righe[r][c] : '#';
  }

  libera(cella) { return !SOLIDI.has(this.carattere(cella)); }

  muro(cella) { return MURI.has(this.carattere(cella)); }

  vicini([c, r]) {
    return DIREZIONI.map((d) => ({ d, cella: [c + d[0], r + d[1]] })).filter((v) => this.libera(v.cella));
  }

  esplora(da) {
    const visti = new Map([[this.chiave(da), da]]);
    const coda = [da];
    while (coda.length) {
      for (const { cella } of this.vicini(coda.shift())) {
        if (!visti.has(this.chiave(cella))) { visti.set(this.chiave(cella), cella); coda.push(cella); }
      }
    }
    return visti;
  }

  // passi da ogni casella fino a 'meta': basta scendere di numero per arrivarci
  distanze(meta) {
    const k = this.chiave(meta);
    if (!this.cacheDistanze.has(k)) {
      const dist = new Map([[k, 0]]);
      const coda = [meta];
      while (coda.length) {
        const cur = coda.shift();
        for (const { cella } of this.vicini(cur)) {
          if (!dist.has(this.chiave(cella))) { dist.set(this.chiave(cella), dist.get(this.chiave(cur)) + 1); coda.push(cella); }
        }
      }
      this.cacheDistanze.set(k, dist);
    }
    return this.cacheDistanze.get(k);
  }

  passi(da, a) { return this.distanze(a).get(this.chiave(da)) ?? 999; }

  // niente muri ne' mobili tra due caselle: serve alla vista di Eli
  lineaLibera(a, b) {
    const n = Math.max(2, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) * 4));
    for (let i = 1; i < n; i++) {
      const cella = [Math.round(a[0] + ((b[0] - a[0]) * i) / n), Math.round(a[1] + ((b[1] - a[1]) * i) / n)];
      const estremo = (cella[0] === a[0] && cella[1] === a[1]) || (cella[0] === b[0] && cella[1] === b[1]);
      if (!estremo && !this.libera(cella)) return false;
    }
    return true;
  }

  // quanto lontano arriva un raggio (in pixel) prima di un muro: disegna luce e sguardo che non passano i muri
  raggio(x, y, angolo, massimo) {
    const dx = Math.cos(angolo), dy = Math.sin(angolo);
    for (let d = 0; d < massimo; d += 3) {
      if (this.muro([Math.floor((x + dx * d) / T), Math.floor((y + dy * d) / T)])) return Math.min(massimo, d + 26);
    }
    return massimo;
  }

  stanzaDi([c, r]) {
    for (const [id, s] of Object.entries(STANZE)) {
      if (s.r && c >= s.r[0] && c <= s.r[2] && r >= s.r[1] && r <= s.r[3]) return id;
    }
    return 'giardino';
  }

  pavimento(cella) {
    const stanza = this.stanzaDi(cella);
    if (stanza === 'giardino') return this.carattere(cella) === 'd' ? 'legno' : 'erba';
    return stanza === 'cucina' || stanza === 'bagno' ? 'piastrelle' : 'legno';
  }
}

// aggiunge mobili nuovi (casella piena) alla pianta
export const conSolidi = (righe, celle) => righe.map((riga, r) => [...riga].map((ch, c) => (celle.some((k) => k[0] === c && k[1] === r) ? '*' : ch)).join(''));

export const centro = ([c, r]) => ({ x: (c + 0.5) * T, y: (r + 0.5) * T + 4 });
export const distanza = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
