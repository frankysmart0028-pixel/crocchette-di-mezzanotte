// Audio con Web Audio: tutto e' gia' in memoria e lo suona il telefono, non il gioco. Se un fotogramma rallenta la musica
// non salta. Canali: musica (che si abbassa da sola sotto i suoni importanti), effetti, ambiente.
const CODA = 0.25;                        // ogni anello ha un quarto di secondo di coda prima e dopo
// durate esatte (quarti * 60 / bpm): un millesimo di troppo e la giunzione si sente
const CASA = (64 * 60) / 104;
const ANELLI = { casa_base: CASA, casa_melodia: CASA, casa_tensione: CASA, ninnananna: (48 * 60) / 92, viaggio: (32 * 60) / 164, notte: 16 };
const EFFETTI = ['croc', 'stanza', 'tutte', 'esaudita', 'richiesta', 'sospetta', 'vista', 'luna', 'tocco', 'vola', 'puf', 'crampo', 'sforzo',
  'cuore', 'fusa', 'motore_aereo', 'motore_scooter', 'legno1', 'legno2', 'legno3', 'legno4', 'erba1', 'erba2', 'porta', 'miao', 'gattino',
  'risata', 'oggetto', 'colpo', 'acqua', 'interruttore',
  'tuono', 'vaso_rotto', 'spinta', 'squillo', 'hurp', 'folata', 'centrifuga', 'russa', 'sorso', 'missione', 'capriola', 'passaggio', 'clacson', 'gomme'];
const SCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];       // la campanella sale quando ne raccogli tante di fila

export class Suono {
  constructor() {
    this.dati = new Map();
    this.grezzi = new Map();
    this.strati = {};
    this.brano = null;
    this.muto = false;
    this.motoreAcceso = null;
  }

  get quanti() { return Object.keys(ANELLI).length + EFFETTI.length; }

  // prima si scaricano i file (si puo' fare subito), poi il telefono permette di suonare solo dopo un tocco
  async scarica(avanza = () => {}) {
    const file = [...Object.keys(ANELLI).map((n) => [n, `audio/${n}.mp3`]), ...EFFETTI.map((n) => [n, `audio/${n}.wav`])];
    await Promise.all(file.map(async ([nome, url]) => {
      try {
        const r = await fetch(url);
        if (r.ok) this.grezzi.set(nome, await r.arrayBuffer());
      } catch { /* senza un suono si gioca lo stesso */ }
      avanza();
    }));
  }

