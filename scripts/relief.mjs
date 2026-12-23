// Fabrique les fichiers de relief du site (public/relief) à partir de données publiques :
//  - vue d'ensemble : tuiles d'altitude « Terrain Tiles » (AWS Open Data) ;
//  - sommets : RGE ALTI de l'IGN (Géoplateforme, licence Etalab 2.0).
// À relancer seulement si donnees/sommets.json change : npm run relief
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { PNG } from 'pngjs';
import { DOMAINE, PARCELLE, versDomaine, versLonLat } from '../src/carte.js';

const racine = new URL('../', import.meta.url);
const cache = new URL('.cache-relief/', racine);
const sortie = new URL('public/relief/', racine);
await mkdir(cache, { recursive: true });
await mkdir(sortie, { recursive: true });
const sommets = JSON.parse(await readFile(new URL('donnees/sommets.json', racine)));

async function telecharger(url, nom) {
  const fichier = new URL(nom, cache);
  if (existsSync(fichier)) return readFile(fichier);
  for (let essai = 1; ; essai++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(40000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const b = Buffer.from(await r.arrayBuffer());
      await writeFile(fichier, b);
      return b;
    } catch (e) {
      if (essai === 4) throw new Error(`${url} : ${e.message}`);
      await new Promise(f => setTimeout(f, 700 * essai));
    }
  }
}

async function enParallele(taches, limite) {
  const file = [...taches];
  await Promise.all(Array.from({ length: limite }, async () => { while (file.length) await file.shift()(); }));
}

/** Entiers 16 bits, prédits par leurs voisins puis séparés en octets : le tout se compresse bien. */
function compresser(valeurs, nx, masque) {
  const n = valeurs.length, o = Buffer.alloc(n * 2 + (masque ? n : 0));
  for (let i = 0; i < n; i++) {
    const g = i % nx ? valeurs[i - 1] : 0, h = i >= nx ? valeurs[i - nx] : 0, d = i % nx && i >= nx ? valeurs[i - nx - 1] : 0;
    const delta = i < nx ? valeurs[i] - g : i % nx ? valeurs[i] - (g + h - d) : valeurs[i] - h;
    const zz = delta << 1 ^ delta >> 31;
    o[i] = zz & 255; o[n + i] = zz >> 8 & 255;
    if (masque) o[2 * n + i] = masque[i];
  }
  return gzipSync(o, { level: 9 });
}

// ---------- Vue d'ensemble ----------
const Z = 11, N = 2 ** Z * 256;
const px = lon => (lon + 180) / 360 * N;
const py = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N;
const { largeur: L, longueur: P, nx, nz } = DOMAINE;
const coins = [[-L / 2, -P / 2], [L / 2, -P / 2], [-L / 2, P / 2], [L / 2, P / 2]].map(([x, z]) => versLonLat(x, z));
const tx0 = Math.floor(px(Math.min(...coins.map(c => c[0]))) / 256), tx1 = Math.floor(px(Math.max(...coins.map(c => c[0]))) / 256);
const ty0 = Math.floor(py(Math.max(...coins.map(c => c[1]))) / 256), ty1 = Math.floor(py(Math.min(...coins.map(c => c[1]))) / 256);
const W = (tx1 - tx0 + 1) * 256, H = (ty1 - ty0 + 1) * 256;

