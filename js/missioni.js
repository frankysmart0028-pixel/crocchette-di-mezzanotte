// La missione segreta: una diversa a ogni partita. Guarda passare gli eventi e dice se e' riuscita.
export const PREMIO = 250;

// notti = da quale notte puo' uscire; serve = faccenda che deve capitare per forza; ogni = cosa fa un evento; allaFine = riuscita se arrivi a letto
export const MISSIONI = {
  fantasma: { testo: 'Non farti mai scoprire da Eli', ogni: { vista: () => 'persa' }, allaFine: true },
  serie: { testo: 'Raccogli 12 crocchette di fila', ogni: { crocchetta: (e) => (e.combo >= 12 ? 'fatta' : null) } },
  lune: { testo: 'Finisci con tutte e tre le lune', ogni: { luna: () => 'persa' }, allaFine: true },
  giardino: { testo: 'Pulisci il giardino per primo', ogni: { stanza: (e) => (e.stanza === 'giardino' ? 'fatta' : 'persa') } },
  gentile: { testo: 'Non far aspettare troppo nessuno', ogni: { offesa: () => 'persa', luna: () => 'persa', faccendaPersa: () => 'persa' }, allaFine: true },
  vaso: { testo: 'Salva un vaso da Tamiyo', serve: 'vaso', ogni: { vasoSalvo: () => 'fatta' } },
  telefono: { testo: 'Zittisci il telefono in tempo', serve: 'telefono', ogni: { faccendaFatta: (e) => (e.faccenda === 'telefono' ? 'fatta' : null) } },
  palla: { testo: 'Acchiappa la palla di pelo in 15 secondi', notti: 1, serve: 'palla', ogni: { pallaPresa: (e) => (e.secondi <= 15 ? 'fatta' : null) } },
  bucato: { testo: 'Stendi il bucato', notti: 1, serve: 'lavatrice', ogni: { faccendaFatta: (e) => (e.faccenda === 'lavatrice' ? 'fatta' : null) } },
  ninna: { testo: 'Copri Eli senza svegliarla', notti: 2, serve: 'divano', ogni: { coperta: () => 'fatta' } },
};

export class Missione {
  // prima quelle mai riuscite, cosi' col tempo si vedono tutte
  static scegli(indice, gia, caso) {
    const possibili = Object.keys(MISSIONI).filter((id) => (MISSIONI[id].notti ?? 0) <= indice);
    const nuove = possibili.filter((id) => !gia.includes(id)), lista = nuove.length ? nuove : possibili;
    return new Missione(lista[Math.floor(caso() * lista.length)]);
  }

  constructor(id) { Object.assign(this, { id, stato: 'aperta', testo: MISSIONI[id].testo, serve: MISSIONI[id].serve ?? null }); }

  // ritorna true nel momento in cui riesce
  vede(tipo, dati) {
    if (this.stato !== 'aperta') return false;
    const m = MISSIONI[this.id];
    const nuovo = tipo === 'fine' ? (m.allaFine && dati.esito === 'letto' ? 'fatta' : 'persa') : m.ogni[tipo]?.(dati);
    if (nuovo) this.stato = nuovo;
    return nuovo === 'fatta';
  }
}
