// Les couleurs d'une affiche de montagne, à cinq moments de la journée.
const MOMENTS = {
  //          aube       matin      midi       soir       nuit
  cielHaut:  ['#3f6f9f', '#1f7fa8', '#1673b8', '#4a3f8f', '#0c1638'],
  cielMilieu:['#f0a98f', '#8fc9cf', '#7cc0e2', '#e0708a', '#1b2f66'],
  cielBas:   ['#ffd9ad', '#fdebc4', '#e4f4f6', '#ffc07a', '#4a6ba8'],
  soleil:    ['#ff8a5c', '#ffd257', '#fff3b8', '#ff6a3d', '#eef3ff'],
  neige:     ['#ffe6d2', '#fffaf0', '#ffffff', '#ffdcb8', '#9fbbe8'],
  neigeM:    ['#d9b9cf', '#c9dcea', '#cfe4f5', '#e39ba6', '#5f80bd'],
  neigeO:    ['#7d86bd', '#6f9fcc', '#79abdf', '#7a64ab', '#2b4486'],
  roche:     ['#c08a86', '#a8928f', '#a39a9c', '#c97a6a', '#4d64a0'],
  rocheO:    ['#54507f', '#46608c', '#53719c', '#54407f', '#1a2a5c'],
  foret:     ['#3e6b70', '#2a7770', '#287a72', '#3f5f8a', '#24437a'],
  foretO:    ['#2b3d63', '#1b4a63', '#1d5670', '#2c2f66', '#101f49'],
  pre:       ['#e8cfb8', '#e6eddb', '#eaf4ec', '#f0b996', '#4a6cad'],
  preO:      ['#7580ab', '#7db0cc', '#85b9dc', '#78609f', '#223b78'],
  lac:       ['#5c86ad', '#1d7f9e', '#1c86bb', '#6a4c97', '#14265a'],
  lacR:      ['#ffc7a1', '#a9e0d8', '#c3ecf4', '#ffa873', '#6f92d6'],
  brume:     ['#f6c9b0', '#d3e6e3', '#d3ebf3', '#f0a28c', '#3a5697'],
};
export const NOMS = Object.keys(MOMENTS);
const rvb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// Mélange en lumière linéaire : pas de gris sale entre deux couleurs vives.
const TABLES = Object.fromEntries(NOMS.map(n => [n, MOMENTS[n].map(h => rvb(h).map(v => v ** 2.2))]));

/** t va de 0 (aube) à 4 (nuit). */
export function palette(t, sortie = {}) {
  t = Math.max(0, Math.min(4, t));
  const i = Math.min(3, t | 0), u = t - i, m = u * u * (3 - 2 * u);
  for (const n of NOMS) {
    const a = TABLES[n][i], b = TABLES[n][i + 1];
    sortie[n] = [0, 1, 2].map(k => (a[k] + (b[k] - a[k]) * m) ** (1 / 2.2));
  }
  return sortie;
}
export const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(' ')})`;
export const PISTES = { verte: '#1f8f55', bleue: '#1f63c4', rouge: '#d8292f', noire: '#15181f' };