const xy = (i, j) => [((i + .5) / nx - .5) * L, ((j + .5) / nz - .5) * P];
const utiles = new Set();
for (let j = 0; j < nz; j += 8) for (let i = 0; i < nx; i += 8) {
  const [lon, lat] = versLonLat(...xy(i, j));
  for (const a of [-1, 1]) for (const b of [-1, 1]) utiles.add(`${Math.floor((px(lon) + a * 20) / 256)}/${Math.floor((py(lat) + b * 20) / 256)}`);
}
console.log(`Vue d'ensemble : ${utiles.size} tuiles`);
const mosaique = new Float32Array(W * H);
await enParallele([...utiles].map(cle => async () => {
  const [tx, ty] = cle.split('/').map(Number);
  if (tx < tx0 || tx > tx1 || ty < ty0 || ty > ty1) return;
  const png = PNG.sync.read(await telecharger(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${tx}/${ty}.png`, `t-${Z}-${tx}-${ty}.png`));
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const k = (y * 256 + x) * 4;
    mosaique[((ty - ty0) * 256 + y) * W + (tx - tx0) * 256 + x] = png.data[k] * 256 + png.data[k + 1] + png.data[k + 2] / 256 - 32768;
  }
}), 16);

const bilineaire = (t, w, h, x, y) => {
  x = Math.min(Math.max(x, 0), w - 1.001); y = Math.min(Math.max(y, 0), h - 1.001);
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i;
  return (t[k] * (1 - u) + t[k + 1] * u) * (1 - v) + (t[k + w] * (1 - u) + t[k + w + 1] * u) * v;
};
const vue = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
  const [lon, lat] = versLonLat(...xy(i, j));
  vue[j * nx + i] = bilineaire(mosaique, W, H, px(lon) - .5 - tx0 * 256, py(lat) - .5 - ty0 * 256);
}
const indice = (lon, lat) => { const [x, z] = versDomaine(lon, lat); return [Math.round((x / L + .5) * nx - .5), Math.round((z / P + .5) * nz - .5)]; };
const altitudeVue = (lon, lat) => { const [x, z] = versDomaine(lon, lat); return bilineaire(vue, nx, nz, (x / L + .5) * nx - .5, (z / P + .5) * nz - .5); };

// Lacs : on remplit depuis un point du lac, tant que le terrain reste plat.
const lacs = new Uint8Array(nx * nz);
for (const [nom, lon, lat] of [['Léman', 6.55, 46.44], ['Annecy', 6.172, 45.862]]) {
  const [i0, j0] = indice(lon, lat), niveau = vue[j0 * nx + i0], pile = [j0 * nx + i0];
  let n = 0;
  while (pile.length) {
    const k = pile.pop();
    if (lacs[k] || Math.abs(vue[k] - niveau) > 1.6) continue;
    lacs[k] = 255; n++; vue[k] = niveau;
    const i = k % nx;
    if (i) pile.push(k - 1); if (i < nx - 1) pile.push(k + 1); if (k >= nx) pile.push(k - nx); if (k < nx * (nz - 1)) pile.push(k + nx);
  }
  console.log(`Lac ${nom} : ${niveau.toFixed(0)} m, ${(n * L * P / nx / nz).toFixed(0)} km²`);
}
const ensemble = compresser(Int32Array.from(vue, Math.round), nx, lacs);
await writeFile(new URL('ensemble.bin', sortie), ensemble);
console.log(`ensemble.bin : ${(ensemble.length / 1024).toFixed(0)} Ko, max ${Math.max(...sommets.map(s => altitudeVue(s.lon, s.lat))).toFixed(0)} m`);

// ---------- Sommets ----------
const { cote, n: np } = PARCELLE;
const KLAT = 111.19;

/** Chemin le moins coûteux (Dijkstra) : on descend, sans remonter ni tomber à pic. */
function piste(alt, n, pas, depart, arrivee) {
  const cout = new Float64Array(n * n).fill(Infinity), avant = new Int32Array(n * n).fill(-1);
  const tas = [[0, depart]]; cout[depart] = 0;
  const pousser = e => { let i = tas.push(e) - 1; while (i) { const p = i - 1 >> 1; if (tas[p][0] <= tas[i][0]) break; [tas[p], tas[i]] = [tas[i], tas[p]]; i = p; } };
  const tirer = () => { const r = tas[0], f = tas.pop(); if (tas.length) { tas[0] = f; let i = 0; for (;;) { let m = i; for (const e of [2 * i + 1, 2 * i + 2]) if (e < tas.length && tas[e][0] < tas[m][0]) m = e; if (m === i) break; [tas[m], tas[i]] = [tas[i], tas[m]]; i = m; } } return r; };
  while (tas.length) {
    const [d, k] = tirer();
    if (d > cout[k]) continue;
    if (k === arrivee) break;
    const i = k % n, j = k / n | 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
      if (!a && !b || a % 2 === 0 && b % 2 === 0 || i + a < 4 || j + b < 4 || i + a >= n - 4 || j + b >= n - 4) continue;
      const q = k + b * n + a, dist = Math.hypot(a, b) * pas, pente = (alt[k] - alt[q]) / dist;
      const c = d + dist * (1 + (pente < .04 ? (.04 - pente) * 60 : 0) + Math.max(0, pente - .55) ** 2 * 14);
      if (c < cout[q]) { cout[q] = c; avant[q] = k; pousser([c, q]); }
    }
  }
  const chemin = [];
  for (let k = arrivee; k >= 0; k = avant[k]) chemin.push(k);
  return chemin.reverse();
}

const liste = [];
await enParallele(sommets.map(s => async () => {
  // Meilleure direction de descente : le point le plus bas entre 3,6 et 4,8 km, en restant en France.
  const kmLon = 111.32 * Math.cos(s.lat * Math.PI / 180);
  let choix = null;
  for (let a = 0; a < 360; a += 6) for (const r of [3.6, 4.2, 4.8]) {
    const e = Math.sin(a * Math.PI / 180) * r, nn = Math.cos(a * Math.PI / 180) * r;
    const h = altitudeVue(s.lon + e / kmLon, s.lat + nn / KLAT);
    if (s.descente != null && Math.abs((a - s.descente + 540) % 360 - 180) > 25) continue;
    if (!choix || h < choix.h) choix = { h, e, n: nn, a };
  }
  const centre = [s.lon + choix.e * .45 / kmLon, s.lat + choix.n * .45 / KLAT];
  const dLon = cote / 2 / kmLon, dLat = cote / 2 / KLAT;
  const bbox = [centre[1] - dLat, centre[0] - dLon, centre[1] + dLat, centre[0] + dLon].map(v => v.toFixed(6));
  const brut = await telecharger(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&FORMAT=image/x-bil;bits=32&CRS=EPSG:4326&BBOX=${bbox}&WIDTH=${np}&HEIGHT=${np}`, `s-${s.id}-${bbox.join('_')}.bil`);
  if (brut.length !== np * np * 4) throw new Error(`${s.nom} : réponse IGN inattendue (${brut.length} octets)`);
  const alt = new Float32Array(np * np);
  let vides = 0;
  for (let k = 0; k < alt.length; k++) {
    let h = brut.readFloatLE(k * 4);
    if (!(h > 100 && h < 4900)) { vides++; h = altitudeVue(centre[0] - dLon + (k % np + .5) / np * 2 * dLon, centre[1] + dLat - ((k / np | 0) + .5) / np * 2 * dLat); }
    alt[k] = h;
  }
  const pas = cote * 1000 / np;
  const vers = (lon, lat) => [(lon - centre[0] + dLon) / (2 * dLon) * np - .5, (centre[1] + dLat - lat) / (2 * dLat) * np - .5];
  const [si, sj] = vers(s.lon, s.lat);
  let haut = -1;
  for (let j = Math.max(6, sj - 70 | 0); j < Math.min(np - 6, sj + 70); j++) for (let i = Math.max(6, si - 70 | 0); i < Math.min(np - 6, si + 70); i++) if (haut < 0 || alt[j * np + i] > alt[haut]) haut = j * np + i;
  const [bi, bj] = vers(s.lon + choix.e / kmLon, s.lat + choix.n / KLAT);
  let bas = -1;
  for (let j = Math.max(12, bj - 50 | 0); j < Math.min(np - 12, bj + 50); j++) for (let i = Math.max(12, bi - 50 | 0); i < Math.min(np - 12, bi + 50); i++) if (bas < 0 || alt[j * np + i] < alt[bas]) bas = j * np + i;
  const chemin = piste(alt, np, pas, haut, bas);
  // Position en km par rapport au centre de la parcelle (est, sud).
  const enKm = k => [((k % np + .5) / np - .5) * cote, (((k / np | 0) + .5) / np - .5) * cote];
  let pts = chemin.filter((_, i) => i % 6 === 0 || i === chemin.length - 1).map(enKm);
  for (let t = 0; t < 14; t++) pts = pts.map((p, i) => i && i < pts.length - 1 ? [(pts[i - 1][0] + p[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + p[1] * 2 + pts[i + 1][1]) / 4] : p);
  const fichier = compresser(Int32Array.from(alt, h => Math.round(h * 5)), np);
  await writeFile(new URL(`${s.id}.bin`, sortie), fichier);
  const [slon, slat] = [centre[0] - dLon + (haut % np + .5) / np * 2 * dLon, centre[1] + dLat - ((haut / np | 0) + .5) / np * 2 * dLat];
  liste.push({ id: s.id, nom: s.nom, altitude: s.altitude, massif: s.massif, position: versDomaine(slon, slat).map(v => +v.toFixed(3)), centre: versDomaine(...centre).map(v => +v.toFixed(4)), bas: Math.round(alt[bas]), piste: pts.map(p => p.map(v => +v.toFixed(3))) });
  console.log(`${s.nom.padEnd(20)} mesuré ${alt[haut].toFixed(0)} m (carte ${s.altitude}), arrivée ${alt[bas].toFixed(0)} m cap ${choix.a}°, ${pts.length} points, ${vides ? vides + ' trous, ' : ''}${(fichier.length / 1024).toFixed(0)} Ko`);
}), 6);
liste.sort((a, b) => sommets.findIndex(s => s.id === a.id) - sommets.findIndex(s => s.id === b.id));
await writeFile(new URL('donnees/sommets-relief.json', racine), '[\n' + liste.map(s => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n');
