// Tutto cio' che si vede a Natale: neve, file di lucine in giardino, albero, interruttori, zampina di Tamiyo.
import dati from './dati_casa.js';
import { T } from './mappa.js';
import { ALBERO, INTERRUTTORI } from './natale.js';

const COLORI = ['#ff5f5f', '#ffd45e', '#5dffa4', '#62bdff', '#ff8fe2'];
const GIARDINO = { x0: 25, y0: 35, x1: 743, y1: 509 };            // il filo corre al limite del prato
const CASA = { x0: 92, y0: 60, x1: 676, y1: 482 };                // qui dentro non nevica
const PASSO_LUCE = 18, CAMPATA = 94, PIEDE_ALBERO = { x: (ALBERO[0] + 0.5) * T, y: (ALBERO[1] + 1) * T - 1 };
const FIOCCHI = 90, ACCENSIONE = 0.7;                             // secondi: le lucine si accendono una dopo l'altra

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// le lucine lungo un lato, con il filo che pende tra un paletto e l'altro
function lato(x0, y0, x1, y1, giu) {
  const lungo = Math.hypot(x1 - x0, y1 - y0), n = Math.round(lungo / PASSO_LUCE), campate = Math.round(lungo / CAMPATA);
  return Array.from({ length: n }, (_, i) => {
    const k = i / n, pende = Math.abs(Math.sin(k * campate * Math.PI)) * 6;
    return { x: x0 + (x1 - x0) * k + (giu ? 0 : pende * giuVerso(x0)), y: y0 + (y1 - y0) * k + (giu ? pende : 0) };
  });
}
const giuVerso = (x) => (x < 300 ? -0.6 : 0.6);

const G = GIARDINO;
const FILO = [...lato(G.x0, G.y0, G.x1, G.y0, true), ...lato(G.x1, G.y0, G.x1, G.y1, false), ...lato(G.x1, G.y1, G.x0, G.y1, true), ...lato(G.x0, G.y1, G.x0, G.y0, false)];
const LUCI_ALBERO = [[0, -62], [-5, -54], [6, -50], [-9, -44], [1, -42], [10, -38], [-13, -32], [-3, -31], [8, -28], [15, -24], [-17, -20], [-7, -19], [3, -17], [13, -14], [-12, -11], [19, -13]]
  .map(([dx, dy]) => ({ x: PIEDE_ALBERO.x + dx, y: PIEDE_ALBERO.y + dy }));
const PALETTI = [...Array(9)].flatMap((_, i) => [[G.x0 + i * ((G.x1 - G.x0) / 8), G.y0], [G.x0 + i * ((G.x1 - G.x0) / 8), G.y1]])
  .concat([1, 2, 3, 4].flatMap((i) => [[G.x0, G.y0 + i * ((G.y1 - G.y0) / 5)], [G.x1, G.y0 + i * ((G.y1 - G.y0) / 5)]]));

// gli alberi del giardino stanno nel foglio dei mobili, primo pezzo: un po' di neve sulle chiome
function mobiliInnevati(mobili) {
  const a = tela(mobili.width, mobili.height), c = a.getContext('2d', { willReadFrequently: true });
  c.drawImage(mobili, 0, 0);
  const foto = c.getImageData(0, 0, 64, 84), d = foto.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 1] <= d[i] || d[i + 1] <= d[i + 2]) continue;
    const alto = 1 - Math.floor(i / 256) / 84, k = Math.max(0, Math.min(0.9, (d[i + 1] - 70) / 70 + alto * 0.35 - 0.2));
    [225, 236, 252].forEach((v, n) => { d[i + n] += (v - d[i + n]) * k; });
  }
  c.putImageData(foto, 0, 0);
  return a;
}

// la neve copre prato e chiome, non la casa: si calcola una volta sola
function innevata(casa, bordo) {
  const a = tela(casa.width, casa.height), c = a.getContext('2d', { willReadFrequently: true });
  c.drawImage(casa, 0, 0);
  const foto = c.getImageData(0, 0, a.width, a.height), d = foto.data;
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % a.width, py = Math.floor(i / 4 / a.width), x = px - bordo, y = py - bordo;
    const dentro = x > CASA.x0 + 4 && x < CASA.x1 - 4 && y > CASA.y0 + 4 && y < CASA.y1 - 12;
    if (dentro || d[i + 1] < d[i] || d[i + 1] < d[i + 2]) continue;        // solo il verde, fuori casa
    const luce = (d[i] + d[i + 1] * 2 + d[i + 2]) / 4, prato = x > 32 && x < 736 && y > 0 && y < 480 + T;
    const neve = prato ? 0.82 : Math.max(0.25, Math.min(0.85, (luce - 40) / 60)), v = prato ? 196 + (luce - 110) * 0.7 : 130 + luce * 0.75;
    d[i] += (v * 0.93 - d[i]) * neve;
    d[i + 1] += (v * 0.98 - d[i + 1]) * neve;
    d[i + 2] += (Math.min(255, v * 1.1) - d[i + 2]) * neve;
  }
  c.putImageData(foto, 0, 0);
  return a;
}

