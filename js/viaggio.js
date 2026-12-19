// Tra una notte e l'altra: Ale sorvola Firenze in aereo (con capriola) o scappa in Vespa sul Lungarno con Eli dietro.
import dati from './dati_casa.js';
import { SCARPA, corpo, mani, posa, scarpa } from './appesa.js';

const { aereo, aereo_gatto: aereoGatto, scooter, elisa_corre: corsa } = dati.mezzi;

// profilo di Firenze: [x, larghezza, altezza, tetto]; la cupola, il campanile e Palazzo Vecchio sono disegnati a parte
const CASE = Array.from({ length: 26 }, (_, i) => [i * 62, 64, 46 + ((i * 37) % 44), i % 3]);

// la risata e' una registrazione vera: gli istanti dei suoi "ha" (li stampa strumenti/crea_suoni_faccende.py) muovono i fumetti
const HA = [0.12, 0.25, 0.44, 0.59, 0.72, 0.84, 0.95, 1.07, 1.34, 1.6, 1.87, 2.17, 2.48];
const RISATE = [0.75, 3.75];                                                  // quando parte, in secondi di viaggio
const DURA_RISATA = 2.6, VITA_HA = 0.75;
const GIRO = { inizio: 1.9, dura: 2.1 };                                      // la capriola
const SIPARIO = 0.55;                                                         // il cerchio che si apre e si chiude
// rumori del viaggio: [secondi, suono, opzioni]; il resto lo fa il motore
const SCALETTA = {
  aereo: [[0.05, 'passaggio', { volume: 0.7, tono: -4 }], [GIRO.inizio - 0.05, 'capriola', { volume: 0.85 }], [4.6, 'folata', { volume: 0.5, tono: 3 }], [5.75, 'passaggio', { volume: 0.8 }]],
  scooter: [[0.05, 'passaggio', { volume: 0.5, tono: -3 }], [1.15, 'gomme', { volume: 0.5 }], [1.75, 'clacson', { volume: 0.7 }], [3.9, 'clacson', { volume: 0.6, tono: 1 }], [5.0, 'gomme', { volume: 0.6, tono: 2 }], [5.7, 'passaggio', { volume: 0.8 }]],
};
const MARCE = [0, 0.75, 1.6, 2.7, 5];                                         // la Vespa cambia marcia: il motore cala e risale
const morbida = (k) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };

export class Viaggio {
  // tipo: 'aereo' | 'aereo_gatto' | 'scooter'
  constructor(disegno, effetti, suono, tipo) {
    Object.assign(this, { d: disegno, effetti, suono, tipo, t: 0, finito: false });
    this.calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.coda = [...SCALETTA[tipo === 'scooter' ? 'scooter' : 'aereo']];
    this.ridi = tipo === 'scooter' ? [] : [...RISATE];
    this.durata = tipo === 'scooter' ? 7.2 : 6.6;
    const caso = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    this.stelle = Array.from({ length: 90 }, (_, i) => [caso(i + 1), caso(i + 211) * 0.6, caso(i + 503)]);
    suono.suonaBrano('viaggio');
    suono.motore(tipo === 'scooter' ? 'motore_scooter' : 'motore_aereo');
  }

  chiudi() { if (!this.finito) { this.finito = true; this.suono.motore(null); } }

  aggiorna(dt) {
    this.t += dt;
    while (this.coda.length && this.t >= this.coda[0][0]) { const [, nome, come] = this.coda.shift(); this.suono.suona(nome, come); }
    if (this.ridi.length && this.t >= this.ridi[0]) {                            // la musica si fa da parte: si deve sentire lui
      this.ridi.shift();
      this.suono.suona('risata', { volume: 1, tono: this.ridi.length ? 0 : 0.7 });
      this.suono.faiSpazio(DURA_RISATA - 0.3, 0.45);
    }
    this.regolaMotore();
    if (this.t > this.durata) this.chiudi();
  }

