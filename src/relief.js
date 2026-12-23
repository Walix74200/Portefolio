// Chargement du relief, altitudes à la demande, maillages et textures.
import * as THREE from 'three';
import { CAP, DOMAINE, PARCELLE } from './carte.js';

const SIN = Math.sin(CAP), COS = Math.cos(CAP);
const { largeur: L, longueur: P, nx, nz } = DOMAINE;

async function octets(url, progres) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} : ${r.status}`);
  const total = +r.headers.get('content-length') || 0;
  const morceaux = [], lecteur = r.body.getReader();
  let n = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    morceaux.push(value); n += value.length;
    if (total) progres?.(n / total);
  }
  const brut = new Blob(morceaux);
  const tete = new Uint8Array(await brut.slice(0, 2).arrayBuffer());
  // Certains serveurs décompressent déjà le fichier en route.
  if (tete[0] !== 0x1f || tete[1] !== 0x8b) return new Uint8Array(await brut.arrayBuffer());
  return new Uint8Array(await new Response(brut.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}

/** Voir scripts/relief.mjs : chaque altitude est l'écart avec ce que prédisent ses voisines. */
function altitudes(o, w, h, echelle) {
  const n = w * h, v = new Int32Array(n), km = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const zz = o[i] | o[n + i] << 8, d = zz >>> 1 ^ -(zz & 1), c = i % w;
    v[i] = d + (i < w ? (c ? v[i - 1] : 0) : c ? v[i - 1] + v[i - w] - v[i - w - 1] : v[i - w]);
    km[i] = v[i] * echelle;
  }
  return km;
}

const lire = (t, w, h, x, y) => {
  x = Math.min(Math.max(x, 0), w - 1.001); y = Math.min(Math.max(y, 0), h - 1.001);
  const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * w + i;
  return (t[k] * (1 - u) + t[k + 1] * u) * (1 - v) + (t[k + w] * (1 - u) + t[k + w + 1] * u) * v;
};

/** Texture : rg = pente (est-ouest, nord-sud) en racine signée, b = lac, a = creux ou bosse. */
function texturePente(h, w, n, pasX, pasZ, lacs, tourner) {
  const px = new Uint8Array(w * n * 4), rayon = 5;
  // Moyenne locale, en deux passes : ce qui dépasse est une crête, ce qui manque un creux.
  const a = new Float32Array(w * n), b = new Float32Array(w * n);
  for (let j = 0; j < n; j++) for (let i = 0, s = 0; i < w + rayon; i++) {
    if (i < w) s += h[j * w + i];
    if (i > 2 * rayon) s -= h[j * w + i - 2 * rayon - 1];
    if (i >= rayon) a[j * w + i - rayon] = s / (Math.min(i, w - 1) - Math.max(0, i - 2 * rayon) + 1);
  }
  for (let i = 0; i < w; i++) for (let j = 0, s = 0; j < n + rayon; j++) {
    if (j < n) s += a[j * w + i];
    if (j > 2 * rayon) s -= a[(j - 2 * rayon - 1) * w + i];
    if (j >= rayon) b[(j - rayon) * w + i] = s / (Math.min(j, n - 1) - Math.max(0, j - 2 * rayon) + 1);
  }
  // Le bord des lacs est adouci : la rive dessine une courbe, pas des marches.
  let rive = lacs;
  if (lacs) for (let tour = 0; tour < 3; tour++) {
    const s = new Uint8Array(w * n);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; s[k] = (rive[k] * 4 + (rive[k - 1] + rive[k + 1] + rive[k - w] + rive[k + w]) * 2 + rive[k - w - 1] + rive[k - w + 1] + rive[k + w - 1] + rive[k + w + 1]) / 16; }
    rive = s;
  }
  const coder = g => Math.max(0, Math.min(255, Math.round((Math.sign(g) * Math.sqrt(Math.min(1, Math.abs(g) / 4)) * .5 + .5) * 255)));
  for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, i0 = i ? k - 1 : k, i1 = i < w - 1 ? k + 1 : k, j0 = j ? k - w : k, j1 = j < n - 1 ? k + w : k;
    let gx = (h[i1] - h[i0]) / ((i1 - i0) * pasX), gz = (h[j1] - h[j0]) / ((j1 - j0) / w * pasZ);
    if (tourner) [gx, gz] = [gx * COS + gz * SIN, -gx * SIN + gz * COS];
    px[k * 4] = coder(gx); px[k * 4 + 1] = coder(gz);
    px[k * 4 + 2] = rive ? rive[k] : 0;
    px[k * 4 + 3] = Math.max(0, Math.min(255, 128 + (h[k] - b[k]) / (pasX * rayon) * 260));
  }
  const t = new THREE.DataTexture(px, w, n, THREE.RGBAFormat);
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

function textureAltitude(h, w, n) {
  const demi = new Uint16Array(w * n);
  for (let i = 0; i < demi.length; i++) demi[i] = THREE.DataUtils.toHalfFloat(h[i]);
  const t = new THREE.DataTexture(demi, w, n, THREE.RedFormat, THREE.HalfFloatType);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** Grille de triangles : la position garde l'altitude vraie, l'exagération se fait dans le shader. */
function maillage(h, w, n, pas, versMonde) {
  const cw = Math.floor((w - 1) / pas) + 1, cn = Math.floor((n - 1) / pas) + 1;
  const pos = new Float32Array(cw * cn * 3), uv = new Float32Array(cw * cn * 2), idx = new Uint32Array((cw - 1) * (cn - 1) * 6);
  for (let j = 0, k = 0; j < cn; j++) for (let i = 0; i < cw; i++, k++) {
    const x = Math.min(i * pas, w - 1), y = Math.min(j * pas, n - 1);
    const [mx, mz] = versMonde((x + .5) / w - .5, (y + .5) / n - .5);
    pos[k * 3] = mx; pos[k * 3 + 1] = h[y * w + x]; pos[k * 3 + 2] = mz;
    uv[k * 2] = (x + .5) / w; uv[k * 2 + 1] = (y + .5) / n;
  }
  for (let j = 0, k = 0; j < cn - 1; j++) for (let i = 0; i < cw - 1; i++) {
    const a = j * cw + i, b = a + 1, c = a + cw, d = c + 1;
    // La diagonale suit la pente la plus douce : les crêtes restent nettes.
    if (Math.abs(pos[a * 3 + 1] - pos[d * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[c * 3 + 1])) idx.set([a, c, d, a, d, b], k); else idx.set([a, c, b, b, c, d], k);
    k += 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

/** Bruit doux et répétable, partagé par les shaders et par le semis des arbres. */
export function creerBruit() {
  const T = 256, d = new Uint8Array(T * T * 4);
  let g = 74200;
  const hasard = () => (g = Math.imul(g ^ g >>> 15, 2246822519) + 0x9e3779b9 | 0, (g >>> 0) / 2 ** 32);
  const canaux = [[8, 16, 32], [16, 32, 64], [32, 64, 128], [64, 128, 256]];
  canaux.forEach((tailles, c) => {
    const s = new Float32Array(T * T);
    tailles.forEach((n, o) => {
      const r = Float32Array.from({ length: n * n }, hasard), f = T / n;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        const X = x / f, Y = y / f, i = X | 0, j = Y | 0, u = X - i, v = Y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
        const q = (p, l) => r[(l % n) * n + p % n];
        s[y * T + x] += ((q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b) / 2 ** o;
      }
    });
    let mi = Infinity, ma = -Infinity;
    for (const v of s) { mi = Math.min(mi, v); ma = Math.max(ma, v); }
    for (let i = 0; i < s.length; i++) d[i * 4 + c] = (s[i] - mi) / (ma - mi) * 255;
  });
  const texture = new THREE.DataTexture(d, T, T, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true; texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter; texture.needsUpdate = true;
  const lireBruit = (u, v, c) => d[(((v * T | 0) % T + T) % T * T + ((u * T | 0) % T + T) % T) * 4 + c] / 255;
  return { texture, lire: lireBruit };
}

export async function chargerEnsemble(url, pas, progres) {
  const o = await octets(url, progres), h = altitudes(o, nx, nz, .001), lacs = o.subarray(nx * nz * 2);
  return {
    h, nx, nz,
    altitude: (x, z) => lire(h, nx, nz, (x / L + .5) * nx - .5, (z / P + .5) * nz - .5),
    geometrie: maillage(h, nx, nz, pas, (u, v) => [u * L, v * P]),
    tPente: texturePente(h, nx, nz, L / nx, P / nz, lacs),
    tAltitude: textureAltitude(h, nx, nz),
  };
}

export async function chargerParcelle(url, sommet, ensemble, pas) {
  const { cote, n } = PARCELLE, h = altitudes(await octets(url), n, n, .0002), [cx, cz] = sommet.centre;
  const versMonde = (e, s) => [cx + e * COS + s * SIN, cz - e * SIN + s * COS];
  const versLocal = (x, z) => { x -= cx; z -= cz; return [x * COS - z * SIN, x * SIN + z * COS]; };
  // Au bord, le relief détaillé rejoint la vue d'ensemble.
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const bord = Math.min(i, j, n - 1 - i, n - 1 - j) * cote / n;
    if (bord > .5) { i = Math.max(i, n - 1 - i); continue; }
    const t = Math.max(0, (bord - .06) / .44), m = t * t * (3 - 2 * t), k = j * n + i;
    h[k] = h[k] * m + ensemble.altitude(...versMonde(((i + .5) / n - .5) * cote, ((j + .5) / n - .5) * cote)) * (1 - m);
  }
  const altitude = (x, z) => {
    const [e, s] = versLocal(x, z);
    if (Math.max(Math.abs(e), Math.abs(s)) > cote / 2 - .02) return ensemble.altitude(x, z);
    return lire(h, n, n, (e / cote + .5) * n - .5, (s / cote + .5) * n - .5);
  };
  return {
    h, n, cote, altitude, versMonde, versLocal,
    geometrie: maillage(h, n, n, pas, (u, v) => versMonde(u * cote, v * cote)),
    tPente: texturePente(h, n, n, cote / n, cote / n, null, true),
    tAltitude: textureAltitude(h, n, n),
  };
}
