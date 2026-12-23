// La descente d'un sommet : relief détaillé, forêt, skieur, traces et poudreuse.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chargerParcelle } from './relief.js';
import { PISTES } from './couleurs.js';
import { doux, melange, suivre } from './scene.js';
import * as S from './shaders.js';

const N = 1500, borne = (v, a, b) => Math.max(a, Math.min(b, v));

/** Position et direction le long de la piste, à pas régulier. */
function tracer(parcelle, piste) {
  const pts = piste.map(p => new THREE.Vector3(p[0], 0, p[1]));
  const courbe = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), longueur = courbe.getLength();
  const base = courbe.getSpacedPoints(N - 1).map(p => parcelle.versMonde(p.x, p.z));
  const virages = Math.max(8, Math.round(longueur / .42));
  const axe = base.map((p, i) => {
    const a = base[Math.max(0, i - 9)], b = base[Math.min(N - 1, i + 9)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0], p[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
  const ecart = i => { const t = i / (N - 1); return Math.sin(t * virages * Math.PI * 2) * .052 * doux(t * 14) * doux((1 - t) * 18); };
  return { axe, ecart, longueur, virages };
}

function creerSkieur(u) {
  const matiere = (clair, sombre) => new THREE.ShaderMaterial({ vertexShader: S.VERT_OBJET, fragmentShader: S.FRAG_OBJET, uniforms: { uSoleil: u.uSoleil, uClair: { value: new THREE.Color(clair) }, uSombre: { value: new THREE.Color(sombre) } } });
  const tube = (a, b, r1, r2 = r1) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const g = new THREE.CapsuleGeometry(1, 1, 4, 10); g.scale(r1, 1, r2); g.translate(0, 0, 0); g.scale(1, d.length() / 3 * 1.35, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
    return g.translate(...A.add(B).multiplyScalar(.5).toArray());
  };
  const bloc = (w, h, l, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, l).rotateX(rx).translate(x, y, z);
  const groupe = new THREE.Group(), corps = new THREE.Group();
  const ajouter = (dans, liste, m) => dans.add(new THREE.Mesh(mergeGeometries(liste.map(g => g.toNonIndexed())), m));
  // Le skieur regarde vers -z, en mètres.
  ajouter(groupe, [-.16, .16].flatMap(x => [bloc(.1, .035, 1.7, x, .02, -.1), bloc(.1, .035, .24, x, .075, -1.03, .5)]), matiere('#ffd257', '#c98a1e'));
  ajouter(corps, [-1, 1].flatMap(c => [tube([c * .16, .1, .08], [c * .17, .5, -.16], .085), tube([c * .17, .5, -.16], [c * .12, .86, .16], .11)]), matiere('#223a66', '#101d3d'));
  ajouter(corps, [tube([0, .84, .16], [0, 1.36, -.1], .21, .16), ...[-1, 1].flatMap(c => [tube([c * .2, 1.32, -.08], [c * .4, 1.04, -.2], .075), tube([c * .4, 1.04, -.2], [c * .4, .98, -.5], .065)])], matiere('#ee3a30', '#96142c'));
  ajouter(corps, [new THREE.SphereGeometry(.165, 16, 12).translate(0, 1.6, -.2)], matiere('#fff6e4', '#8ea7d3'));
  ajouter(corps, [bloc(.23, .085, .1, 0, 1.6, -.33)], matiere('#1b2a4a', '#0c1531'));
  ajouter(corps, [-1, 1].map(c => tube([c * .41, 1, -.52], [c * .56, .3, .62], .016)), matiere('#33456b', '#182344'));
  groupe.add(corps);
  const ombre = new THREE.Mesh(new THREE.CircleGeometry(.36, 20).rotateX(-Math.PI / 2).scale(1, 1, 2.4), new THREE.ShaderMaterial({ vertexShader: S.VERT_OBJET, fragmentShader: 'uniform vec3 neigeO; void main() { gl_FragColor = vec4(neigeO, 1.); }', uniforms: { neigeO: u.neigeO }, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  groupe.add(ombre);
  return { groupe, corps, ombre };
}

function planterForet(parcelle, trace, bruit, u, combien) {
  const etage = (r, y0, y1) => new THREE.ConeGeometry(r, y1 - y0, 7, 1, true).translate(0, (y0 + y1) / 2, 0);
  const g = mergeGeometries([etage(.34, 0, .52), etage(.27, .28, .76), etage(.19, .54, 1)].map(x => x.toNonIndexed()));
  g.computeVertexNormals();
  const lieux = [], teintes = [];
  let graine = 1;
  const alea = () => (graine = graine * 16807 % 2147483647) / 2147483647;
  for (let essai = 0; essai < combien * 9 && teintes.length < combien; essai++) {
    // Les arbres se serrent autour de la piste, là où on les voit.
    let x, z;
    if (alea() < .72) {
      const a = trace.axe[alea() * N | 0], d = (.085 + alea() ** 2 * .8) * (alea() < .5 ? -1 : 1);
      x = a[0] - a[3] * d; z = a[1] + a[2] * d;
    } else [x, z] = parcelle.versMonde((alea() - .5) * 6.8, (alea() - .5) * 6.8);
    const [e, s] = parcelle.versLocal(x, z);
    if (Math.max(Math.abs(e), Math.abs(s)) > 3.42) continue;
    const h = parcelle.altitude(x, z);
    if (h > 1.78 - alea() * .3 || h < .46) continue;
    const pente = Math.hypot(parcelle.altitude(x + .02, z) - h, parcelle.altitude(x, z + .02) - h) / .02;
    if (pente > 1.1) continue;
    const densite = bruit.lire(x * .045, z * .045, 1) * .5 + bruit.lire(x * .42 + .37, z * .42 + .37, 1) * .5;
    if (densite + Math.min(.16, pente * .2) < .47 + alea() * .1) continue;
    if (trace.axe.some((a, i) => i % 5 === 0 && Math.abs(a[0] - x) < .075 && Math.abs(a[1] - z) < .075)) continue;
    lieux.push(x, h - .0015, z, .026 + alea() * .024); teintes.push(alea());
  }
  const i = new THREE.InstancedBufferGeometry();
  i.setAttribute('position', g.attributes.position); i.setAttribute('normal', g.attributes.normal);
  i.setAttribute('aLieu', new THREE.InstancedBufferAttribute(new Float32Array(lieux), 4));
  i.setAttribute('aTeinte', new THREE.InstancedBufferAttribute(new Float32Array(teintes), 1));
  i.instanceCount = teintes.length;
  const m = new THREE.Mesh(i, new THREE.ShaderMaterial({ vertexShader: S.VERT_ARBRE, fragmentShader: S.FRAG_ARBRE, uniforms: u }));
  m.frustumCulled = false;
  return m;
}

/** Deux rubans, un par ski. On n'affiche que ce qui a déjà été skié. */
function creerTraces(u) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(N * 4 * 3), bord = new Float32Array(N * 4), idx = new Uint32Array((N - 1) * 12);
  for (let i = 0; i < N; i++) bord.set([0, 1, 0, 1], i * 4);
  for (let i = 0; i < N - 1; i++) for (const s of [0, 2]) { const a = i * 4 + s; idx.set([a, a + 1, a + 4, a + 1, a + 5, a + 4], i * 12 + s * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('aBord', new THREE.BufferAttribute(bord, 1)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.setDrawRange(0, 0);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: S.VERT_TRACE, fragmentShader: S.FRAG_TRACE, side: THREE.DoubleSide, uniforms: { ...u, uMode: { value: 0 }, uCouleur: { value: new THREE.Color() } }, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.frustumCulled = false;
  return m;
}

function creerPoudre(u) {
  const n = 700, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), vie = new Float32Array(n * 4), vit = new Float32Array(n * 3);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aVie', new THREE.BufferAttribute(vie, 4));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ vertexShader: S.VERT_POUDRE, fragmentShader: S.FRAG_POUDRE, uniforms: { neige: u.neige, neigeM: u.neigeM, uTaille: { value: 8 } } }));
  m.frustumCulled = false;
  let k = 0;
  return {
    m,
    jeter(p, vx, vy, vz) {
      const r = () => Math.random() - .5;
      pos.set([p.x + r() * .008, p.y + .001, p.z + r() * .008], k * 3); vit.set([vx + r() * .05, vy * (.4 + Math.random()), vz + r() * .05], k * 3);
      vie.set([1, .5 + Math.random() * 1.1, 0, 0], k * 4); k = (k + 1) % n;
    },
    avancer(dt, hauteur) {
      let actif = false;
      for (let i = 0; i < n; i++) if (vie[i * 4] > 0) {
        actif = true; vie[i * 4] -= dt * 1.5; vit[i * 3 + 1] -= dt * .16;
        for (let c = 0; c < 3; c++) pos[i * 3 + c] += vit[i * 3 + c] * dt;
      }
      m.visible = actif; m.material.uniforms.uTaille.value = hauteur * .0026;
      g.attributes.position.needsUpdate = g.attributes.aVie.needsUpdate = true;
    },
  };
}

const memoire = new Map();
/** Prépare un sommet. Appelé dès le survol, pour que le clic soit immédiat. */
export function preparer(monde, sommet, { base, leger }) {
  if (!memoire.has(sommet.id)) {
    const promesse = chargerParcelle(`${base}relief/${sommet.id}.bin`, sommet, monde.ensemble, leger ? 2 : 1)
      .then(parcelle => construire(monde, sommet, parcelle, leger));
    promesse.catch(() => memoire.delete(sommet.id));
    memoire.set(sommet.id, promesse);
  }
  return memoire.get(sommet.id);
}

function construire(monde, sommet, parcelle, leger) {
  const { u } = monde, groupe = new THREE.Group(), trace = tracer(parcelle, sommet.piste);
  const centre = new THREE.Vector2(...sommet.centre), taille = new THREE.Vector2(parcelle.cote, parcelle.cote);
  const ombre = monde.cible(parcelle.n, parcelle.n);
  const matiereOmbre = monde.matiereOmbre(parcelle.tAltitude, taille, centre, true, 5);
  const sol = new THREE.Mesh(parcelle.geometrie, monde.matiereTerrain(parcelle.tPente, ombre.texture, { uDetail: { value: 1 } }));
  sol.frustumCulled = false;
  const foret = planterForet(parcelle, trace, monde.bruit, u, leger ? 2600 : 7500);
  const traces = creerTraces(u), skieur = creerSkieur(u), poudre = creerPoudre(u);
  groupe.add(sol, foret, traces, skieur.groupe, poudre.m);
  return { sommet, parcelle, trace, groupe, ombre, matiereOmbre, traces, skieur, poudre, decale: new Float32Array(N), fait: 0 };
}

/** Met une descente en scène et renvoie de quoi la piloter. */
export function lancer(monde, d, couleur) {
  const { u, etat, cadre } = monde, { trace, parcelle, skieur, traces, poudre } = d, exa = () => u.uExa.value;
  const ECHELLE = .0165;
  d.neuve = true; etat.parcelle = d; monde.scene.add(d.groupe);
  monde.terrain.material.uniforms.uParcelle.value.set(...d.sommet.centre, parcelle.cote / 2 - .07);
  monde.definirAltitude(parcelle.altitude);
  skieur.groupe.scale.setScalar(ECHELLE);
  skieur.groupe.children[0].material.uniforms.uClair.value.set(couleur === PISTES.noire ? '#ffd257' : couleur);
  d.fait = 0; d.decale.fill(0); traces.geometry.setDrawRange(0, 0);

  let p = 0, vise = 0, barre = 0, barreVisee = 0, penche = 0, avant = 0, vitesse = 0;
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), Z = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), M = new THREE.Matrix4();
  const lieu = (i, sortie) => {
    i = borne(i, 0, N - 1.001);
    const a = trace.axe[i | 0], b = trace.axe[(i | 0) + 1], f = i % 1;
    const l = trace.ecart(i) + (i < d.fait ? melange(d.decale[i | 0], d.decale[(i | 0) + 1], f) : d.decale[d.fait]);
    const x = melange(a[0], b[0], f) - melange(a[3], b[3], f) * l, z = melange(a[1], b[1], f) + melange(a[2], b[2], f) * l;
    return sortie.set(x, parcelle.altitude(x, z), z);
  };
  const ecrire = i => {
    const a = lieu(i - 1, P).clone(), b = lieu(i, P).clone(), l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / l, nz = (b.x - a.x) / l;
    const t = traces.geometry.attributes.position.array;
    [-.0037, -.0013, .0013, .0037].forEach((k, c) => { const x = b.x + nx * k, z = b.z + nz * k; t.set([x, parcelle.altitude(x, z), z], (i * 4 + c) * 3); });
  };

  function avancer(dt) {
    p = suivre(p, vise, 3.4, dt);
    barre = suivre(barre, barreVisee, 2.6, dt);
    const i = p * (N - 1), n = Math.min(N - 1, Math.floor(i));
    vitesse = suivre(vitesse, (i - avant) / Math.max(dt, .001), 6, dt); avant = i;
    if (n > d.fait) {
      // Entre deux images, le skieur a pu parcourir plusieurs pas : on relie en douceur.
      const deja = d.decale[d.fait];
      for (let k = d.fait; k <= n; k++) d.decale[k] = melange(deja, barre * doux(n / 60), (k - d.fait) / (n - d.fait));
      for (let k = Math.max(1, d.fait); k <= n; k++) ecrire(k);
      if (d.fait === 0) traces.geometry.attributes.position.array.copyWithin(0, 12, 24);
      d.fait = n; traces.geometry.attributes.position.needsUpdate = true;
    } else if (n < d.fait - 2) d.fait = n;
    traces.geometry.setDrawRange(0, Math.max(0, d.fait - 1) * 12);

    // Skieur : posé sur la pente, penché dans le virage.
    lieu(i, P); lieu(Math.max(i, 10) + 9, Q); lieu(Math.max(i, 10) - 9, Z);
    const cap = Math.atan2(Q.x - Z.x, Q.z - Z.z); lieu(i + 14, X); lieu(i + 8, Y);
    let courbure = Math.atan2(X.x - Y.x, X.z - Y.z) - cap;
    courbure = Math.atan2(Math.sin(courbure), Math.cos(courbure));
    penche = suivre(penche, borne(courbure * 1.1, -.75, .75) * Math.min(1, Math.abs(vitesse) / 40 + .25), 7, dt);
    const s = skieur.groupe;
    const plat = Math.hypot(Q.x - Z.x, Q.z - Z.z);
    Z.set(-(Q.x - Z.x), borne(-(Q.y - Z.y) * exa(), -plat * .5, plat * .75), -(Q.z - Z.z)).normalize();
    X.crossVectors(Y.set(0, 1, 0), Z).normalize(); Y.crossVectors(Z, X);
    M.makeBasis(X, Y, Z); s.quaternion.setFromRotationMatrix(M);
    s.position.set(P.x, P.y * exa() + .0032, P.z);
    skieur.corps.rotation.set(0, 0, penche); skieur.corps.position.y = -Math.abs(penche) * .12 - Math.min(.16, Math.abs(vitesse) / 900);
    skieur.corps.scale.y = 1 - Math.min(.16, Math.abs(vitesse) / 800);

    const jet = Math.min(16, Math.abs(vitesse) * dt * (1.4 + Math.abs(penche) * 6));
    for (let k = Math.random(); k < jet; k++) poudre.jeter(s.position, X.x * -Math.sign(penche) * .07, .06, X.z * -Math.sign(penche) * .07);
    poudre.avancer(dt, monde.taille[1] * (monde.rendu.getPixelRatio()));

    // Caméra : derrière et au-dessus, dans l'axe général de la piste.
    const a = trace.axe[borne(n, 0, N - 1)], loin = trace.axe[borne(n + 150, 0, N - 1)], pres = trace.axe[borne(n - 60, 0, N - 1)];
    const dx = loin[0] - pres[0], dz = loin[1] - pres[1], l = Math.hypot(dx, dz) || 1, cx = dx / l, cz = dz / l;
    const depart = 1 - doux(p / .05), recul = melange(.21, .27, depart), haut = melange(.115, .14, depart);
    const x = P.x - cx * recul, z = P.z - cz * recul, sy = P.y * exa() + .018;
    let y = P.y * exa() + haut;
    // La caméra monte tant qu'une bosse cache le skieur.
    for (let f = 0; f < .9; f += .1) y = Math.max(y, Math.min(P.y * exa() + .34, (parcelle.altitude(melange(x, P.x, f), melange(z, P.z, f)) * exa() + .03 * (1 - f) + .004 - sy * f) / (1 - f)));
    cadre.pos.set(x, y, z);
    const v = .26;
    cadre.vise.set(P.x + cx * v, melange(y - .04, parcelle.altitude(P.x + cx * v, P.z + cz * v) * exa() + .05, .3), P.z + cz * v);
  }

  return {
    avancer,
    aller(t) { vise = borne(t, 0, 1); },
    sauter(t) { p = vise = borne(t, 0, 1); avant = p * (N - 1); },
    diriger(x) { barreVisee = borne(x, -1, 1) * .045; },
    get progression() { return p; },
    get altitude() { return P.y || d.sommet.altitude / 1000; },
    profil: k => Array.from({ length: k }, (_, i) => { const a = trace.axe[Math.round(i / (k - 1) * (N - 1))]; return parcelle.altitude(a[0], a[1]); }),
    fermer() {
      monde.scene.remove(d.groupe); etat.parcelle = null; monde.definirAltitude(null);
      monde.terrain.material.uniforms.uParcelle.value.z = 0;
    },
  };
}
