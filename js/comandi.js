// Dita e tastiera. Il joystick nasce dove si appoggia il dito, quindi non c'e' niente da centrare.
// Con un secondo dito si tocca dove si vuole: vale come il pulsante.
const RAGGIO = 54, ZONA_MORTA = 7, PIENO = 40;

const TASTI = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};

export class Comandi {
  constructor(superficie, pulsante) {
    this.tocco = matchMedia('(pointer: coarse)').matches;
    this.leva = null;                       // { id, ox, oy, x, y }
    this.dita = new Set();                  // dita che stanno premendo "azione"
    this.giu = new Set();
    this.premutaOra = false;
    this.attivi = false;                    // fuori dalla partita i tocchi vanno ai menu
    this.mosso = false;
    superficie.addEventListener('pointerdown', (e) => this.dito(e, superficie));
    pulsante.addEventListener('pointerdown', (e) => { e.preventDefault(); this.azione(e.pointerId); });
    addEventListener('pointermove', (e) => this.muovi(e));
    for (const fine of ['pointerup', 'pointercancel']) addEventListener(fine, (e) => this.alza(e.pointerId));
    addEventListener('keydown', (e) => this.tasto(e));
    addEventListener('keyup', (e) => this.giu.delete(e.code));
    addEventListener('blur', () => this.azzera());
  }

  azzera() { this.leva = null; this.dita.clear(); this.giu.clear(); this.premutaOra = false; }

  dito(e, superficie) {
    if (!this.attivi) return;
    e.preventDefault();
    this.tocco = e.pointerType !== 'mouse';
    if (this.leva) { this.azione(e.pointerId); return; }
    this.leva = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
    try { superficie.setPointerCapture(e.pointerId); } catch { /* il dito si e' gia' alzato */ }
  }

  azione(id) { this.dita.add(id); this.premutaOra = true; }

  muovi(e) {
    const l = this.leva;
    if (l?.id !== e.pointerId) return;
    l.x = e.clientX;
    l.y = e.clientY;
    const d = Math.hypot(l.x - l.ox, l.y - l.oy);
    if (d > RAGGIO) { l.ox = l.x - ((l.x - l.ox) / d) * RAGGIO; l.oy = l.y - ((l.y - l.oy) / d) * RAGGIO; }
  }

  alza(id) {
    if (this.leva?.id === id) this.leva = null;
    this.dita.delete(id);
  }

  tasto(e) {
    if (this.attivi && (TASTI[e.code] || e.code === 'Space')) e.preventDefault();
    if (TASTI[e.code]) this.tocco = false;
    if (e.code === 'Space' && !e.repeat) this.premutaOra = true;
    this.giu.add(e.code);
  }

  // il pulsante e' sparito: il dito che lo premeva non conta piu'
  lascia() { this.dita.clear(); }

  // da chiamare una volta per fotogramma
  leggi() {
    let vx = 0, vy = 0;
    if (this.leva) {
      const dx = this.leva.x - this.leva.ox, dy = this.leva.y - this.leva.oy, d = Math.hypot(dx, dy);
      if (d > ZONA_MORTA) {
        const forza = Math.min(1, (d - ZONA_MORTA) / (PIENO - ZONA_MORTA));
        vx = (dx / d) * Math.max(0.25, forza);
        vy = (dy / d) * Math.max(0.25, forza);
      }
    } else {
      for (const codice of this.giu) if (TASTI[codice]) { vx += TASTI[codice][0]; vy += TASTI[codice][1]; }
      const d = Math.hypot(vx, vy);
      const piano = this.giu.has('ShiftLeft') || this.giu.has('ShiftRight') ? 0.5 : 1;
      if (d) { vx = (vx / d) * piano; vy = (vy / d) * piano; }
    }
    if (vx || vy) this.mosso = true;
    const nuova = this.premutaOra;
    this.premutaOra = false;
    return { vx, vy, azione: this.dita.size > 0 || this.giu.has('Space') || nuova, azioneNuova: nuova };
  }
}

export const RAGGIO_LEVA = RAGGIO;
