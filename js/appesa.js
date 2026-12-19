// Eli appesa al carrello dell'aereo nell'ultimo volo: una mano per ruota, il vento la porta indietro e le gambe scalciano.
// Misure in pixel del disegno dell'aereo (600 x 600), contate dal suo centro.
const RUOTE = [[-15, 184], [108, 184]], PERNO = [46, 184];
const CORPO = { testa: 80, spalle: 118, fianchi: 196, ginocchio: 40, piede: 38, largaSpalle: 17 };
const COLORI = { bordo: '#1a1030', maglia: '#efe3cf', calzoni: '#3f8f57', pelle: '#f3b98f', scarpa: '#ffffff', calza: '#ff8fc0' };
export const SCARPA = { parte: 2.75, dura: 2.2 };                              // la perde a testa in giu'
const morbida = (k) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };

// quanto la spinge indietro il vento: dondola, sbanda dopo la capriola e in uscita sventola come una bandiera
function dondola(t, fineGiro) {
  const dopo = t - fineGiro, sbanda = dopo > 0 ? 0.55 * Math.exp(-dopo * 1.5) * Math.sin(dopo * 5.5) : 0;
  return 0.24 + Math.sin(t * 3.4) * 0.13 + sbanda + morbida((dopo - 0.3) / 1.4) * 0.62;
}

const giu = (da, angolo, lungo) => [da[0] - Math.sin(angolo) * lungo, da[1] + Math.cos(angolo) * lungo];

// tutte le giunture, nel sistema dell'aereo
export function posa(t, fineGiro, calma) {
  const a = dondola(t, fineGiro), scalcia = calma ? 0.12 : 0.5;
  const spalle = giu(PERNO, a, CORPO.spalle), fianchi = giu(PERNO, a * 1.12, CORPO.fianchi);
  const gambe = [0, Math.PI].map((fase) => {
    const s = Math.sin(t * 11 + fase), coscia = a * 1.35 + s * scalcia, ginocchio = giu(fianchi, coscia, CORPO.ginocchio);
    const stinco = coscia + 0.35 + (1 - s) * scalcia * 0.7;
    return { ginocchio, piede: giu(ginocchio, stinco, CORPO.piede), stinco };
  });
  return { a, spalle, fianchi, gambe, testa: giu(PERNO, a, CORPO.testa) };
}

function tratto(c, punti, spesso, colore) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [l, tinta] of [[spesso + 8, COLORI.bordo], [spesso, colore]]) {
    c.lineWidth = l; c.strokeStyle = tinta;
    c.beginPath(); punti.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
  }
}

export function scarpa(c, x, y, angolo, colore = COLORI.scarpa) {
  c.save();
  c.translate(x, y); c.rotate(angolo);
  c.beginPath(); c.ellipse(7, 3, 20, 10, 0, 0, Math.PI * 2);
  c.fillStyle = colore; c.fill();
  c.lineWidth = 4; c.strokeStyle = COLORI.bordo; c.stroke();
  c.restore();
}

// dietro all'aereo: tutto tranne le mani
export function corpo(c, faccia, p, t) {
  p.gambe.forEach((g, i) => {
    tratto(c, [p.fianchi, g.ginocchio, g.piede], 24, COLORI.calzoni);
    scarpa(c, ...g.piede, g.stinco, i === 0 && t >= SCARPA.parte ? COLORI.calza : COLORI.scarpa);
  });
  tratto(c, [p.spalle, p.fianchi], 46, COLORI.maglia);
  const lato = [Math.cos(p.a) * CORPO.largaSpalle, Math.sin(p.a) * CORPO.largaSpalle];
  RUOTE.forEach((r, i) => { const v = i ? 1 : -1; tratto(c, [[p.spalle[0] + lato[0] * v, p.spalle[1] + lato[1] * v], r], 18, COLORI.maglia); });
  const alta = 116, larga = alta * faccia.width / faccia.height;
  c.save();
  c.translate(...p.testa); c.rotate(p.a * 0.7 + Math.sin(t * 9) * 0.05);
  c.drawImage(faccia, -larga / 2, -alta / 2, larga, alta);
  c.restore();
}

// davanti alle ruote: le mani strette
export function mani(c) {
  for (const [x, y] of RUOTE) {
    c.fillStyle = COLORI.pelle; c.strokeStyle = COLORI.bordo; c.lineWidth = 4;
    c.beginPath(); c.roundRect(x - 15, y - 12, 30, 25, 11); c.fill(); c.stroke();
    c.lineWidth = 2.6;
    for (const d of [-6, 1, 8]) { c.beginPath(); c.moveTo(x + d, y - 9); c.lineTo(x + d, y + 1); c.stroke(); }
  }
}