function creaAlbero() {
  const L = 56, H = 84, a = tela(L, H), c = a.getContext('2d'), m = L / 2;
  const punto = (x, y, w, h, colore) => { c.fillStyle = colore; c.fillRect(x, y, w, h); };
  punto(m - 4, 68, 8, 8, '#2a1206'); punto(m - 3, 68, 6, 8, '#6b3d1c');
  punto(m - 9, 73, 18, 10, '#2a1206'); punto(m - 8, 74, 16, 8, '#b3343f'); punto(m - 8, 74, 16, 2, '#e25a62');
  const palchi = [[14, 34, 13], [28, 52, 19], [44, 71, 25]];               // da y, a y, mezza larghezza in fondo
  for (const contorno of [true, false]) for (const [y0, y1, largo] of [...palchi].reverse()) for (let y = y0; y < y1; y++) {
    const k = (y - y0) / (y1 - y0), w = Math.round(3 + (largo - 3) * k + ((y % 4) - 1.5) * 0.7);
    if (contorno) { punto(m - w - 1, y - 1, w * 2 + 2, 3, '#0c2a1c'); continue; }
    punto(m - w, y, w * 2, 1, k > 0.82 ? '#14522f' : '#1f7040');
    punto(m - w, y, Math.round(w * 0.7), 1, k > 0.82 ? '#1f7040' : '#2f9153');
    if (y % 5 === 0) punto(m - w + 3, y, 3, 1, '#58bd74');
    if (y % 6 === 2) punto(m + Math.round(w * 0.35), y, 3, 1, '#14522f');
  }
  [[-6, 31, '#e8b23c'], [5, 27, '#d8434e'], [-12, 48, '#d8434e'], [2, 45, '#e8b23c'], [12, 50, '#62bdff'], [-18, 66, '#e8b23c'], [-4, 62, '#d8434e'], [9, 66, '#e8b23c'], [19, 68, '#d8434e']]
    .forEach(([x, y, colore]) => { punto(m + x - 2, y - 2, 4, 4, '#1a0f1e'); punto(m + x - 1, y - 2, 3, 3, colore); punto(m + x - 1, y - 2, 1, 1, '#fff4dc'); });
  c.fillStyle = '#2a1206'; stella(c, m, 10, 10); c.fillStyle = '#ffd84f'; stella(c, m, 10, 8); punto(m - 1, 6, 2, 3, '#fff6c8');
  for (const [x, w, colore, nastro] of [[2, 12, '#3b78c9', '#ffe066'], [40, 14, '#c93a48', '#fff0d0']]) {
    punto(x - 1, 73, w + 2, 11, '#1a0f1e'); punto(x, 74, w, 9, colore); punto(x + w / 2 - 1, 74, 2, 9, nastro); punto(x, 77, w, 1, nastro); punto(x + w / 2 - 3, 72, 2, 2, nastro); punto(x + w / 2 + 1, 72, 2, 2, nastro);
  }
  return a;
}

function stella(c, x, y, r) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, l = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); }
  c.fill();
}

export class Luminarie {
  constructor(disegno, bordo) {
    this.d = disegno;
    this.casa = innevata(disegno.img.casa, bordo);
    this.mobili = mobiliInnevati(disegno.img.mobili);
    this.albero = creaAlbero();
    this.calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.accese = { giardino: 1, albero: 1 };                     // quanta fila e' accesa, da 0 a 1
    this.fiocchi = Array.from({ length: FIOCCHI }, (_, i) => ({ x: (i * 173) % 997, y: (i * 311) % 997, v: 20 + (i % 5) * 6, r: 1 + (i % 3) * 0.6 }));
  }

  aggiorna(p, dt) {
    for (const k of Object.keys(this.accese)) {
      const meta = p.natale.accese[k] ? 1 : 0, passo = dt / ACCENSIONE;
      this.accese[k] = meta > this.accese[k] ? Math.min(1, this.accese[k] + passo) : Math.max(0, this.accese[k] - passo * 2);
    }
  }

  inVista({ x, y }, m = 20) {
    const d = this.d, vx = -d.ox / d.k, vy = -d.oy / d.k;
    return x > vx - m && x < vx + d.vw + m && y > vy - m && y < vy + d.vh + m;
  }

