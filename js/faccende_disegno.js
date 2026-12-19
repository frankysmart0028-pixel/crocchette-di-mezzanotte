// Tutto cio' che si vede delle faccende: vasi, cocci, telefono, palla di pelo, temporale, lavatrice, panni, divano, caffe' e pantofole.
import dati from './dati_casa.js';
import { T, centro } from './mappa.js';
import { CONTATORE, DIVANO, LAVATRICE, STENDINO } from './faccende.js';
import { zampina } from './luminarie.js';

const SCURO = '#1a0f1e';
const CASA = { x0: 92, y0: 60, x1: 676, y1: 482 };                   // qui dentro non piove
const GOCCE = 110, PIEDE_TAVOLO = 12;
const COLORI = { caffe: '#ffb45e', pantofole: '#8fdcff' };
const PANNI = ['#ff8ac0', '#8fdcff', '#ffd45e'];

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const punto = (c, x, y, w, h, colore) => { c.fillStyle = colore; c.fillRect(x, y, w, h); };
// rettangolo con il contorno scuro, come tutta la pixel art del gioco
const pezzo = (c, x, y, w, h, colore) => { punto(c, x - 1, y - 1, w + 2, h + 2, SCURO); punto(c, x, y, w, h, colore); };
const ellisse = (c, x, y, a, b, colore) => { c.fillStyle = colore; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 6.29); c.fill(); };

// ------------------------------------------------------------------ oggetti piccoli, centrati sullo zero
function vaso(c) {
  for (const [x, y] of [[-5, -14], [0, -17], [5, -13]]) { punto(c, x / 2 - 1, y, 2, 9, SCURO); punto(c, x / 2 - 0.5, y, 1, 9, '#4fa052'); }
  for (const [x, y, colore] of [[-5, -14, '#ff8ac0'], [1, -18, '#ffd45e'], [6, -13, '#ff8ac0']]) { ellisse(c, x, y, 4.2, 4.2, SCURO); ellisse(c, x, y, 3.2, 3.2, colore); ellisse(c, x, y, 1.1, 1.1, '#fff6dc'); }
  ellisse(c, 0, 2, 7.5, 7.5, SCURO);
  pezzo(c, -4, -8, 8, 5, '#3f86c9');
  ellisse(c, 0, 2, 6.4, 6.4, '#3f86c9');
  ellisse(c, -2.4, 0, 1.8, 3, '#8cc4f0');
  punto(c, -6, 2, 12, 2, '#fff6ea');
}

function cocci(c) {
  for (const [x, y, w, h, colore] of [[-11, -2, 7, 5, '#3f86c9'], [-2, -5, 6, 6, '#8cc4f0'], [6, -1, 6, 5, '#3f86c9'], [-5, 3, 5, 4, '#fff6ea'], [3, 4, 7, 4, '#2f6ba6']]) {
    c.fillStyle = SCURO; c.beginPath(); c.moveTo(x - 1.5, y + h + 1); c.lineTo(x + w * 0.6, y - 2); c.lineTo(x + w + 1.5, y + h + 1); c.fill();
    c.fillStyle = colore; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * 0.6, y); c.lineTo(x + w, y + h); c.fill();
  }
  ellisse(c, -8, -5, 3, 3, '#ff8ac0'); ellisse(c, 9, -5, 2.8, 2.8, '#ffd45e');
}

function pelo(c) {
  for (let i = 0; i < 14; i++) { const a = i * 0.449, r = 8.5 + (i % 3) * 1.4; c.strokeStyle = i % 2 ? '#c9c4d6' : '#8b8899'; c.lineWidth = 2; c.beginPath(); c.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); c.quadraticCurveTo(Math.cos(a) * r, Math.sin(a) * r, Math.cos(a + 0.5) * r, Math.sin(a + 0.5) * r); c.stroke(); }
  ellisse(c, 0, 0, 7, 6.6, '#a8a4b6');
  ellisse(c, -2, -2, 3.4, 2.8, '#d9d5e4');
  c.strokeStyle = '#6d6a7c'; c.lineWidth = 1.2; c.beginPath(); c.arc(1, 1, 3.6, 0.4, 3.6); c.stroke();
}

function telefono(c, acceso = true) {
  pezzo(c, -5, -9, 10, 18, '#2c2a3c');
  punto(c, -4, -7, 8, 13, acceso ? '#7dffb0' : '#4a4660');
  punto(c, -2, -4, 4, 2, '#1f6b46'); punto(c, -2, 1, 4, 2, '#1f6b46');
}