  // in salita fatica, in picchiata urla, e si sente da che parte passa
  regolaMotore() {
    const { w, h } = this.d, t = this.t, u = Math.min(w, h * 0.75) / 390;
    if (this.tipo === 'scooter') {
      const marcia = MARCE.filter((q) => q <= t), da = t - marcia[marcia.length - 1], via = t > 5 ? (t - 5) * 0.35 : 0;
      this.suono.regolaMotore(0.82 + marcia.length * 0.07 + Math.min(0.5, da * 0.42) + via, 0.34 + 0.1 * Math.min(1, t) - Math.max(0, t - 6) * 0.3, t < 1.5 ? -0.6 + t * 0.5 : Math.max(0.1, (t - 5) * 0.4));
      return;
    }
    const p = this.posizione(t, w, h, u), salita = Math.sin(-p.a);
    this.suono.regolaMotore(1 - salita * 0.2 + Math.max(0, t - 4) * 0.07, 0.36 * Math.min(1, t * 1.6) * (t > 5.6 ? Math.max(0, 1 - (t - 5.6)) : 1), (p.x / w - 0.5) * 1.5);
  }

  disegna() {
    const { c, w, h } = this.d, t = this.t;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = true;
    const cielo = c.createLinearGradient(0, 0, 0, h);
    for (const [p, k] of [[0, '#150d38'], [0.45, '#3a2a78'], [0.72, '#a85a94'], [0.86, '#ffab7a']]) cielo.addColorStop(p, k);
    c.fillStyle = cielo;
    c.fillRect(0, 0, w, h);
    const u = Math.min(w, h * 0.75) / 390;                       // unita': un telefono e' largo 390
    c.fillStyle = '#fff6dc';
    for (const [x, y, f] of this.stelle) { c.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 1.6 + f * 12)); c.fillRect(x * w, y * h, 2 * u, 2 * u); }
    c.globalAlpha = 1;
    this.alone(c, w * 0.78, h * 0.17, 120 * u, '#ffe9b0', 0.5);
    c.fillStyle = '#fff3cf';
    c.beginPath(); c.arc(w * 0.78, h * 0.17, 34 * u, 0, 6.29); c.fill();
    c.fillStyle = '#efdcae';
    for (const [x, y, r] of [[-10, -8, 6], [9, 6, 8], [-4, 13, 4]]) { c.beginPath(); c.arc(w * 0.78 + x * u, h * 0.17 + y * u, r * u, 0, 6.29); c.fill(); }
    const terra = this.tipo === 'scooter' ? h * 0.74 : h * 0.86;
    this.cadente(c, w, h, u, t);
    this.nuvole(c, w, h, u, t, 0);
    this.colline(c, w, terra, u, t);
    this.citta(c, w, terra, u, t);
    if (this.tipo === 'scooter') this.strada(c, w, h, terra, u, t);
    else this.tetti(c, w, h, terra, u, t);
    const fuoco = this.tipo === 'scooter' ? this.vespa(c, w, h, u, t) : this.volo(c, w, h, u, t);
    this.nuvole(c, w, h, u, t, 1);
    this.sipario(c, w, h, fuoco);
  }

  alone(c, x, y, r, colore, forza) {
    c.save();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = forza;
    c.drawImage(this.d.tinta(colore), x - r, y - r, r * 2, r * 2);
    c.restore();
  }

  // una stella cadente sola, quando la scena si calma
  cadente(c, w, h, u, t) {
    const k = (t - 4.3) / 0.8;
    if (k <= 0 || k >= 1) return;
    const x = w * (0.62 - k * 0.42), y = h * (0.08 + k * 0.16), l = 70 * u * Math.sin(k * 3.14);
    const g = c.createLinearGradient(x, y, x + l, y - l * 0.38);
    g.addColorStop(0, '#fffbe6'); g.addColorStop(1, 'rgba(255,251,230,0)');
    c.strokeStyle = g; c.lineWidth = 2.6 * u; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * 0.38); c.stroke();
    c.lineCap = 'butt';
  }

  // due strati: quelle lontane lente dietro a tutto, quelle vicine veloci che passano davanti
  nuvole(c, w, h, u, t, davanti) {
    if (davanti && this.tipo === 'scooter') return;
    const velo = davanti ? 330 : 26, giro = w + 520 * u;
    c.fillStyle = davanti ? '#fff0fa' : '#8a5aa8';
    c.globalAlpha = davanti ? 0.2 : 0.4;
    for (let i = 0; i < (davanti ? 2 : 4); i++) {
      const x = w + 260 * u - ((((t + 1) * velo * u + i * giro * (davanti ? 0.5 : 0.27)) % giro)), y = h * (davanti ? 0.3 + i * 0.4 : 0.12 + ((i * 37) % 40) / 100), s = (davanti ? 1.9 : 0.8 + (i % 3) * 0.25) * u;
      c.beginPath();
      for (const [dx, dy, r] of [[-62, 6, 22], [-28, -8, 32], [14, -14, 38], [52, 2, 26]]) { c.moveTo(x + (dx + r) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 6.29); }
      c.fill();
    }
    c.globalAlpha = 1;
  }

  // si apre da un cerchio attorno al mezzo e si richiude su di lui, come nei cartoni
  sipario(c, w, h, { x, y }) {
    if (this.calma) return;
    const k = Math.min(morbida(this.t / SIPARIO), morbida((this.durata - this.t) / SIPARIO));
    if (k >= 1) return;
    const X = Math.max(w * 0.12, Math.min(w * 0.88, x)), Y = Math.max(h * 0.15, Math.min(h * 0.85, y));
    const raggio = Math.hypot(w, h) * k;
    c.fillStyle = '#140d2b';
    c.beginPath(); c.rect(0, 0, w, h); c.moveTo(X + raggio, Y); c.arc(X, Y, raggio, 0, Math.PI * 2, true); c.closePath(); c.fill();
  }

  // linee di vento: di traverso quando si va dritti
  vento(c, w, h, u, t, forza) {
    c.strokeStyle = '#fff6ff'; c.lineWidth = 2 * u; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const k = (t * (0.9 + (i % 3) * 0.25) + i * 0.37) % 1, y = h * (0.2 + ((i * 53) % 60) / 100), x = w * (1.2 - k * 1.5), l = (50 + (i % 4) * 26) * u;
      c.globalAlpha = 0.34 * forza * Math.sin(k * 3.14);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y); c.stroke();
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  }

  // un "HA!" per ogni colpo vero della risata: esce dalla testa di Ale e resta indietro
  risate(c, w, h, u, t) {
    for (const parte of RISATE) HA.forEach((q, i) => {
      const k = (t - parte - q) / VITA_HA;
      if (k <= 0 || k >= 1) return;
      const p = this.posizione(parte + q, w, h, u), s = k < 0.18 ? k / 0.18 * 1.15 : 1.15 - Math.min(0.15, k - 0.18);
      const via = (118 + k * 78 + (i % 3) * 12) * u, sparso = (((i * 47) % 90) - 45 - k * 40) * u;      // sempre dalla parte della testa, anche a testa in giu'
      const x = p.x + Math.sin(p.a) * via + Math.cos(p.a) * sparso, y = p.y - Math.cos(p.a) * via + Math.sin(p.a) * sparso;
      c.save();
      c.translate(Math.max(34 * u, Math.min(w - 34 * u, x)), y);
      c.rotate((((i * 31) % 10) - 5) * 0.05);
      c.scale(s, s);
      c.globalAlpha = Math.min(1, (1 - k) * 2.6);
      c.font = `700 ${(23 + (i % 3) * 6) * u}px Fredoka, sans-serif`;
      c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 8 * u; c.strokeStyle = '#1a0f30';
      c.strokeText('HA!', 0, 0);
      c.fillStyle = ['#ffd23f', '#fffaf0', '#ff9ac6'][i % 3]; c.fillText('HA!', 0, 0);
      c.restore();
    });
  }

  // Ale sobbalza a ogni "ha"
  sobbalzo(t) {
    let forte = 0;
    for (const parte of RISATE) for (const q of HA) { const d = t - parte - q; if (d > 0 && d < 0.2) forte = Math.max(forte, 1 - d / 0.2); }
    return forte;
  }

  colline(c, w, y, u, t) {
    c.fillStyle = '#5a3a7c';
    c.beginPath();
    c.moveTo(0, y);
    for (let x = 0; x <= w; x += 12 * u) c.lineTo(x, y - (92 + 26 * Math.sin((x / u + t * 12) * 0.011) + 13 * Math.sin((x / u + t * 12) * 0.027)) * u);
    c.lineTo(w, y);
    c.fill();
  }

  citta(c, w, y, u, t) {
    const giro = 26 * 62, scorre = (t * 46) % giro;
    for (let g = -1; g < Math.ceil(w / (giro * u)) + 1; g++) {
      const x0 = (g * giro - scorre) * u;
      c.fillStyle = '#3b2560';
      for (const [x, l, a, tetto] of CASE) {
        const X = x0 + x * u;
        c.fillRect(X, y - a * u, l * u, a * u);
        if (tetto) { c.beginPath(); c.moveTo(X - 3 * u, y - a * u); c.lineTo(X + (l / 2) * u, y - (a + 15) * u); c.lineTo(X + (l + 3) * u, y - a * u); c.fill(); }
      }
      this.duomo(c, x0 + 420 * u, y, u);
      this.palazzoVecchio(c, x0 + 1010 * u, y, u);
      c.fillStyle = '#ffcf7a';
      for (const [x, , a, tetto] of CASE) for (let k = 0; k < 3; k++) if ((x + k * 31) % 4 < 2) c.fillRect(x0 + (x + 10 + k * 17) * u, y - (a - 14 - tetto * 4) * u, 5 * u, 8 * u);
    }
  }

  duomo(c, x, y, u) {
    c.fillStyle = '#4a2c6c';
    c.fillRect(x - 78 * u, y - 96 * u, 190 * u, 96 * u);
    c.fillRect(x + 92 * u, y - 206 * u, 30 * u, 206 * u);                              // campanile di Giotto
    c.fillRect(x + 88 * u, y - 210 * u, 38 * u, 7 * u);
    c.fillStyle = '#b4506a';
    c.beginPath(); c.moveTo(x - 62 * u, y - 100 * u);
    c.bezierCurveTo(x - 62 * u, y - 168 * u, x - 22 * u, y - 198 * u, x, y - 202 * u);
    c.bezierCurveTo(x + 22 * u, y - 198 * u, x + 62 * u, y - 168 * u, x + 62 * u, y - 100 * u); c.fill();
    c.strokeStyle = '#ffd9c0'; c.lineWidth = 2.4 * u;
    for (const k of [-0.62, -0.24, 0.24, 0.62]) { c.beginPath(); c.moveTo(x + k * 100 * u, y - 100 * u); c.quadraticCurveTo(x + k * 84 * u, y - 170 * u, x, y - 202 * u); c.stroke(); }
    c.fillStyle = '#ffe9d2';
    c.fillRect(x - 7 * u, y - 224 * u, 14 * u, 24 * u);
    c.beginPath(); c.moveTo(x - 9 * u, y - 223 * u); c.lineTo(x, y - 240 * u); c.lineTo(x + 9 * u, y - 223 * u); c.fill();
    c.beginPath(); c.arc(x, y - 243 * u, 4 * u, 0, 6.29); c.fill();
  }

  palazzoVecchio(c, x, y, u) {
    c.fillStyle = '#4a2c6c';
    c.fillRect(x - 60 * u, y - 112 * u, 120 * u, 112 * u);
    c.fillRect(x - 66 * u, y - 124 * u, 132 * u, 15 * u);
    for (let k = -4; k <= 4; k++) c.fillRect(x + (k * 15 - 4) * u, y - 133 * u, 8 * u, 10 * u);
    c.fillRect(x - 12 * u, y - 204 * u, 25 * u, 82 * u);
    c.fillRect(x - 18 * u, y - 222 * u, 37 * u, 20 * u);
    c.beginPath(); c.moveTo(x - 12 * u, y - 222 * u); c.lineTo(x, y - 250 * u); c.lineTo(x + 13 * u, y - 222 * u); c.fill();
  }

  tetti(c, w, h, y, u, t) {
    c.fillStyle = '#23143f';
    c.fillRect(0, y, w, h - y);
    c.fillStyle = '#34205a';
    const passo = 150 * u, s = (t * 150 * u) % passo;
    for (let x = -passo - s; x < w + passo; x += passo) { c.beginPath(); c.moveTo(x, y + 44 * u); c.lineTo(x + 75 * u, y + 6 * u); c.lineTo(x + 150 * u, y + 44 * u); c.fill(); c.fillRect(x + 104 * u, y + 4 * u, 13 * u, 34 * u); }
  }

  strada(c, w, h, y, u, t) {
    c.fillStyle = '#6a4a8a';                                                             // parapetto e Arno
    c.fillRect(0, y, w, 20 * u);
    c.fillStyle = '#8a66aa';
    c.fillRect(0, y - 4 * u, w, 6 * u);
    c.fillStyle = '#2a2048';
    c.fillRect(0, y + 20 * u, w, h);
    c.fillStyle = '#ffcf8a';                                                             // luci riflesse che ondeggiano sul parapetto bagnato
    for (let i = 0; i < 9; i++) { const X = w - ((t * 120 * u + i * 61 * u) % (w + 60 * u)); c.globalAlpha = 0.16 + 0.1 * Math.sin(t * 3 + i); c.fillRect(X, y + (5 + (i % 3) * 4) * u, (18 + (i % 4) * 6) * u, 2.4 * u); }
    c.globalAlpha = 1;
    const passo = 120 * u, s = (t * 420 * u) % passo;
    c.fillStyle = '#e9dcff';
    for (let x = -passo - s; x < w + passo; x += passo) c.fillRect(x, y + 94 * u, 58 * u, 6 * u);
    const lampioni = 310 * u, sl = (t * 420 * u) % lampioni;
    for (let x = -lampioni - sl; x < w + lampioni; x += lampioni) {
      c.fillStyle = '#1a1030';
      c.fillRect(x, y - 122 * u, 6 * u, 126 * u);
      c.drawImage(this.d.tinta('#ffd48a'), x - 47 * u, y - 176 * u, 100 * u, 100 * u);
      c.fillStyle = '#fff0c4';
      c.beginPath(); c.arc(x + 3 * u, y - 126 * u, 9 * u, 0, 6.29); c.fill();
    }
  }

  fotogramma(img, [w, h, n], velocita, x, y, scala, angolo = 0) {
    const c = this.d.c, f = Math.floor(this.t * velocita) % n;
    c.save();
    c.translate(x, y);
    c.rotate(angolo);
    c.drawImage(img, f * w, 0, w, h, (-w / 2) * scala, (-h / 2) * scala, w * scala, h * scala);
    c.restore();
  }

  fumo(x, y, u) {
    const c = this.d.c;
    c.fillStyle = '#f2ecff';
    for (let k = 0; k < 8; k++) { const e = k / 8 + ((this.t * 5) % 1) / 8; c.globalAlpha = 0.5 * (1 - e); c.beginPath(); c.arc(x - e * 170 * u, y + e * 16 * u, (5 + e * 18) * u, 0, 6.29); c.fill(); }
    c.globalAlpha = 1;
  }

  scritta(testo, x, y, grande, colore) {
    const c = this.d.c;
    c.font = `700 ${grande}px Fredoka, sans-serif`;
    const larga = c.measureText(testo).width / 2 + grande * 0.5;
    const bordo = larga + grande * 0.45, X = Math.max(bordo, Math.min(this.d.w - bordo, x));
    c.beginPath(); c.roundRect(X - larga, y - grande * 0.95, larga * 2, grande * 1.6, grande * 0.6);
    c.lineWidth = grande * 0.32; c.strokeStyle = '#1a0f30'; c.stroke();
    c.lineWidth = grande * 0.13; c.strokeStyle = colore; c.stroke();
    c.fillStyle = '#fffaf0'; c.fill();
    c.fillStyle = '#2a1a44'; c.textAlign = 'center'; c.fillText(testo, X, y + grande * 0.22);
  }

  // entra da sinistra, capriola all'indietro, ed esce: il muso segue sempre la traiettoria
  posizione(t, w, h, u) {
    const appesa = this.tipo === 'aereo_gatto';                                           // con Eli sotto ci vuole piu' spazio
    const base = h * (appesa ? 0.5 : 0.56), R = Math.min((appesa ? 78 : 108) * u, h * (appesa ? 0.1 : 0.17)), inizio = GIRO.inizio, giro = GIRO.dura, entra = w * 0.46 + 190 * u;
    if (t < inizio) { const k = t / inizio; return { x: -190 * u + entra * (1 - (1 - k) ** 1.5), y: base + Math.sin(t * 3) * 7 * u, a: Math.sin(t * 2) * 0.04 }; }
    if (t < inizio + giro) {
      const k = (t - inizio) / giro, e = k - Math.sin(k * 6.283) * 0.04, g = e * 6.283;
      return { x: w * 0.46 + Math.sin(g) * R * (appesa ? 0.1 : 0.8), y: base - (1 - Math.cos(g)) * R, a: -g };
    }
    const k = (t - inizio - giro) / 2.2;
    return { x: w * 0.46 + (w * 0.56 + 260 * u) * k ** 1.8, y: base - k * k * 90 * u, a: -k * 0.16 };
  }

  volo(c, w, h, u, t) {
    const p = this.posizione(t, w, h, u), con = this.tipo === 'aereo_gatto', s = (con ? 0.44 : 0.54) * u;
    for (let k = 1; k < 13; k++) {                                                        // scia che disegna la "e" della capriola
      const q = this.posizione(Math.max(0, t - k * 0.085), w, h, u);
      c.globalAlpha = 0.5 * (1 - k / 13);
      c.fillStyle = '#f5f0ff';
      c.beginPath(); c.arc(q.x - Math.cos(q.a) * 92 * u, q.y - Math.sin(q.a) * 92 * u + 12 * u, (4 + k * 1.3) * u, 0, 6.29); c.fill();
    }
    c.globalAlpha = 1;
    const g = (t - GIRO.inizio) / GIRO.dura;
    this.vento(c, w, h, u, t, g > 0 && g < 1 ? 0.5 : 1);
    if (g > 0 && g < 1.35) {                                                              // polvere di stelle lungo l'anello
      c.fillStyle = '#ffe9a8';
      for (let k = 0; k < 22; k++) {
        const nata = GIRO.inizio + (k / 22) * GIRO.dura, eta = t - nata;
        if (eta < 0 || eta > 1) continue;
        const q = this.posizione(nata, w, h, u), r = (3.4 + (k % 3) * 1.6) * u * (1 - eta);
        const x = q.x + Math.sin(k * 5.1) * 26 * u, y = q.y + (Math.cos(k * 3.7) * 22 + eta * 46) * u;
        c.globalAlpha = 1 - eta;
        c.beginPath(); c.moveTo(x, y - r * 2); c.quadraticCurveTo(x, y, x + r * 2, y); c.quadraticCurveTo(x, y, x, y + r * 2); c.quadraticCurveTo(x, y, x - r * 2, y); c.quadraticCurveTo(x, y, x, y - r * 2); c.fill();
      }
      c.globalAlpha = 1;
    }
    this.alone(c, p.x, p.y, 130 * u, '#ffd9a0', 0.28);
    const ride = this.calma ? 0 : this.sobbalzo(t);
    p.y -= ride * 5 * u;
    const eli = con ? posa(t, GIRO.inizio + GIRO.dura, this.calma) : null;
    const sullAereo = (disegna) => { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(s, s); disegna(); c.restore(); };
    if (eli) sullAereo(() => corpo(c, this.d.img.faccia_eli, eli, t));
    this.fotogramma(con ? this.d.img.aereo_gatto : this.d.img.aereo, con ? aereoGatto : aereo, 15, p.x, p.y, s, p.a);
    if (eli) { sullAereo(() => mani(c)); this.scarpaPersa(c, w, h, u, t, s); }
    this.risate(c, w, h, u, t);
    if (eli) this.gridaEli(p, eli, s, u, t);
    return p;
  }

  // dal sistema dell'aereo allo schermo
  fuori(p, [x, y], s) {
    return [p.x + (x * Math.cos(p.a) - y * Math.sin(p.a)) * s, p.y + (x * Math.sin(p.a) + y * Math.cos(p.a)) * s];
  }

  // una scarpa vola via nella capriola e cade su Firenze
  scarpaPersa(c, w, h, u, t, s) {
    const k = t - SCARPA.parte;
    if (k < 0 || k > SCARPA.dura) return;
    const [x, y] = this.fuori(this.posizione(SCARPA.parte, w, h, u), posa(SCARPA.parte, GIRO.inizio + GIRO.dura, this.calma).gambe[0].piede, s);
    c.save();
    c.translate(x - k * 70 * u, y + (-150 * k + 330 * k * k) * u); c.scale(s, s);
    scarpa(c, 0, 0, k * 7);
    c.restore();
  }

  gridaEli(p, eli, s, u, t) {
    const testo = t > 0.9 && t < GIRO.inizio ? 'ALEEE!' : t > 4.1 && t < 5.9 ? 'NON ERO CALCOLATA!' : null;
    if (!testo) return;
    const [x, y] = this.fuori(p, eli.fianchi, s);
    this.scritta(testo, x, Math.min(this.d.h - 24 * u, y + 78 * u + Math.abs(Math.sin(t * 7)) * 4 * u), 20 * u, '#ff7ab4');
  }

  vespa(c, w, h, u, t) {
    const stretto = w < h, k = t / this.durata, s = (stretto ? 0.43 : 0.5) * u, y = h * 0.74 + 34 * u;
    const x = -230 * u + (w * (stretto ? 0.69 : 0.56) + 230 * u) * Math.min(1, t / 1.5) ** 0.7 + Math.max(0, (t - 5) / 2.2) ** 2 * (w * 0.6 + 260 * u);
    const xe = x - (stretto ? 196 : 290) * u - Math.sin(t * 2.2) * (stretto ? 9 : 16) * u - Math.max(0, t - 5) * 70 * u;
    c.fillStyle = 'rgba(10,4,26,.4)';
    for (const [X, r] of [[x, 108], [xe, 42]]) { c.beginPath(); c.ellipse(X, y + 84 * u, r * u, 9 * u, 0, 0, 6.29); c.fill(); }
    this.vento(c, w, h, u, t, Math.min(1, t / 1.5));
    const fanale = { x: x + s * 174, y: y - 54 * u + s * 65 };
    this.faro(c, fanale.x, fanale.y, u, t);
    this.fumo(x - 120 * u, y + 60 * u, u);
    this.fotogramma(this.d.img.elisa_corre, corsa, 13, xe, y - 24 * u - Math.abs(Math.sin(t * 11)) * 5 * u, (stretto ? 0.42 : 0.46) * u);
    this.fotogramma(this.d.img.scooter, scooter, 11, x, y - 54 * u - Math.abs(Math.sin(t * 13)) * 2.4 * u, s, Math.sin(t * 6) * 0.012 - k * 0.02);
    if (t > 0.8 && t < 5.6) {
      this.scritta('BORN TO BE WILD!', x + 10 * u, y - (stretto ? 206 : 226) * u - Math.abs(Math.sin(t * 7)) * 5 * u, 23 * u, '#ffd23f');
      if (t % 2.2 > 0.8) this.scritta('ALEEE!', xe + 34 * u, y - 166 * u, 19 * u, '#ff7ab4');
    }
    for (const [da, s] of [[1.75, 1], [3.9, 1]]) {                                        // pe-pe! due ondine dal manubrio
      const k = (t - da) / 0.5;
      if (k <= 0 || k >= 1) continue;
      c.strokeStyle = '#ffd23f'; c.lineWidth = 4 * u * s; c.lineCap = 'round'; c.globalAlpha = 1 - k;
      for (const r of [16, 30]) { c.beginPath(); c.arc(fanale.x, fanale.y - 12 * u, (r + k * 26) * u, -0.7, 0.7); c.stroke(); }
      c.globalAlpha = 1; c.lineCap = 'butt';
    }
    return { x, y };
  }

  // il fascio del faro sulla strada
  faro(c, x, y, u, t) {
    const l = 300 * u, trema = 1 + Math.sin(t * 31) * 0.03, g = c.createLinearGradient(x, y, x + l, y);
    g.addColorStop(0, 'rgba(255,236,170,.6)'); g.addColorStop(1, 'rgba(255,236,170,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x, y - 5 * u); c.lineTo(x + l, y - 26 * u * trema); c.lineTo(x + l, y + 92 * u * trema); c.lineTo(x, y + 7 * u); c.fill();
  }
}