  // sfumano piano (meno di un lampo al secondo): nessun flash fastidioso
  forza(i, t) { return this.calma ? 0.9 : 0.72 + 0.28 * Math.sin(t * 2.4 + i * 2.1); }

  // dove Tamiyo tocca, il filo dondola
  spostata(q, p, t) {
    const z = this.zampata;
    if (!z || t - z.t > 1.4 || t < z.t) return q;
    const vicino = Math.max(0, 1 - Math.hypot(q.x - z.x, q.y - z.y) / 46);
    const onda = Math.sin((t - z.t) * 15) * Math.exp(-(t - z.t) * 2.6) * vicino * 6;
    return vicino ? { x: q.x + onda, y: q.y + Math.abs(onda) * 0.4 } : q;
  }

  aTerra(p, t) {
    const c = this.d.c;
    for (const [x, y] of PALETTI) {
      c.fillStyle = '#1a0f1e'; c.fillRect(x - 2, y - 7, 4, 15);
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#d8434e' : '#fff6ea'; c.fillRect(x - 1, y - 6 + i * 2.2, 2, 2.2); }
    }
    c.strokeStyle = '#17301f'; c.lineWidth = 1.2;
    c.beginPath();
    FILO.forEach((q, i) => { const s = this.spostata(q, p, t); if (i) c.lineTo(s.x, s.y); else c.moveTo(s.x, s.y); });
    c.closePath(); c.stroke();
    for (const q of FILO) { if (!this.inVista(q)) continue; const s = this.spostata(q, p, t); c.fillStyle = '#4a4660'; c.fillRect(s.x - 1.5, s.y, 3, 4); }
  }

  // da mettere in fila con mobili e persone: [piede, disegna]
  corpi(p) {
    const c = this.d.c;
    const paletti = INTERRUTTORI.filter((i) => i.circuito === 'giardino').map((i) => [i.y + 10, () => {
      this.d.ombra(i.x, i.y + 10, 7);
      c.fillStyle = '#1a0f1e'; c.fillRect(i.x - 3, i.y - 14, 6, 25); c.fillRect(i.x - 8, i.y - 24, 16, 16);
      for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#d8434e' : '#fff6ea'; c.fillRect(i.x - 2, i.y - 8 + k * 2.25, 4, 2.25); }
      c.fillStyle = '#e9e2f5'; c.fillRect(i.x - 7, i.y - 23, 14, 14);
      const su = p.natale.accese.giardino;
      c.fillStyle = su ? '#3fbf73' : '#8a3a4a'; c.fillRect(i.x - 3, i.y - 21, 6, 10);
      c.fillStyle = '#fffaf0'; c.fillRect(i.x - 2, i.y - (su ? 20 : 16), 4, 4);
    }]);
    return [...paletti, [PIEDE_ALBERO.y - 2, () => {
      this.d.ombra(PIEDE_ALBERO.x, PIEDE_ALBERO.y, 24);
      const dondola = this.zampata?.albero && !this.calma ? Math.sin((this.ora - this.zampata.t) * 14) * Math.exp(-(this.ora - this.zampata.t) * 3) * 0.035 : 0;
      c.save();
      c.translate(PIEDE_ALBERO.x, PIEDE_ALBERO.y);
      c.rotate(dondola);
      c.drawImage(this.albero, -28, -82);
      c.restore();
    }]];
  }

  illumina(p, t) {
    const d = this.d;
    FILO.forEach((q, i) => {
      if (i % 2 || i / FILO.length > this.accese.giardino || !this.accese.giardino || !this.inVista(q, 60)) return;
      d.macchia(q.x, q.y, 50, COLORI[i % 5], 0.42 * this.forza(i, t));
    });
    if (this.accese.albero) d.macchia(PIEDE_ALBERO.x, PIEDE_ALBERO.y - 34, 92, '#ffc98a', 0.8 * this.accese.albero);
    d.macchia(PIEDE_ALBERO.x, PIEDE_ALBERO.y - 34, 46, '#8f86c0', 0.5);          // anche spento si intravede
    for (const i of INTERRUTTORI) if (i.circuito === 'giardino') d.macchia(i.x, i.y - 10, 36, '#d8cfff', 0.55);
  }

  // le lampadine si disegnano sopra al buio: davanti a chi passa non devono vedersi
  coperta(q, figure) { return figure.some((f) => q.y < f.y && q.y > f.y - f.alto && Math.abs(q.x - f.x) < f.largo); }

