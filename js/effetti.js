// Particelle, scossa della telecamera e numerini. Tutto a tempo vero, quindi uguale a 30 e a 120 fotogrammi.
const MASSIMO = 170;

export class Effetti {
  constructor() {
    this.lista = [];
    this.trauma = 0;
    this.lampo = null;
    this.calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.t = 0;
  }

  svuota() { this.lista = []; this.trauma = 0; this.lampo = null; }

  nuova(p) {
    if (this.lista.length >= MASSIMO) this.lista.shift();
    this.lista.push({ t: 0, vx: 0, vy: 0, g: 0, r: 2, ...p });
  }

  briciole(x, y, n = 7) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 35 + Math.random() * 60;
      this.nuova({ tipo: 'punto', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 240, vita: 0.35 + Math.random() * 0.2, r: 1 + Math.random() * 1.4, colore: i % 3 ? '#ffd68a' : '#a86a34' });
    }
  }

  luccichio(x, y, colore = '#ffe9a8', n = 12, forza = 70) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + Math.random() * 0.4, v = forza * (0.5 + Math.random() * 0.7);
      this.nuova({ tipo: 'stella', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vita: 0.5 + Math.random() * 0.4, r: 2.4 + Math.random() * 2, colore, frena: 3 });
    }
  }

  cuori(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.nuova({ tipo: 'cuore', x: x + (Math.random() - 0.5) * 18, y, vx: (Math.random() - 0.5) * 34, vy: -34 - Math.random() * 30, vita: 1 + Math.random() * 0.5, r: 4 + Math.random() * 3, colore: i % 2 ? '#ff6fae' : '#ff9cc8', onda: Math.random() * 6 });
    }
  }

  polvere(x, y, colore = 'rgba(230,220,200,.5)') {
    for (let i = 0; i < 2; i++) this.nuova({ tipo: 'punto', x: x + (Math.random() - 0.5) * 8, y, vx: (Math.random() - 0.5) * 18, vy: -8 - Math.random() * 8, vita: 0.4, r: 1.6 + Math.random(), colore });
  }

  onda(x, y, raggio, colore, vita = 0.45) { this.nuova({ tipo: 'onda', x, y, r: raggio, vita, colore }); }

  goccia(x, y) { this.nuova({ tipo: 'goccia', x, y, vx: (Math.random() - 0.5) * 26, vy: -30, g: 160, vita: 0.6, r: 2.2, colore: '#a9e0ff' }); }

  fumo(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28;
      this.nuova({ tipo: 'fumo', x, y, vx: Math.cos(a) * 46, vy: Math.sin(a) * 34 - 10, vita: 0.7, r: 7 + Math.random() * 5, colore: '#f3f0ff', frena: 2.5 });
    }
  }

  numero(x, y, testo, colore = '#ffe28a', grande = 1) { this.nuova({ tipo: 'numero', x, y, vy: -34, vita: 0.95, testo, colore, r: 9 * grande, frena: 1.6 }); }

  scossa(quanto) { this.trauma = Math.min(1, this.trauma + quanto); }

  lampeggia(colore, durata = 0.4) { this.lampo = { colore, t: durata, d: durata }; }

  aggiorna(dt) {
    this.t += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.7);
    if (this.lampo && (this.lampo.t -= dt) <= 0) this.lampo = null;
    for (const p of this.lista) {
      p.t += dt;
      p.vy += p.g * dt;
      if (p.frena) { const f = Math.exp(-p.frena * dt); p.vx *= f; p.vy *= f; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    this.lista = this.lista.filter((p) => p.t < p.vita);
  }

  spostamento() {
    if (this.calma) return { x: 0, y: 0 };
    const s = this.trauma * this.trauma * 9;
    return { x: Math.sin(this.t * 51) * s, y: Math.sin(this.t * 67 + 1) * s };
  }

  // c e' gia' nelle coordinate della casa
  disegna(c) {
    for (const p of this.lista) {
      const k = p.t / p.vita;
      c.globalAlpha = Math.min(1, (1 - k) * 1.8);
      c.fillStyle = p.colore;
      DISEGNI[p.tipo](c, p, k);
    }
    c.globalAlpha = 1;
  }
}

export function cuore(c, x, y, r) {
  c.beginPath();
  c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.75, y - r * 1.2, x, y - r * 0.4);
  c.bezierCurveTo(x + r * 0.75, y - r * 1.2, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
  c.fill();
}

const DISEGNI = {
  punto(c, p) { c.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r); },
  goccia(c, p) { c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.29); c.fill(); },
  fumo(c, p, k) { c.beginPath(); c.arc(p.x, p.y, p.r * (1 + k * 0.9), 0, 6.29); c.fill(); },
  cuore(c, p, k) { cuore(c, p.x + Math.sin(p.t * 5 + p.onda) * 3, p.y, p.r * Math.min(1, k * 8)); },
  stella(c, p, k) {
    const r = p.r * (1 - k * 0.6);
    c.beginPath();
    c.moveTo(p.x, p.y - r * 1.6); c.quadraticCurveTo(p.x, p.y, p.x + r * 1.6, p.y); c.quadraticCurveTo(p.x, p.y, p.x, p.y + r * 1.6);
    c.quadraticCurveTo(p.x, p.y, p.x - r * 1.6, p.y); c.quadraticCurveTo(p.x, p.y, p.x, p.y - r * 1.6);
    c.fill();
  },
  onda(c, p, k) { c.strokeStyle = p.colore; c.lineWidth = 1.4; c.beginPath(); c.ellipse(p.x, p.y, p.r * k, p.r * k * 0.55, 0, 0, 6.29); c.stroke(); },
  numero(c, p, k) {
    const s = p.r * (k < 0.12 ? 0.6 + k * 4.5 : 1.14 - Math.min(0.14, (k - 0.12)));
    c.font = `700 ${s}px Fredoka, sans-serif`;
    c.textAlign = 'center';
    c.lineWidth = 2.4;
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(16,10,36,.85)';
    c.strokeText(p.testo, p.x, p.y);
    c.fillText(p.testo, p.x, p.y);
  },
};
