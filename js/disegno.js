// Disegna la casa vista dalla telecamera: prima i colori pieni, poi le luci (moltiplicate), poi cio' che brilla.
import dati from './dati_casa.js';
import { T, STANZE, centro } from './mappa.js';
import { Fumetti, freccia } from './segnali.js';
import { Luminarie } from './luminarie.js';
import { FaccendeDisegno } from './faccende_disegno.js';
import { DIVANO } from './faccende.js';

const B = dati.casa.bordo * T;                  // il bosco attorno alla casa
const LARGA = 24 * T, ALTA = 17 * T;
const RIGHE = { '0,-1': 0, '-1,0': 1, '0,1': 2, '1,0': 3 };
const LUCE = 5;                                 // la mappa delle luci e' 5 volte piu' piccola: sfuma da sola ed e' leggera
const TIPI_FRECCIA = { oggetto: '#ffe066', eli: '#ff8ac0', gatto: '#ffb25c', bagno: '#8fdcff', letto: '#ffe066', luci: '#7dffb0', scatoletta: '#8fdcff', crocchetta: '#e8c39a', faccenda: '#6ff0d8' };

const tela = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

export class Disegno {
  constructor(canvas, img) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.img = img;
    this.luci = tela(8, 8);
    this.l = this.luci.getContext('2d');
    this.alone = this.creaAlone();
    this.qualita = 1;
    this.segnali = true;                     // frecce, fumetti e sguardo di Eli: solo mentre si gioca
    this.fumetti = new Fumetti();
    this.faccende = new FaccendeDisegno(this);
    this.cam = null;
    this.stanzeAccese = {};
    this.lucciole = Array.from({ length: 22 }, (_, i) => ({ a: i * 2.4, x: i % 2 ? 20 + ((i * 131) % (LARGA - 40)) : i % 4 ? 40 : LARGA - 40, y: i % 2 ? (i % 4 === 1 ? 44 : ALTA - 46) : 40 + ((i * 97) % (ALTA - 80)) }));
    this.misura();
  }

  creaAlone() {
    const a = tela(128, 128), c = a.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [p, v] of [[0, 1], [0.25, 0.72], [0.55, 0.28], [0.8, 0.07], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${v})`);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    return a;
  }

  // zoom: circa 9 caselle sul lato corto del telefono; pixel interi, cosi' la pixel art non balla
  misura() {
    const w = innerWidth, h = innerHeight, corto = Math.min(w, h);
    const voluto = corto / ((corto < 560 ? 9 : 12.5) * T);
    const densita = Math.min(devicePixelRatio || 1, 2.6) * this.qualita;
    this.k = Math.max(1, Math.round(voluto * densita));
    this.zoom = voluto;
    this.r = this.k / voluto;
    this.w = Math.round(w * this.r);
    this.h = Math.round(h * this.r);
    if (this.canvas.width !== this.w || this.canvas.height !== this.h) { this.canvas.width = this.w; this.canvas.height = this.h; }
    this.vw = this.w / this.k;
    this.vh = this.h / this.k;
    this.luci.width = Math.ceil(this.w / LUCE);
    this.luci.height = Math.ceil(this.h / LUCE);
  }

  inquadra(p, dt, subito = false) {
    const a = p.ale;
    const avanti = { x: a.x + a.vx * 0.32, y: a.y - 16 + a.vy * 0.26 + (this.vh > this.vw ? this.vh * 0.02 : 0) };
    if (!this.cam || subito) this.cam = { ...avanti };
    const s = 1 - Math.exp(-dt * 5.5);
    this.cam.x += (avanti.x - this.cam.x) * s;
    this.cam.y += (avanti.y - this.cam.y) * s;
    // quanto si puo' uscire dalla casa: di piu' in alto, dove le schede coprirebbero le stanze
    const fermo = (v, meta, lungo, prima, dopo) => (meta - prima < lungo - meta + dopo ? Math.max(meta - prima, Math.min(lungo - meta + dopo, v)) : lungo / 2);
    this.cx = fermo(this.cam.x, this.vw / 2, LARGA, 18, 18);
    this.cy = fermo(this.cam.y, this.vh / 2, ALTA, this.vh > this.vw ? 140 : 46, 74);
  }

  // coordinate della casa -> pixel CSS
  aSchermo(x, y) { return { x: ((x - this.cx) * this.k + this.w / 2) / this.r, y: ((y - this.cy) * this.k + this.h / 2) / this.r }; }

  mondo(p, t, dt, effetti) {
    const c = this.c, k = this.k, s = effetti.spostamento();
    this.festa = p.natale ? (this.luminarie ??= new Luminarie(this, B)) : null;
    this.festa?.aggiorna(p, dt);
    this.faccende.aggiorna(p, dt);
    this.ox = Math.round(this.w / 2 - (this.cx + s.x) * k);
    this.oy = Math.round(this.h / 2 - (this.cy + s.y) * k);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = false;
    c.fillStyle = '#0c2416';
    c.fillRect(0, 0, this.w, this.h);
    c.setTransform(k, 0, 0, k, this.ox, this.oy);
    const x0 = Math.max(-B, Math.floor(-this.ox / k)), y0 = Math.max(-B, Math.floor(-this.oy / k));
    const w = Math.min(LARGA + B - x0, Math.ceil(this.vw) + 2), h = Math.min(ALTA + B - y0, Math.ceil(this.vh) + 2);
    c.drawImage(this.festa?.casa ?? this.img.casa, x0 + B, y0 + B, w, h, x0, y0, w, h);
    this.festa?.aTerra(p, t);
    this.aTerra(p, t);
    this.faccende.aTerra(p, t);
    this.corpi(p, t);
    this.illumina(p, t, dt);
    c.setTransform(k, 0, 0, k, this.ox, this.oy);
    this.brilla(p, t);
    if (this.segnali) this.sguardo(p, t);
    effetti.disegna(c);
    if (this.segnali) this.segni(p, t, dt);
    if (effetti.lampo) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = (effetti.lampo.t / effetti.lampo.d) * 0.4;
      c.fillStyle = effetti.lampo.colore;
      c.fillRect(0, 0, this.w, this.h);
      c.globalAlpha = 1;
    }
  }

  icona(n, x, y, lato = 20) { this.c.drawImage(this.img.oggetti, n * 20, 0, 20, 20, x - lato / 2, y - lato / 2, lato, lato); }

  ombra(x, y, r) { const c = this.c; c.fillStyle = 'rgba(8,4,24,.42)'; c.beginPath(); c.ellipse(x, y - 1, r, r * 0.42, 0, 0, 6.29); c.fill(); }

  aTerra(p, t) {
    const c = this.c;
    for (const m of p.crocchette) {
      const salto = Math.abs(Math.sin(t * 2.4 + m.giro * 1.5 + m.x * 0.05)) * 2;
      this.ombra(m.x, m.y + 6, 7);
      c.drawImage(this.img.crocca, m.x - 10, m.y - 9 - salto, 20, 16);
    }
    for (const s of p.scatolette) { this.ombra(s.x, s.y + 8, 8); this.icona(1, s.x, s.y - 2 - Math.abs(Math.sin(t * 3)) * 2, 22); }
    const r = p.richiestaDi('eli');
    if (r?.posto) { this.ombra(r.posto.x, r.posto.y + 9, 9); this.icona(2 + r.oggetto, r.posto.x, r.posto.y - 3 - Math.abs(Math.sin(t * 4)) * 4, 24); }
    if (!p.crocchette.length) {
      const l = centro(p.mappa.partenze.L);
      c.globalAlpha = 0.35 + 0.3 * Math.sin(t * 6);
      c.fillStyle = '#ffe066';
      c.beginPath(); c.roundRect(l.x - 20, l.y - 22, 40, 38, 8); c.fill();
      c.globalAlpha = 1;
    }
  }

  corpi(p, t) {
    const c = this.c, lista = [];
    for (const [piede, n, x, y] of dati.casa.mobili) {
      const [sx, sy, w, h] = dati.casa.pezzi[n];
      if (x + w < -this.ox / this.k - 4 || x > this.vw - this.ox / this.k + 4) continue;
      lista.push([piede, () => c.drawImage(this.festa?.mobili ?? this.img.mobili, sx, sy, w, h, x, y, w, h)]);
    }
    if (this.festa) lista.push(...this.festa.corpi(p));
    lista.push(...this.faccende.corpi(p, t));
    const eli = p.eli.piedi(), gatto = p.gatto.piedi();
    if (!p.nascondiAle) lista.push([p.seduta ? p.ale.y + 14 : p.ale.y, () => this.ale(p, t)]);
    lista.push(p.faccende.eliDorme ? [DIVANO.y + 14, () => this.faccende.eliDorme(p, t)] : [eli.y, () => this.persona('eli', this.img.eli, p.eli, eli)]);
    const gioca = p.natale?.gioco?.t > 0, spinge = p.faccende.di('vaso')?.fase === 'spinge';
    lista.push([gatto.y + (gioca ? 6 : -2), () => (spinge ? this.faccende.gatto(p, gatto.x, gatto.y) : gioca ? this.festa.gatto(p.gatto, p.natale, gatto.x, gatto.y) : this.gatto(p, gatto, t))]);
    lista.sort((a, b) => a[0] - b[0]).forEach((v) => v[1]());
  }

  persona(nome, foglio, chi, { x, y }) {
    const col = chi.fermo ? 0 : 1 + (Math.floor(chi.strada / 6.2) % 8);
    this.ombra(x, y, 11);
    this.c.drawImage(foglio, col * 64, RIGHE[chi.faccia.join()] * 64, 64, 64, Math.round(x - 32), Math.round(y - dati.personaggi.piede[nome] - 1), 64, 64);
  }

  ale(p, t) {
    const a = p.ale, c = this.c;
    if (p.seduta) {
      const s = p.seduta.t, posa = s < 0.35 || s > 2.4 ? 0 : s < 0.7 || s > 2 ? 1 : 2;
      c.drawImage(this.img.seduto, posa * 64, 0, 64, 64, Math.round(a.x - 32 + (posa === 2 ? Math.sin(t * 50) * 0.8 : 0)), Math.round(a.y - dati.personaggi.seduto_base), 64, 64);
      return;
    }
    const tremito = p.affanno > 0.55 ? Math.sin(t * 46) * (p.affanno - 0.5) * 1.8 : 0;
    if (p.crampo > 0) {                                             // piegato in due dal mal di pancia
      const giu = Math.min(1, p.crampo * 4) * (p.crampo > 0.8 ? 0.26 : 0.1);
      c.save();
      c.translate(a.x + Math.sin(t * 50) * 0.9, a.y);
      c.scale(1 + giu * 0.5, 1 - giu);
      this.persona('ale', this.img.ale, a, { x: 0, y: 0 });
      c.restore();
    } else this.persona('ale', this.img.ale, a, { x: a.x + tremito, y: a.y });
    if (p.mano) this.icona(p.mano === 'scatoletta' ? 1 : 2 + p.mano.oggetto, a.x, a.y - 56 + Math.sin(t * 5) * 1.5, 22);
  }

  gatto(p, { x, y }, t) {
    const [w, h, n] = dati.personaggi.gatto, k = p.gatto;
    if (p.faccende.di('palla')?.fase === 'hurp') { x += Math.sin(t * 34) * 1.1; y += Math.abs(Math.sin(t * 7.5)) * 2.5; }      // hurp, hurp
    this.ombra(x, y, 12);
    this.c.drawImage(this.img.gatto, (k.fermo ? 0 : Math.floor(k.strada / 7) % n) * w, RIGHE[k.faccia.join()] * h, w, h, Math.round(x - w / 2), Math.round(y - dati.personaggi.piede.gatto - 1), w, h);
  }

  // ---------------------------------------------------------------- luci
  macchia(x, y, r, colore, forza = 1) {
    const l = this.l;
    l.globalAlpha = forza;
    l.drawImage(this.tinta(colore), x - r, y - r, r * 2, r * 2);
  }

  tinta(colore) {
    this.tinte ??= new Map();
    if (!this.tinte.has(colore)) {
      const a = tela(64, 64), c = a.getContext('2d');
      c.drawImage(this.alone, 0, 0, 64, 64);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = colore;
      c.fillRect(0, 0, 64, 64);
      this.tinte.set(colore, a);
    }
    return this.tinte.get(colore);
  }

  ambiente(p) {
    const passata = 1 - p.resto / p.notte.secondi, alba = Math.max(0, (passata - 0.72) / 0.28);
    const luce = 0.42 + 0.58 * this.faccende.corrente;
    return p.notte.buio.map((v, i) => Math.round((v + ([236, 150, 140][i] - v) * alba * 0.62) * luce));
  }

  illumina(p, t, dt) {
    const l = this.l, q = this.k / LUCE;
    l.setTransform(1, 0, 0, 1, 0, 0);
    l.globalAlpha = 1;
    l.globalCompositeOperation = 'source-over';
    l.fillStyle = `rgb(${this.ambiente(p).join()})`;
    l.fillRect(0, 0, this.luci.width, this.luci.height);
    l.globalCompositeOperation = 'lighter';
    l.setTransform(q, 0, 0, q, this.ox / LUCE, this.oy / LUCE);
    for (const id of Object.keys(STANZE)) {                       // le stanze pulite si accendono: la casa si scalda man mano
      const su = p.pulite.has(id) ? 1 : 0, v = this.stanzeAccese[id] ?? su;
      this.stanzeAccese[id] = v + (su - v) * Math.min(1, dt * 2.2);
      const r = STANZE[id].r;
      if (v < 0.01 || !r) continue;
      l.globalAlpha = v * this.faccende.corrente;
      l.fillStyle = 'rgb(172,132,78)';
      l.fillRect(r[0] * T, (r[1] - 1) * T, (r[2] - r[0] + 1) * T, (r[3] - r[1] + 2) * T);
    }
    for (const [x, y, r] of dati.casa.luci) this.macchia(x, y, r * 1.25 * (1 + Math.sin(t * 9 + x) * 0.03), '#ffb45e', 0.75 * this.faccende.corrente);
    this.faccende.illumina(p);
    this.festa?.illumina(p, t);
    this.torcia(p, t);
    const eli = p.eli.piedi(), gatto = p.gatto.piedi();
    this.macchia(eli.x, eli.y - 18, 62, '#ff9cc4', 0.6);
    this.macchia(gatto.x, gatto.y - 8, 42, '#d8cfe6', 0.5);
    for (const i of p.indicazioni()) if (i.tipo !== 'eli' && i.tipo !== 'gatto' && !(i.tipo === 'crocchetta' && p.faccende.buio)) this.macchia(i.x, i.y, 66 + Math.sin(t * 4) * 6, '#ffe9b0', 0.85);
    l.globalAlpha = 1;
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = true;
    c.globalCompositeOperation = 'multiply';
    c.drawImage(this.luci, 0, 0, this.luci.width * LUCE, this.luci.height * LUCE);
    c.globalCompositeOperation = 'source-over';
    c.imageSmoothingEnabled = false;
  }

  // la torcia di Ale: piu' lunga davanti, e la luce si ferma contro i muri
  torcia(p, t) {
    const a = p.ale, l = this.l, x = a.x, y = a.y - 12, R = p.notte.torcia * (1 + Math.sin(t * 13) * 0.012);
    const obiettivo = Math.atan2(a.faccia[1], a.faccia[0]);
    const giro = Math.atan2(Math.sin(obiettivo - (this.verso ?? obiettivo)), Math.cos(obiettivo - (this.verso ?? obiettivo)));
    this.verso = (this.verso ?? obiettivo) + giro * 0.16;
    const raggi = this.qualita < 1 ? 48 : 110;
    l.globalAlpha = 1;
    const g = l.createRadialGradient(x, y, 4, x, y, R * 1.35);
    g.addColorStop(0, 'rgb(255,226,170)');
    g.addColorStop(0.35, 'rgb(214,172,112)');
    g.addColorStop(0.72, 'rgb(92,68,44)');
    g.addColorStop(1, 'rgb(0,0,0)');
    l.fillStyle = g;
    l.beginPath();
    for (let i = 0; i <= raggi; i++) {
      const ang = (i / raggi) * Math.PI * 2, davanti = Math.cos(ang - this.verso);
      const d = p.mappa.raggio(x, y, ang, R * (davanti > 0 ? 0.78 + davanti * 0.57 : 0.78 + davanti * 0.16));
      l.lineTo(x + Math.cos(ang) * d, y + Math.sin(ang) * d);
    }
    l.fill();
  }

  // ---------------------------------------------------------------- cio' che brilla sopra al buio
  brilla(p, t) {
    const c = this.c;
    c.globalCompositeOperation = 'lighter';
    for (const m of p.crocchette) {
      c.globalAlpha = 0.16 + 0.07 * Math.sin(t * 3 + m.x);
      c.drawImage(this.tinta('#ffcf80'), m.x - 15, m.y - 17, 30, 30);
    }
    for (const [x, y, r] of dati.casa.luci) { c.globalAlpha = (0.16 + 0.03 * Math.sin(t * 11 + y)) * this.faccende.corrente; c.drawImage(this.tinta('#ff9a3c'), x - r * 0.7, y - r * 0.9, r * 1.4, r * 1.4); }
    for (const f of this.festa ? [] : this.lucciole) {
      const x = f.x + Math.sin(t * 0.5 + f.a) * 22, y = f.y + Math.cos(t * 0.63 + f.a * 2) * 14;
      c.globalAlpha = Math.max(0, Math.sin(t * 1.7 + f.a * 3)) * 0.9;
      c.drawImage(this.tinta('#d8ff7a'), x - 6, y - 6, 12, 12);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this.festa?.brilla(p, t);
    this.faccende.brilla(p, t);
    if (!(p.natale?.gioco?.t > 0) && p.faccende.di('vaso')?.fase !== 'spinge') this.occhi(p, t);
  }

  // nel buio si vedono solo gli occhi di Tamiyo
  occhi(p, t) {
    const k = p.gatto, c = this.c, { x, y } = k.piedi();
    if (k.faccia[1] < 0 || Math.sin(t * 0.9) > 0.985) return;
    const punti = k.faccia[0] ? [[k.faccia[0] * 13, -21]] : [[-4, -17], [4, -17]];
    c.fillStyle = '#d9ff7d';
    for (const [dx, dy] of punti) c.fillRect(Math.round(x + dx) - 1, Math.round(y + dy), 2, 2);
  }

  // fin dove vede Eli: cosi' si capisce quando passare in punta di piedi
  sguardo(p, t) {
    const e = p.eli;
    if (e.modo === 'chiede' || e.attesa > 0 || p.faccende.eliDorme) return;
    const c = this.c, { x, y } = e.piedi(), verso = Math.atan2(e.faccia[1], e.faccia[0]);
    const R = p.notte.vista * T * (p.silenzioso || p.ale.fermo ? 0.6 : 1) * (p.faccende.buio ? 0.6 : 1), apre = 1.21;
    this.R = (this.R ?? R) + (R - (this.R ?? R)) * 0.12;
    const colore = e.modo === 'arriva' || e.modo === 'sospetta' ? '255,90,120' : e.modo === 'cerca' ? '255,190,90' : '255,160,205';
    const g = c.createRadialGradient(x, y - 8, 6, x, y - 8, this.R);
    g.addColorStop(0, `rgba(${colore},.26)`);
    g.addColorStop(0.8, `rgba(${colore},.1)`);
    g.addColorStop(1, `rgba(${colore},0)`);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x, y - 8);
    for (let i = 0; i <= 22; i++) {
      const a = verso - apre + (i / 22) * apre * 2, d = p.mappa.raggio(x, y - 8, a, this.R + Math.sin(t * 3) * 2);
      c.lineTo(x + Math.cos(a) * d, y - 8 + Math.sin(a) * d);
    }
    c.fill();
  }

  segni(p, t, dt) {
    const c = this.c, eli = p.eli.piedi(), gatto = p.gatto.piedi();
    const segno = { sospetta: ['?', '#ffe066'], arriva: ['!', '#ff5a6e'] }[p.eli.modo];
    this.fumetti.aggiorna(dt);
    if (segno && !this.fumetti.parla('eli')) {
      c.font = '700 22px Fredoka, sans-serif';
      c.textAlign = 'center';
      c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#1a0f30'; c.fillStyle = segno[1];
      const y = eli.y - 54 - Math.abs(Math.sin(t * 8)) * 4;
      c.strokeText(segno[0], eli.x, y);
      c.fillText(segno[0], eli.x, y);
    }
    const vista = { x0: -this.ox / this.k, y0: -this.oy / this.k, x1: (this.w - this.ox) / this.k, y1: (this.h - this.oy) / this.k };
    this.fumetti.disegna(c, { ale: { x: p.ale.x, y: p.ale.y - 54 }, eli: p.faccende.eliDorme ? { x: DIVANO.x - 30, y: DIVANO.y - 14 } : { x: eli.x, y: eli.y - 54 }, gatto: { x: gatto.x, y: gatto.y - 34 } }, vista);
    for (const i of p.indicazioni()) freccia(this, i, p, t, vista, TIPI_FRECCIA[i.tipo]);
  }
}
