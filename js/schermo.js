// Scritte, barre, schede e piantina sopra alla scena. Si tocca la pagina solo quando un valore cambia davvero.
import { RICHIESTE, OGGETTI, CONSIGLI, FACCENDE } from './testi.js';
import { STANZE, T } from './mappa.js';

const $ = (id) => document.getElementById(id);
const LUNA = '<svg viewBox="0 0 24 24"><path d="M15 2.500A9.800 9.800 0 1 0 21.500 15 8 8 0 0 1 15 2.500z"/></svg>';
const STELLA = 'M12 2l3 6.600 7.200.800-5.400 4.800 1.500 7.100L12 17.700 5.700 21.300l1.500-7.100L1.800 9.400 9 8.600z';
const FACCE = { eli: 'img/faccia_eli.webp', gatto: 'img/faccia_tamiyo.webp' };

export const stelle = (n, grandi = false) => `<div class="stelle${grandi ? ' grandi' : ''}" role="img" aria-label="${n} stelle su 3">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" style="--n:${i}" class="${i < n ? '' : 'no'}"><path d="${STELLA}"/></svg>`).join('')}</div>`;

export class Schermo {
  // icone = figurine delle faccende, le stesse delle frecce
  constructor(img, icone) {
    this.img = img;
    this.icone = icone;
    this.figure = {};
    this.prima = {};
    this.schede = new Map();
    this.coda = [];
    this.visti = new Set();
    const c = $('ico-croc').getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(img.crocca, 0, 4, 40, 32);
    this.p = $('piantina').getContext('2d');
  }

  nuova(partita) {
    this.prima = {};
    for (const s of this.schede.values()) s.el.remove();
    this.schede.clear();
    this.coda = [];
    this.consiglioResta = 0;
    $('consiglio').classList.remove('su');
    $('azione').hidden = true;
    $('di').textContent = `/${partita.totale}`;
    $('lune').innerHTML = LUNA.repeat(3);
  }

  se(chiave, valore, fai) { if (this.prima[chiave] !== valore) { this.prima[chiave] = valore; fai(valore); } }

  aggiorna(p, dt, tocco) {
    const prese = p.totale - p.crocchette.length;
    this.se('prese', prese, () => { $('quante').textContent = prese; $('barra-croc').style.transform = `scaleX(${prese / p.totale})`; });
    const passata = 1 - p.resto / Math.max(p.notte.secondi, p.resto), minuti = Math.floor(passata * 240);
    this.se('ora', minuti, () => {
      $('ora').textContent = `0${2 + Math.floor(minuti / 60)}:${String(minuti % 60).padStart(2, '0')}`;
      $('luna-corsa').style.transform = `translateX(${passata * ($('notte').clientWidth - 34)}px)`;
    });
    this.se('fretta', p.resto < 30, (v) => $('notte').classList.toggle('fretta', v));
    this.se('lune', p.lune, (v) => [...$('lune').children].forEach((s, i) => s.classList.toggle('persa', i >= v)));
    this.barra('m-affanno', p.affanno, 0.72);
    this.barra('m-pancia', p.pancia, 0.6);
    this.aggiornaSchede(p);
    this.aggiornaConsigli(dt, tocco);
    this.tempoPiantina = (this.tempoPiantina ?? 0) - dt;
    if (this.tempoPiantina <= 0) { this.tempoPiantina = 0.1; this.piantina(p); }
  }

  barra(id, v, allarme) {
    this.se(id, Math.round(v * 60), () => { $(id).querySelector('i').style.transform = `scaleX(${v})`; });
    this.se(`${id}!`, v > allarme, (a) => $(id).classList.toggle('alta', a));
  }

  // richieste di Eli e Tamiyo e faccende di casa: stessa scheda, con il tempo che resta intorno alla figurina
  aggiornaSchede(p) {
    const voci = [...p.richieste.map((r) => [r, r.pazienza / r.massima, this.testoScheda(r, p), r.chi]), ...p.faccende.visibili.map((f) => { const n = p.faccende.icona(f); return [f, f.resta / f.massima, FACCENDE[n], n]; })];
    for (const [r, s] of this.schede) if (!voci.some((v) => v[0] === r)) { s.el.remove(); this.schede.delete(r); }
    for (const [r, quanto, testo, figura] of voci) {
      if (!this.schede.has(r)) this.schede.set(r, this.creaScheda(r.tipo));
      const s = this.schede.get(r);
      if (s.figura !== figura) { s.figura = figura; s.img.src = FACCE[figura] ?? (this.figure[figura] ??= this.icone[figura].toDataURL()); }
      if (s.testo !== testo) {
        s.testo = testo;
        s.p.textContent = testo;
        if (r.tipo === 'aiuto' && r.oggetto !== undefined) s.p.append(this.icona(2 + r.oggetto));
      }
      const resta = Math.max(0, Math.round(quanto * 100));
      if (s.resta !== resta) { s.resta = resta; s.cerchio.style.strokeDashoffset = 100 - resta; s.el.classList.toggle('poca', resta < 30); }
    }
  }

  testoScheda(r, p) {
    if (r.circuito) return `${r.accendere ? 'Accendi' : 'Spegni'} ${r.circuito === 'albero' ? "l'albero di Natale" : 'le luci in giardino'}`;
    if (r.tipo !== 'aiuto' || r.oggetto === undefined) return RICHIESTE[r.tipo].scheda;
    const nome = OGGETTI[r.oggetto][0];
    return p.mano?.oggetto === r.oggetto ? `Portale ${nome}` : `Vuole ${nome}`;
  }

  creaScheda(tipo) {
    const el = document.createElement('div');
    el.className = `scheda ${tipo}`;
    el.innerHTML = '<div class="chi"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle cx="50" cy="50" r="44" pathLength="100"/></svg><img alt=""></div><p></p>';
    $('schede').append(el);
    return { el, p: el.querySelector('p'), img: el.querySelector('img'), cerchio: el.querySelectorAll('circle')[1] };
  }

  icona(n) {
    const c = Object.assign(document.createElement('canvas'), { width: 20, height: 20 });
    c.getContext('2d').drawImage(this.img.oggetti, n * 20, 0, 20, 20, 0, 0, 20, 20);
    return c;
  }

  // un consiglio alla volta, e mai due volte lo stesso nella stessa partita di gioco
  consiglia(nome, sempre = false) {
    if (!sempre && this.visti.has(nome)) return;
    if (this.coda.includes(nome) || this.mostrato === nome) return;
    this.visti.add(nome);
    this.coda.push(nome);
  }

  aggiornaConsigli(dt, tocco) {
    this.consiglioResta = (this.consiglioResta ?? 0) - dt;
    if (this.consiglioResta > 0) return;
    if (this.mostrato) { $('consiglio').classList.remove('su'); this.mostrato = null; this.consiglioResta = 0.5; return; }
    const nome = this.coda.shift();
    if (!nome) return;
    this.mostrato = nome;
    this.consiglioResta = CONSIGLI[nome] ? 3.4 : 4.6;
    $('consiglio').textContent = CONSIGLI[nome]?.[tocco ? 'tocco' : 'tasti'] ?? nome;
    $('consiglio').classList.add('su');
  }

  // una frase intera, non un consiglio della lista
  avvisa(testo) { this.coda.push(testo); }

  zittisci(nome) { if (this.mostrato === nome) this.consiglioResta = 0; this.coda = this.coda.filter((n) => n !== nome); }

  festa(titolo, sotto = '') {
    const f = $('festa');
    f.innerHTML = '';
    f.append(titolo);
    if (sotto) f.append(Object.assign(document.createElement('small'), { textContent: sotto }));
    f.classList.remove('su');
    void f.offsetWidth;
    f.classList.add('su');
  }

  colpoConta() { const c = $('conta'); c.classList.remove('colpo'); void c.offsetWidth; c.classList.add('colpo'); }

  centroConta() { const r = $('ico-croc').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }

  piantina(p) {
    const c = this.p, s = 8;
    c.clearRect(0, 0, 192, 136);
    for (const [id, st] of Object.entries(STANZE)) {
      if (!st.r) continue;
      const [a, b, x, y] = st.r;
      c.fillStyle = p.pulite.has(id) ? '#ffc766' : '#5d4e9c';
      c.beginPath(); c.roundRect(a * s + 1, b * s + 1 - s / 2, (x - a + 1) * s - 2, (y - b + 1) * s + s / 2 - 2, 4); c.fill();
    }
    c.fillStyle = '#fff3c9';
    for (const k of p.crocchette) c.fillRect((k.x / T) * s - 1.5, (k.y / T) * s - 1.5, 3, 3);
    const punto = (q, r, colore) => { c.fillStyle = '#1a0f30'; c.beginPath(); c.arc((q.x / T) * s, (q.y / T) * s, r + 2, 0, 6.29); c.fill(); c.fillStyle = colore; c.beginPath(); c.arc((q.x / T) * s, (q.y / T) * s, r, 0, 6.29); c.fill(); };
    punto(p.gatto.piedi(), 4, '#ffa64d');
    punto(p.eli.piedi(), 5, '#ff7ab4');
    punto(p.ale, 6, '#ffffff');
  }

  comandi(comandi, azione) {
    const leva = $('leva'), b = $('azione');
    leva.hidden = !comandi.leva;
    if (comandi.leva) {
      const l = comandi.leva;
      leva.style.transform = `translate(${l.ox}px, ${l.oy}px)`;
      leva.firstElementChild.style.transform = `translate(${l.x - l.ox}px, ${l.y - l.oy}px)`;
      leva.classList.toggle('piano', Math.hypot(l.x - l.ox, l.y - l.oy) < 27);
    }
    this.se('azione', azione ? `${azione.tipo} ${azione.testo}` : null, (c_e) => {
      b.hidden = !c_e;
      if (c_e) { b.className = azione.tipo; b.querySelector('span').textContent = azione.testo; }
    });
    if (azione) this.se('anello', Math.round((azione.progresso ?? 0) * 50), (v) => { $('anello').style.strokeDashoffset = 100 - v * 2; });
  }

  mostra(si) { $('hud').hidden = !si; if (!si) { $('leva').hidden = true; $('azione').hidden = true; this.prima.azione = undefined; } }
}
