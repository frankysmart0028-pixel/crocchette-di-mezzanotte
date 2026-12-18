// Come si muovono: Ale libero in ogni direzione, Eli e Tamiyo di casella in casella ma fluidi.
import { T } from './mappa.js';

const PASSO = 25;                    // ogni quanti pixel si sente un passo
const AIUTO_ANGOLO = 13;             // se Ale sfiora uno stipite, scivola da solo dentro la porta (in pixel)

export class Ale {
  constructor(mappa, x, y) {
    Object.assign(this, { mappa, x, y, faccia: [0, 1], fermo: true, piano: false, strada: 0, daPasso: 0, vx: 0, vy: 0 });
  }

  cella() { return [Math.floor(this.x / T), Math.floor((this.y - 6) / T)]; }

  ci_sta(x, y) {
    return [[-7, -8], [7, -8], [-7, -1], [7, -1]].every(([dx, dy]) => this.mappa.libera([Math.floor((x + dx) / T), Math.floor((y + dy) / T)]));
  }

  ferma() { this.fermo = true; this.vx = 0; this.vy = 0; }

  // ritorna true quando tocca terra con un passo
  muovi(dt, vx, vy, velocita) {
    const forza = Math.hypot(vx, vy);
    const k = Math.min(1, dt * 16);                           // parte e si ferma in un attimo, ma senza scatti
    const bx = forza ? (vx / forza) * velocita : 0, by = forza ? (vy / forza) * velocita : 0;
    this.vx += (bx - this.vx) * k;
    this.vy += (by - this.vy) * k;
    if (!forza && Math.hypot(this.vx, this.vy) < 12) { this.ferma(); return false; }
    const prima = { x: this.x, y: this.y };
    const dx = this.vx * dt, dy = this.vy * dt;
    if (this.ci_sta(this.x + dx, this.y)) this.x += dx;
    else if (Math.abs(vx) > Math.abs(vy) * 0.8) this.scivola('y', dx, 0, velocita * dt);
    if (this.ci_sta(this.x, this.y + dy)) this.y += dy;
    else if (Math.abs(vy) > Math.abs(vx) * 0.8) this.scivola('x', 0, dy, velocita * dt);
    const fatto = Math.hypot(this.x - prima.x, this.y - prima.y);
    if (forza) this.faccia = Math.abs(vx) > Math.abs(vy) * 0.9 ? [Math.sign(vx), 0] : [0, Math.sign(vy)];
    this.fermo = fatto < 0.05;
    this.strada += fatto;
    this.daPasso += fatto;
    if (this.daPasso < PASSO) return false;
    this.daPasso = 0;
    return true;
  }

  scivola(asse, dx, dy, passo) {
    for (const verso of [1, -1]) {
      for (let k = 3; k <= AIUTO_ANGOLO; k += 2) {
        const x = this.x + dx + (asse === 'x' ? verso * k : 0), y = this.y + dy + (asse === 'y' ? verso * k : 0);
        if (!this.ci_sta(x, y)) continue;
        const spinta = verso * Math.min(k, passo * 0.8);
        if (asse === 'x' && this.ci_sta(this.x + spinta, this.y)) this.x += spinta;
        if (asse === 'y' && this.ci_sta(this.x, this.y + spinta)) this.y += spinta;
        return;
      }
    }
  }
}

export class Camminatore {
  constructor(mappa, cella, velocita) {
    Object.assign(this, { mappa, cella, velocita, verso: null, progresso: 0, dir: [0, 0], faccia: [0, 1], strada: 0, fermo: true, meta: cella });
  }

  ferma() { this.fermo = true; }

  arrivata() { return this.cella[0] === this.meta[0] && this.cella[1] === this.meta[1]; }

  piedi() {
    const a = this.cella, b = this.verso ?? a;
    return { x: (a[0] + (b[0] - a[0]) * this.progresso + 0.5) * T, y: (a[1] + (b[1] - a[1]) * this.progresso + 0.5) * T + 11 };
  }

  cellaAttuale() { return this.verso && this.progresso >= 0.5 ? this.verso : this.cella; }

  guarda(cella) {
    const dx = cella[0] - this.cella[0], dy = cella[1] - this.cella[1];
    if (dx || dy) this.faccia = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  }

  avanza(dt, scegli) {
    let resta = (this.velocita * dt) / T;
    this.fermo = true;
    while (resta > 1e-6) {
      if (!this.verso) {
        const tutte = this.mappa.vicini(this.cella);
        const avanti = tutte.filter((o) => o.d[0] !== -this.dir[0] || o.d[1] !== -this.dir[1]);
        const opzioni = this.meta && !this.arrivata() ? tutte : avanti.length ? avanti : tutte;
        if (!opzioni.length) return;
        const scelta = scegli(opzioni);
        this.dir = scelta.d;
        this.faccia = scelta.d;
        this.verso = scelta.cella;
        this.progresso = 0;
      }
      const passo = Math.min(resta, 1 - this.progresso);
      this.progresso += passo;
      this.strada += passo * T;
      this.fermo = false;
      resta -= passo;
      if (this.progresso >= 1 - 1e-6) { this.cella = this.verso; this.verso = null; this.progresso = 0; }
    }
  }
}