function fulmine(c) {
  for (const [colore, s] of [[SCURO, 1.25], ['#ffe066', 1]]) { c.fillStyle = colore; c.beginPath(); [[2, -9], [-6, 1], [-1, 1], [-3, 9], [6, -2], [1, -2]].forEach(([x, y]) => c.lineTo(x * s, y * s)); c.fill(); }
}

function lavatrice(c, t, piena, balla) {
  pezzo(c, -13, -30, 26, 31, '#eeeaf6');
  punto(c, -13, -30, 26, 7, '#cfc8e2'); punto(c, -10, -28, 6, 3, '#8f86c0'); punto(c, 7, -28, 3, 3, balla ? '#7dffb0' : '#8a3a4a');
  ellisse(c, 0, -11, 9.5, 9.5, '#8f86a8'); ellisse(c, 0, -11, 7.5, 7.5, '#27406a');
  if (!piena) { ellisse(c, 0, -11, 5, 5, '#16233c'); return; }
  c.save(); c.translate(0, -11); c.rotate(t * 9);
  PANNI.forEach((colore, i) => { c.rotate(2.09); ellisse(c, 3.4, 0, 3, 2.3, colore); });
  c.restore();
  ellisse(c, -3, -14, 2, 1.4, 'rgba(255,255,255,.6)');
}

function panno(c, x, y, colore, storto, maglia) {
  c.save(); c.translate(x, y); c.transform(1, 0, storto, 1, 0, 0);
  if (maglia) { punto(c, -6, -1, 12, 6, SCURO); punto(c, -4, -1, 8, 13, SCURO); punto(c, -5, 0, 10, 4, colore); punto(c, -3, 0, 6, 11, colore); punto(c, -1, 0, 2, 1, SCURO); } else { punto(c, -4, -1, 8, 12, SCURO); punto(c, -3, 0, 6, 10, colore); punto(c, -3, 7, 6, 1, '#fffaf0'); }
  c.restore();
}

function plaid(c, w, h) {
  pezzo(c, 0, 0, w, h, '#b3343f');
  for (let x = 5; x < w - 2; x += 10) punto(c, x, 0, 3, h, '#e8b23c');
  for (let y = 4; y < h - 1; y += 9) punto(c, 0, y, w, 2, '#7a2030');
}

function tazza(c, t) {
  pezzo(c, -6, -4, 10, 10, '#fffaf0'); punto(c, 4, -2, 4, 6, SCURO); punto(c, 4, -1, 2, 4, '#fffaf0'); punto(c, -5, -4, 8, 3, '#6b3d1c'); punto(c, -4, 2, 6, 2, '#ff7ab4');
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.3;
  for (const dx of [-3, 1]) { c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(dx + Math.sin(t * 4 + k * 0.9 + dx) * 1.3, -6 - k * 1.6); c.stroke(); }
}

function pantofole(c) {
  for (const dx of [-5, 5]) { ellisse(c, dx, 1, 5, 7.5, SCURO); ellisse(c, dx, 1, 4, 6.4, '#62bdff'); ellisse(c, dx, 4, 2.8, 3, '#2a5f94'); ellisse(c, dx, -3.4, 2, 1.8, '#fffaf0'); }
}

// le figurine per schede e frecce: stesse forme del gioco, cosi' si riconoscono
export function creaIcone(oggetti) {
  const fai = (disegna, scala = 1, y = 12) => { const a = tela(48, 48), c = a.getContext('2d'); c.scale(2, 2); c.translate(12, y); c.scale(scala, scala); disegna(c); return a; };
  return {
    vaso: fai(vaso, 0.78, 16), cocci: fai(cocci, 0.85), palla: fai(pelo, 1.05), buio: fai(fulmine), telefono: fai((c) => telefono(c), 1),
    lavatrice: fai((c) => lavatrice(c, 0, true, true), 0.68, 22), panni: fai((c) => { punto(c, -12, -8, 24, 1.5, SCURO); panno(c, -5, -7, PANNI[0], 0, true); panno(c, 6, -7, PANNI[1], 0, false); }),
    plaid: fai((c) => { c.imageSmoothingEnabled = false; c.drawImage(oggetti, 6 * 20, 0, 20, 20, -11, -11, 22, 22); }),
    caffe: fai((c) => tazza(c, 1), 1, 14), pantofole: fai(pantofole),
  };
}

