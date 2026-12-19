// Fumetti corti sopra la testa di chi parla, e frecce che dicono dove andare.
const COLORI = { ale: '#ffd23f', eli: '#ff7ab4', gatto: '#ffa64d' };

export class Fumetti {
  constructor() { this.attivi = {}; }

  di(chi, testo, durata) { this.attivi[chi] = { testo, t: 0, durata }; }

  parla(chi) { return !!this.attivi[chi]; }

  svuota() { this.attivi = {}; }

  aggiorna(dt) {
    for (const [chi, f] of Object.entries(this.attivi)) if ((f.t += dt) > f.durata) delete this.attivi[chi];
  }

  // uno per testa e cortissimi: restano attaccati a chi parla, quindi non c'e' niente da inseguire con gli occhi
  disegna(c, teste, vista) {
    for (const [chi, f] of Object.entries(this.attivi)) {
      const testa = teste[chi];
      if (testa.x < vista.x0 - 20 || testa.x > vista.x1 + 20 || testa.y < vista.y0 - 10 || testa.y > vista.y1 + 60) continue;
      const entra = Math.min(1, f.t / 0.16), esce = Math.min(1, (f.durata - f.t) / 0.15);
      const s = (entra < 1 ? entra * (1.6 - 0.6 * entra) : 1) * Math.max(0.01, esce);
      c.font = '600 13px Fredoka, sans-serif';
      const w = c.measureText(f.testo).width + 16, h = 21;
      const x = Math.max(vista.x0 + w / 2 + 4, Math.min(vista.x1 - w / 2 - 4, testa.x));
      c.save();
      c.translate(testa.x, testa.y);
      c.scale(s, s);
      c.translate(x - testa.x, -h / 2 - 7);
      const punta = Math.max(-w / 2 + 10, Math.min(w / 2 - 10, testa.x - x));
      c.beginPath();
      c.roundRect(-w / 2, -h / 2, w, h, 9);
      c.moveTo(punta - 5, h / 2 - 1); c.lineTo(punta, h / 2 + 7); c.lineTo(punta + 5, h / 2 - 1);
      c.lineJoin = 'round';
      c.lineWidth = 4; c.strokeStyle = '#1a0f30'; c.stroke();
      c.lineWidth = 1.6; c.strokeStyle = COLORI[chi]; c.stroke();
      c.fillStyle = '#fffaf0'; c.fill();
      c.fillStyle = '#2a1a44';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(f.testo, 0, 1);
      c.textBaseline = 'alphabetic';
      c.restore();
    }
  }
}

function triangolo(c, x, y, angolo, r, colore) {
  c.save();
  c.translate(x, y);
  c.rotate(angolo);
  c.beginPath();
  c.moveTo(r, 0); c.lineTo(-r * 0.7, r * 0.85); c.lineTo(-r * 0.3, 0); c.lineTo(-r * 0.7, -r * 0.85);
  c.closePath();
  c.lineJoin = 'round';
  c.lineWidth = 4; c.strokeStyle = '#1a0f30'; c.stroke();
  c.fillStyle = colore; c.fill();
  c.restore();
}

function lampadina(c, x, y, colore) {
  c.fillStyle = '#2a1a44'; c.fillRect(x - 3, y - 9, 6, 5);
  c.beginPath(); c.ellipse(x, y + 2, 5.5, 7.5, 0, 0, 6.29); c.fill();
  c.fillStyle = colore; c.beginPath(); c.ellipse(x, y + 2, 4, 6, 0, 0, 6.29); c.fill();
}

// in vista: una freccetta che rimbalza sopra. Fuori: un bollo sul bordo dello schermo, con l'icona di cosa c'e' di la'.
export function freccia(d, i, p, t, vista, colore) {
  const c = d.c, schede = d.vh > d.vw ? (p.richieste.length + p.faccende.visibili.length) * 54 : 0, alto = vista.y0 + (d.margini.alto + schede) / d.zoom, basso = vista.y1 - d.margini.basso / d.zoom;
  const dentro = i.x > vista.x0 + 14 && i.x < vista.x1 - 14 && i.y > alto && i.y < basso;
  if (dentro) {
    if (i.tipo === 'crocchetta' && Math.hypot(i.x - p.ale.x, i.y - p.ale.y) < 60) return;
    const su = i.su ?? { eli: 62, gatto: 42, letto: 34 }[i.tipo] ?? 24;
    if (i.tipo === 'eli' || i.tipo === 'gatto' ? d.fumetti.parla(i.tipo) : false) return;
    triangolo(c, i.x, i.y - su - Math.abs(Math.sin(t * 5)) * 6, Math.PI / 2, 7, colore);
    return;
  }
  const m = 25, cx = (vista.x0 + vista.x1) / 2, cy = (alto + basso) / 2;
  const dx = i.x - cx, dy = i.y - cy;
  const k = Math.min((vista.x1 - vista.x0) / 2 - m, 1e9) / Math.max(1e-6, Math.abs(dx)), j = ((basso - alto) / 2 - 8) / Math.max(1e-6, Math.abs(dy));
  const s = Math.min(k, j), x = cx + dx * s, y = cy + dy * s, a = Math.atan2(dy, dx), r = 15 + Math.sin(t * 6) * 0.8;
  triangolo(c, x + Math.cos(a) * 19, y + Math.sin(a) * 19, a, 7, colore);
  c.beginPath(); c.arc(x, y, r, 0, 6.29);
  c.lineWidth = 4; c.strokeStyle = '#1a0f30'; c.stroke();
  c.fillStyle = '#fffaf0'; c.fill();
  c.lineWidth = 2; c.strokeStyle = colore; c.stroke();
  if (i.tipo === 'eli' || i.tipo === 'gatto' || i.icona === 'eli') {
    const f = i.tipo !== 'gatto' ? d.img.faccia_eli : d.img.faccia_tamiyo, h = 22, w = (f.width / f.height) * h;
    c.imageSmoothingEnabled = true;
    c.drawImage(f, x - w / 2, y - h / 2, w, h);
    c.imageSmoothingEnabled = false;
  } else if (i.tipo === 'faccenda') {
    c.imageSmoothingEnabled = true;
    c.drawImage(d.faccende.icone[i.icona], x - 12, y - 12, 24, 24);
    c.imageSmoothingEnabled = false;
  } else if (i.tipo === 'crocchetta') c.drawImage(d.img.crocca, x - 10, y - 8, 20, 16);
  else if (i.tipo === 'scatoletta') d.icona(1, x, y, 22);
  else if (i.tipo === 'luci') lampadina(c, x, y, colore);
  else if (i.tipo === 'oggetto') d.icona(2 + i.oggetto, x, y, 22);
  else {
    c.fillStyle = '#2a1a44';
    c.font = '700 10px Fredoka, sans-serif';
    c.textAlign = 'center';
    c.fillText(i.tipo === 'bagno' ? 'WC' : 'Letto', x, y + 3.5);
  }
}