  async sveglia() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.inPausa) await this.ctx.resume().catch(() => {}); return; }
    if (navigator.audioSession) navigator.audioSession.type = 'playback';      // iPhone: si sente anche con il silenzioso inserito
    const Contesto = window.AudioContext ?? window.webkitAudioContext;
    if (!Contesto) return;
    this.ctx = new Contesto({ latencyHint: 'interactive' });
    const c = this.ctx;
    this.generale = c.createGain();
    this.generale.gain.value = this.muto ? 0 : 0.95;
    const limite = c.createDynamicsCompressor();
    limite.threshold.value = -8; limite.ratio.value = 8; limite.attack.value = 0.003; limite.release.value = 0.2;
    this.generale.connect(limite).connect(c.destination);
    this.musica = c.createGain();
    this.abbassa = c.createGain();
    this.musica.connect(this.abbassa).connect(this.generale);
    this.effetti = c.createGain();
    this.effetti.connect(this.generale);
    c.resume().catch(() => {});
    // prima gli effetti e il brano del menu, cosi' la musica parte subito; poi il resto
    for (const prima of [true, false]) {
      await Promise.all([...this.grezzi].filter(([n]) => !prima || !ANELLI[n] || n === 'ninnananna').map(async ([nome, dati]) => {
        this.grezzi.delete(nome);
        try { this.dati.set(nome, await c.decodeAudioData(dati)); } catch { /* formato non letto: resta muto quel suono */ }
      }));
      const voluto = this.voluto;
      if (voluto && !Object.keys(this.strati).some((n) => n !== 'notte')) { this.voluto = null; this.suonaBrano(voluto); }
    }
  }

  anello(nome, volume) {
    const dati = this.dati.get(nome);
    if (!dati) return null;
    const sorgente = this.ctx.createBufferSource(), g = this.ctx.createGain();
    sorgente.buffer = dati;
    sorgente.loop = true;
    sorgente.loopStart = CODA * 0.6;
    sorgente.loopEnd = CODA * 0.6 + ANELLI[nome];
    g.gain.value = 0;
    g.gain.setTargetAtTime(volume, this.ctx.currentTime, 0.5);
    sorgente.connect(g).connect(this.musica);
    return { sorgente, g };
  }

  // 'casa' (tre strati insieme), 'ninnananna', 'viaggio' oppure null
  suonaBrano(nome) {
    if (this.voluto === nome) return;
    this.voluto = nome;
    if (!this.ctx) return;
    const ora = this.ctx.currentTime;
    for (const s of Object.values(this.strati)) { s.g.gain.setTargetAtTime(0, ora, 0.25); s.sorgente.stop(ora + 1.6); }
    this.strati = {};
    const lista = nome === 'casa' ? [['casa_base', 0.8], ['casa_melodia', 0.75], ['casa_tensione', 0], ['notte', 0.9]]
      : nome === 'ninnananna' ? [['ninnananna', 0.95], ['notte', 0.5]] : nome ? [[nome, 0.9]] : [];
    for (const [n, v] of lista) { const s = this.anello(n, v); if (s) this.strati[n] = s; }
    for (const [n, s] of Object.entries(this.strati)) s.sorgente.start(ora + 0.05, CODA * 0.6 + (n === 'notte' ? 3 : 0));
  }

  // 0 = tranquillo, 1 = Eli ti cerca: gli strati si incrociano senza interrompersi
  tensione(v) {
    if (!this.ctx || this.voluto !== 'casa') return;
    const ora = this.ctx.currentTime;
    this.strati.casa_tensione?.g.gain.setTargetAtTime(0.95 * v, ora, 0.5);
    this.strati.casa_melodia?.g.gain.setTargetAtTime(0.75 - 0.5 * v, ora, 0.7);
  }

  suona(nome, { volume = 1, tono = 0, varia = 0, pan = 0, dopo = 0 } = {}) {
    const dati = this.dati.get(nome);
    if (!dati || this.ctx?.state !== 'running') return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = dati;
    s.playbackRate.value = 2 ** ((tono + (Math.random() * 2 - 1) * varia) / 12);
    g.gain.value = volume;
    s.connect(g);
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      g.connect(p).connect(this.effetti);
    } else g.connect(this.effetti);
    s.start(this.ctx.currentTime + dopo);
  }

  campanella(combo) { this.suona('croc', { volume: 0.75, tono: SCALA[Math.min(combo - 1, SCALA.length - 1)] - 3 }); }

  passo(pavimento, piano) {
    const nome = pavimento === 'erba' ? `erba${1 + Math.floor(Math.random() * 2)}` : `legno${1 + Math.floor(Math.random() * 4)}`;
    this.suona(nome, { volume: piano ? 0.18 : 0.6, varia: 1.5, tono: pavimento === 'piastrelle' ? 4 : 0 });
  }

  // la musica fa spazio a un momento importante
  faiSpazio(secondi = 0.8, quanto = 0.35) {
    if (!this.ctx) return;
    const ora = this.ctx.currentTime;
    this.abbassa.gain.cancelScheduledValues(ora);
    this.abbassa.gain.setTargetAtTime(quanto, ora, 0.03);
    this.abbassa.gain.setTargetAtTime(1, ora + secondi, 0.35);
  }

  motore(nome) {
    if (this.motoreAcceso) { const m = this.motoreAcceso; m.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.15); m.s.stop(this.ctx.currentTime + 0.8); this.motoreAcceso = null; }
    const dati = nome && this.dati.get(nome);
    if (!dati) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = dati;
    s.loop = true;
    g.gain.value = 0;
    const p = this.ctx.createStereoPanner?.();
    if (p) s.connect(g).connect(p).connect(this.effetti); else s.connect(g).connect(this.effetti);
    s.start();
    this.motoreAcceso = { s, g, p };
  }

  // il motore segue la manovra: tono (1 = normale), volume e da che parte arriva
  regolaMotore(tono, volume, pan) {
    const m = this.motoreAcceso;
    if (!m) return;
    const ora = this.ctx.currentTime;
    m.s.playbackRate.setTargetAtTime(tono, ora, 0.09);
    m.g.gain.setTargetAtTime(volume, ora, 0.08);
    m.p?.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), ora, 0.08);
  }

  cambiaMuto(muto) {
    this.muto = muto;
    this.generale?.gain.setTargetAtTime(muto ? 0 : 0.95, this.ctx.currentTime, 0.05);
  }

  pausa(si) { this.inPausa = si; if (this.ctx) (si ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
}