export class FaccendeDisegno {
  constructor(disegno) {
    this.d = disegno;
    this.icone = creaIcone(disegno.img.oggetti);
    this.calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.corrente = 1;                                               // 1 = luce normale, 0 = casa al buio
    this.gocce = Array.from({ length: GOCCE }, (_, i) => ({ x: (i * 173) % 997, y: (i * 311) % 997, v: 330 + (i % 5) * 40 }));
  }

  aggiorna(p, dt) {
    const meta = p.faccende.buio ? 0 : 1;
    this.corrente += (meta - this.corrente) * Math.min(1, dt * (meta ? 3.5 : 14));
  }

  a(x, y, disegna, { scala = 1, gira = 0 } = {}) {
    const c = this.d.c;
    c.save(); c.translate(x, y); if (gira) c.rotate(gira); if (scala !== 1) c.scale(scala, scala);
    disegna(c);
    c.restore();
  }

  // ------------------------------------------------------------------ per terra e sul muro
  aTerra(p, t) {
    const f = p.faccende, d = this.d;
    this.a(CONTATORE.x, CONTATORE.y - 8, (c) => {
      pezzo(c, -8, -10, 16, 19, '#b9b3cc'); punto(c, -8, -10, 16, 3, '#ddd8ea');
      punto(c, -5, -4, 10, 9, '#4a4660');
      for (const dx of [-4, -1, 2]) { punto(c, dx, f.buio ? 0 : -3, 2, 4, f.buio ? '#ff5a6e' : '#7dffb0'); }
    });
    for (const q of f.lista) {
      if (q.fase === 'cocci') { d.ombra(q.x, q.y + 6, 13); this.a(q.x, q.y, cocci); }
      if (q.tipo === 'telefono') {
        const squilla = q.squilla > 0.7 ? 1 : 0;
        d.ombra(q.x, q.y + 9, 9);
        this.a(q.x + (this.calma ? 0 : Math.sin(t * 60) * squilla * 1.2), q.y - 2 - squilla * Math.abs(Math.sin(t * 15)) * 2, (c) => telefono(c, !!squilla), { gira: 0.25 + Math.sin(t * 44) * 0.09 * squilla });
      }
      if (q.tipo === 'divano' && q.fase === 'dorme' && !q.preso) { d.ombra(q.x, q.y + 9, 11); d.icona(6, q.x, q.y - 3 - Math.abs(Math.sin(t * 4)) * 4, 26); }
    }
    if (f.terra) {
      const { x, y, tipo } = f.terra, su = Math.sin(t * 3) * 2.5;
      d.ombra(x, y + 11, 8);
      this.a(x, y - 4 + su, tipo === 'caffe' ? (c) => tazza(c, t) : pantofole, { scala: 1.1 });
    }
    if (f.potere) this.anelloPotere(p);
  }

  // un cerchio ai piedi di Ale che si consuma: quanto dura ancora il potere
  anelloPotere(p) {
    const c = this.d.c, { tipo, resta, massima } = p.faccende.potere, k = resta / massima;
    c.lineCap = 'round';
    for (const [spessore, colore] of [[5, SCURO], [2.6, COLORI[tipo]]]) { c.lineWidth = spessore; c.strokeStyle = colore; c.beginPath(); c.ellipse(p.ale.x, p.ale.y - 1, 17, 8, 0, -1.57, -1.57 + 6.28 * k); c.stroke(); }
    c.lineCap = 'butt';
  }

