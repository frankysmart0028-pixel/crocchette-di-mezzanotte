// Tra una notte e l'altra: Ale sorvola Firenze in aereo (con capriola) o scappa in Vespa sul Lungarno con Eli dietro.
import dati from './dati_casa.js';

const { aereo, aereo_gatto: aereoGatto, scooter, elisa_corre: corsa } = dati.mezzi;

// profilo di Firenze: [x, larghezza, altezza, tetto]; la cupola, il campanile e Palazzo Vecchio sono disegnati a parte
const CASE = Array.from({ length: 26 }, (_, i) => [i * 62, 64, 46 + ((i * 37) % 44), i % 3]);

export class Viaggio {
  // tipo: 'aereo' | 'aereo_gatto' | 'scooter'
  constructor(disegno, effetti, suono, tipo) {
    Object.assign(this, { d: disegno, effetti, suono, tipo, t: 0, finito: false, risata: 0 });
    this.durata = tipo === 'scooter' ? 7.2 : 6.6;
    const caso = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
    this.stelle = Array.from({ length: 90 }, (_, i) => [caso(i + 1), caso(i + 211) * 0.6, caso(i + 503)]);
    suono.suonaBrano('viaggio');
    suono.motore(tipo === 'scooter' ? 'motore_scooter' : 'motore_aereo');
  }

  chiudi() { if (!this.finito) { this.finito = true; this.suono.motore(null); } }

  aggiorna(dt) {
    this.t += dt;
    this.risata -= dt;
    if (this.tipo !== 'scooter' && this.risata <= 0 && this.t > 0.9 && this.t < 5.6) { this.risata = 1.9; this.suono.suona('risata', { volume: 0.9, varia: 0.4 }); }
    if (this.t > this.durata) this.chiudi();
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
    c.fillStyle = '#fff3cf';
    c.beginPath(); c.arc(w * 0.78, h * 0.17, 34 * u, 0, 6.29); c.fill();
    c.fillStyle = '#efdcae';
    for (const [x, y, r] of [[-10, -8, 6], [9, 6, 8], [-4, 13, 4]]) { c.beginPath(); c.arc(w * 0.78 + x * u, h * 0.17 + y * u, r * u, 0, 6.29); c.fill(); }
    const terra = this.tipo === 'scooter' ? h * 0.74 : h * 0.86;
    this.colline(c, w, terra, u, t);
    this.citta(c, w, terra, u, t);
    if (this.tipo === 'scooter') this.strada(c, w, h, terra, u, t);
    else this.tetti(c, w, h, terra, u, t);
    if (this.tipo === 'scooter') this.vespa(c, w, h, u, t); else this.volo(c, w, h, u, t);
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
    const base = h * 0.56, R = Math.min(108 * u, h * 0.2), inizio = 1.9, giro = 2.1, entra = w * 0.46 + 190 * u;
    if (t < inizio) { const k = t / inizio; return { x: -190 * u + entra * (1 - (1 - k) ** 1.5), y: base + Math.sin(t * 3) * 7 * u, a: Math.sin(t * 2) * 0.04 }; }
    if (t < inizio + giro) {
      const k = (t - inizio) / giro, e = k - Math.sin(k * 6.283) * 0.04, g = e * 6.283;
      return { x: w * 0.46 + Math.sin(g) * R * 0.8, y: base - (1 - Math.cos(g)) * R, a: -g };
    }
    const k = (t - inizio - giro) / 2.2;
    return { x: w * 0.46 + (w * 0.56 + 260 * u) * k ** 1.8, y: base - k * k * 90 * u, a: -k * 0.16 };
  }

  volo(c, w, h, u, t) {
    const p = this.posizione(t, w, h, u), s = 0.54 * u, con = this.tipo === 'aereo_gatto';
    for (let k = 1; k < 13; k++) {                                                        // scia che disegna la "e" della capriola
      const q = this.posizione(Math.max(0, t - k * 0.085), w, h, u);
      c.globalAlpha = 0.5 * (1 - k / 13);
      c.fillStyle = '#f5f0ff';
      c.beginPath(); c.arc(q.x - Math.cos(q.a) * 92 * u, q.y - Math.sin(q.a) * 92 * u + 12 * u, (4 + k * 1.3) * u, 0, 6.29); c.fill();
    }
    c.globalAlpha = 1;
    this.fotogramma(con ? this.d.img.aereo_gatto : this.d.img.aereo, con ? aereoGatto : aereo, 15, p.x, p.y, s, p.a);
    if (this.risata > 0.9 && t < 5.8) this.scritta('AHAHAHA!', p.x - 30 * u, p.y - 175 * u - Math.abs(Math.sin(t * 14)) * 5 * u, 27 * u, '#ffd23f');
  }

  vespa(c, w, h, u, t) {
    const stretto = w < h, k = t / this.durata, s = (stretto ? 0.43 : 0.5) * u, y = h * 0.74 + 34 * u;
    const x = -230 * u + (w * (stretto ? 0.69 : 0.56) + 230 * u) * Math.min(1, t / 1.5) ** 0.7 + Math.max(0, (t - 5) / 2.2) ** 2 * (w * 0.6 + 260 * u);
    const xe = x - (stretto ? 196 : 290) * u - Math.sin(t * 2.2) * (stretto ? 9 : 16) * u - Math.max(0, t - 5) * 70 * u;
    c.fillStyle = 'rgba(10,4,26,.4)';
    for (const [X, r] of [[x, 108], [xe, 42]]) { c.beginPath(); c.ellipse(X, y + 84 * u, r * u, 9 * u, 0, 0, 6.29); c.fill(); }
    this.fumo(x - 120 * u, y + 60 * u, u);
    this.fotogramma(this.d.img.elisa_corre, corsa, 13, xe, y - 24 * u - Math.abs(Math.sin(t * 11)) * 5 * u, (stretto ? 0.42 : 0.46) * u);
    this.fotogramma(this.d.img.scooter, scooter, 11, x, y - 54 * u - Math.abs(Math.sin(t * 13)) * 2.4 * u, s, Math.sin(t * 6) * 0.012 - k * 0.02);
    if (t > 0.8 && t < 5.6) {
      this.scritta('BORN TO BE WILD!', x + 10 * u, y - (stretto ? 206 : 226) * u - Math.abs(Math.sin(t * 7)) * 5 * u, 23 * u, '#ffd23f');
      if (t % 2.2 > 0.8) this.scritta('ALEEE!', xe + 34 * u, y - 166 * u, 19 * u, '#ff7ab4');
    }
  }
}