  lampadine(lista, quante, t, p, figure, r) {
    const c = this.d.c;
    lista.forEach((q, i) => {
      if (!this.inVista(q) || this.coperta(q, figure)) return;
      const s = this.spostata(q, p, t), accesa = quante > 0 && i / lista.length <= quante, colore = COLORI[i % 5];
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = accesa ? 1 : 0.4;
      c.fillStyle = accesa ? colore : '#3d3a58';
      c.beginPath(); c.ellipse(s.x, s.y + 5, r * 0.8, r, 0, 0, 6.29); c.fill();
      if (!accesa) return;
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = 0.6 * this.forza(i, t);
      c.drawImage(this.d.tinta(colore), s.x - r * 4, s.y + 5 - r * 4, r * 8, r * 8);
      c.globalAlpha = this.forza(i, t);
      c.fillStyle = '#fff'; c.fillRect(s.x - 0.8, s.y + 3.6, 1.4, 1.4);
    });
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  brilla(p, t) {
    this.ora = t;
    const eli = p.eli.piedi(), gatto = p.gatto.piedi();
    const figure = [{ ...eli, alto: 54, largo: 13 }, { ...gatto, alto: 30, largo: 17 }];
    if (!p.nascondiAle) figure.push({ x: p.ale.x, y: p.ale.y, alto: 54, largo: 13 });
    this.lampadine(FILO, this.accese.giardino, t, p, figure, 2.6);
    this.lampadine(LUCI_ALBERO, this.accese.albero, t, p, figure.filter((f) => f.y > PIEDE_ALBERO.y), 1.9);
    if (this.accese.albero && !this.coperta({ x: PIEDE_ALBERO.x, y: PIEDE_ALBERO.y - 71 }, figure)) {
      const c = this.d.c;
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.7 * this.accese.albero;
      c.drawImage(this.d.tinta('#ffd84f'), PIEDE_ALBERO.x - 20, PIEDE_ALBERO.y - 92, 40, 40);
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
    this.nevica(t);
  }

  nevica(t) {
    const d = this.d, c = d.c, vx = -d.ox / d.k - 10, vy = -d.oy / d.k - 10, w = d.vw + 20, h = d.vh + 20;
    c.fillStyle = '#f4f7ff';
    for (const f of this.fiocchi) {                              // fermi rispetto alla casa, si ripetono dentro l'inquadratura
      const x = vx + ((((f.x + Math.sin(t * 0.7 + f.y) * 9 - vx) % w) + w) % w), y = vy + ((((f.y + t * f.v - vy) % h) + h) % h);
      if (x > CASA.x0 && x < CASA.x1 && y > CASA.y0 && y < CASA.y1) continue;
      c.globalAlpha = 0.75;
      c.fillRect(x, y, f.r, f.r);
    }
    c.globalAlpha = 1;
  }

  colpo(e, t) { this.zampata = { ...e, t, albero: Math.abs(e.x - PIEDE_ALBERO.x) < 50 && Math.abs(e.y - PIEDE_ALBERO.y) < 50 }; }

  gatto(k, natale, x, y) {
    const verso = k.faccia[0];
    zampina(this.d, x + verso * (Math.abs(x - PIEDE_ALBERO.x) < 60 ? -5 : 9), y, verso, natale.zampina());      // vicina al filo, ma non dentro l'albero
  }
}

// Tamiyo in piedi sulle zampe dietro, con una zampina che da' colpetti. su: 0 = zampa bassa, 1 = sopra il muso
export function zampina(d, x, y, verso, su) {
  const c = d.c, [w, h] = dati.personaggi.gatto, img = d.img.gatto, sy = h, x0 = -w / 2, y0 = -dati.personaggi.piede.gatto - 1;
  d.ombra(x - verso * 3, y, 13);
  c.save();
  c.translate(x, y);
  c.scale(-verso, 1);                                          // si disegna sempre rivolta a sinistra
  c.translate(8, 0);                                           // si alza facendo perno sulle zampe dietro
  c.rotate(0.1 + su * 0.12);
  c.translate(-8, 0);
  c.drawImage(img, 0, sy, w, 22, x0, y0, w, 22);
  c.drawImage(img, 18, sy + 22, w - 18, h - 22, x0 + 18, y0 + 22, w - 18, h - 22);
  c.translate(x0 + 12, y0 + 20);
  c.rotate(0.5 + su * 1.35);                                   // da bassa in avanti fino a sopra il muso
  c.fillStyle = '#23232f'; c.fillRect(-3, -2, 6, 15);
  c.fillStyle = '#8b8d9c'; c.fillRect(-2, -2, 4, 11);
  c.fillStyle = '#f1f2f7'; c.fillRect(-2, 9, 4, 3);
  c.restore();
}