  // ------------------------------------------------------------------ in fila con mobili e persone: [piede, disegna]
  corpi(p, t) {
    const f = p.faccende, d = this.d, lista = [];
    for (const v of f.vasi) {
      const q = f.lista.find((x) => x.vaso === v && x.fase !== 'cocci');
      lista.push([v.y + PIEDE_TAVOLO, () => { d.ombra(v.x, v.y + PIEDE_TAVOLO, 13); this.a(v.x, v.y + PIEDE_TAVOLO, tavolino); if (!v.rotto && q?.fase !== 'cade') this.vasoSulTavolo(v, q, t); }]);
      if (q?.fase === 'cade') lista.push([v.y + T, () => { const k = Math.min(1, q.t / 0.45); this.a(v.x, v.y - 14 + k * k * 34, vaso, { gira: v.verso * k * 2.2 }); }]);
    }
    const l = centro(LAVATRICE), lava = f.di('lavatrice'), balla = lava?.fase === 'balla' && !this.calma;
    lista.push([l.y + 13, () => { d.ombra(l.x, l.y + 13, 16); this.a(l.x + (balla ? Math.sin(t * 36) * 1.3 : 0), l.y + 13 - (balla ? Math.abs(Math.sin(t * 18)) * 2 : 0), (c) => lavatrice(c, balla ? t : 0.4, lava?.fase === 'balla' || !f.panni, balla), { gira: balla ? Math.sin(t * 27) * 0.035 : 0 }); }]);
    const s = centro(STENDINO);
    lista.push([s.y + 12, () => this.stendino(s, f.panni, t)]);
    if (lava?.fase === 'stendi') lista.push([p.ale.y + 0.5, () => this.cesta(p.ale, t)]);
    const palla = f.di('palla');
    if (palla?.corpo) lista.push([palla.y, () => this.palla(palla, t)]);
    const plaidInMano = f.di('divano');
    if (plaidInMano?.preso) lista.push([p.ale.y + 0.5, () => d.icona(6, p.ale.x, p.ale.y - 56 + Math.sin(t * 5) * 1.5, 22)]);
    return lista;
  }

  vasoSulTavolo(v, q, t) {
    if (!q || q.fase !== 'spinge') { this.a(v.x, v.y - 14, vaso); return; }
    const k = 1 - q.resta / q.massima, colpo = Math.max(0, 1 - q.zampa / 0.35);
    const pericolo = Math.max(0, k - 0.55) * 0.5;                   // verso la fine dondola sul bordo
    this.a(v.x + v.verso * (k * 9 + colpo * 1.5), v.y - 14 + k * 6, vaso, { gira: v.verso * (colpo * 0.12 + pericolo) + (this.calma ? 0 : Math.sin(t * 11) * pericolo * 0.45) });
  }

  stendino({ x, y }, panni, t) {
    const c = this.d.c;
    this.d.ombra(x, y + 12, 15);
    for (const dx of [-15, 13]) { pezzo(c, x + dx, y - 22, 2, 34, '#c9c4d6'); pezzo(c, x + dx - 3, y + 11, 8, 2, '#c9c4d6'); }
    punto(c, x - 15, y - 21, 30, 1.4, '#fffaf0');
    if (panni) PANNI.forEach((colore, i) => panno(c, x - 9 + i * 9, y - 20, colore, this.calma ? 0 : Math.sin(t * 2.2 + i) * 0.14, i === 1));
  }

  cesta(a, t) {
    this.a(a.x, a.y - 56 + Math.sin(t * 5) * 1.5, (c) => {
      for (const [x, colore] of [[-6, PANNI[0]], [0, PANNI[1]], [6, PANNI[2]]]) { ellisse(c, x, -4, 5.4, 5.4, SCURO); ellisse(c, x, -4, 4.4, 4.4, colore); }
      pezzo(c, -11, -2, 22, 10, '#c98a4a'); for (let x = -9; x < 10; x += 4) punto(c, x, 0, 2, 7, '#8a5a2a');
    });
  }

  palla(q, t) {
    const d = this.d, c = d.c, [dx, dy] = q.corpo.dir ?? q.corpo.faccia ?? [1, 0];
    const salto = q.forte ? Math.abs(Math.sin(t * 11)) * 7 : Math.abs(Math.sin(t * 4)) * 2;
    d.ombra(q.x, q.y, 8 - salto * 0.3);
    if (q.forte) {                                                   // il vento che la spinge
      c.strokeStyle = 'rgba(240,245,255,.75)'; c.lineWidth = 1.5; c.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const lato = (i - 1.5) * 7, k = (t * 2.4 + i * 0.27) % 1, via = 14 + k * 26, lungo = 12 * Math.sin(k * 3.14);
        const x = q.x - dx * via - dy * lato, y = q.y - 8 - dy * via + dx * lato;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x - dx * lungo, y - dy * lungo); c.stroke();
      }
      c.lineCap = 'butt';
    }
    this.a(q.x, q.y - 8 - salto, pelo, { gira: q.corpo.strada * 0.11 * (dx || dy || 1), scala: 1.05 });
  }

  // Tamiyo che spinge il vaso: in piedi, una zampata ogni volta che parte un colpetto
  gatto(p, x, y) {
    const q = p.faccende.di('vaso'), z = Math.max(0, 1 - q.zampa / 0.35);
    zampina(this.d, x + q.vaso.verso * 8, y, q.vaso.verso, Math.sin(z * 3.14) * 0.9);
  }

  // Eli stesa sul divano: respira piano, e con il plaid addosso se e' andata bene
  eliDorme(p, t) {
    const d = this.d, c = d.c, respiro = this.calma ? 0 : Math.sin(t * 1.9) * 0.8, coperta = p.faccende.sonno > 0;
    c.save();
    c.translate(DIVANO.x + 27, DIVANO.y - 2);
    c.rotate(-Math.PI / 2);
    c.drawImage(d.img.eli, 0, 2 * 64, 64, 64, -32, -dati.personaggi.piede.eli - 1 + 6, 64, 64);
    c.restore();
    if (coperta) this.a(DIVANO.x - 8, DIVANO.y - 13 - respiro, (q) => plaid(q, 42, 21 + respiro));
  }

  // ------------------------------------------------------------------ luci e cose che brillano
  illumina(p) {
    const f = p.faccende, d = this.d;
    if (f.terra) d.macchia(f.terra.x, f.terra.y, 52, COLORI[f.terra.tipo], 0.8);
    for (const v of f.vasi) if (!v.rotto) d.macchia(v.x, v.y - 8, 34, '#b9c4ff', 0.35);
    if (f.buio) d.macchia(CONTATORE.x, CONTATORE.y, 60, '#ff8a8a', 0.7);
  }

  brilla(p, t) {
    const f = p.faccende, c = this.d.c;
    if (f.terra) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.22 + 0.08 * Math.sin(t * 3); c.drawImage(this.d.tinta(COLORI[f.terra.tipo]), f.terra.x - 20, f.terra.y - 24, 40, 40); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    const tel = f.di('telefono');
    if (tel?.squilla > 0.5) {                                        // onde del suono
      const k = (1.7 - tel.squilla) / 1.2;
      c.strokeStyle = '#7dffb0'; c.lineWidth = 2;
      for (const ritardo of [0, 0.3]) { const q = k - ritardo; if (q > 0 && q < 1) { c.globalAlpha = 1 - q; c.beginPath(); c.arc(tel.x, tel.y - 2, 10 + q * 22, 0, 6.29); c.stroke(); } }
      c.globalAlpha = 1;
    }
    if (f.eliDorme) this.zeta(t);
    if (!p.natale && this.corrente < 0.9) this.piove(t, 1 - this.corrente);
    if (this.corrente < 0.5 && Math.sin(t * 0.9) <= 0.985) {         // al buio gli occhi di Tamiyo sono due fari
      const { x, y } = p.gatto.piedi();
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55; c.drawImage(this.d.tinta('#d9ff7d'), x - 17, y - 34, 34, 30); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }
  }

  zeta(t) {
    const c = this.d.c;
    c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = SCURO; c.fillStyle = '#cfe6ff';
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.42 + i / 3) % 1;
      c.globalAlpha = Math.min(1, k * 5, (1 - k) * 2.5);
      c.font = `700 ${9 + k * 8}px Fredoka, sans-serif`;
      const x = DIVANO.x - 32 + Math.sin(k * 7) * 4 - k * 8, y = DIVANO.y - 16 - k * 36;
      c.strokeText('Z', x, y); c.fillText('Z', x, y);
    }
    c.globalAlpha = 1;
  }

  piove(t, quanto) {
    const d = this.d, c = d.c, vx = -d.ox / d.k - 10, vy = -d.oy / d.k - 10, w = d.vw + 20, h = d.vh + 20;
    c.strokeStyle = '#b8d4ff'; c.lineWidth = 1; c.globalAlpha = 0.6 * quanto;
    c.beginPath();
    for (const g of this.gocce) {
      const x = vx + ((((g.x - t * 60 - vx) % w) + w) % w), y = vy + ((((g.y + t * g.v - vy) % h) + h) % h);
      if (x > CASA.x0 && x < CASA.x1 && y > CASA.y0 && y < CASA.y1) continue;
      c.moveTo(x, y); c.lineTo(x - 2, y + 9);
    }
    c.stroke();
    c.globalAlpha = 1;
  }
}

function tavolino(c) {
  pezzo(c, -9, -9, 3, 9, '#7a4a24'); pezzo(c, 6, -9, 3, 9, '#7a4a24');
  ellisse(c, 0, -13, 14, 7, SCURO); ellisse(c, 0, -12.5, 13, 6, '#8a5a2e'); ellisse(c, 0, -14, 13, 6, '#b87c42'); ellisse(c, -3, -15.5, 7, 2.4, '#d39a5c');
}
