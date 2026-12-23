// La montagne : rendu, lumière, caméra, courbes de niveau sous la souris.
import * as THREE from 'three';
import { CAP, DOMAINE } from './carte.js';
import { NOMS, css, palette } from './couleurs.js';
import { chargerEnsemble, creerBruit } from './relief.js';
import { FRAG_OMBRE, FRAG_TERRAIN, VERT_PLEIN, VERT_TERRAIN } from './shaders.js';

THREE.ColorManagement.enabled = false;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const melange = (a, b, t) => a + (b - a) * t;
export const doux = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t));
/** Rattrapage progressif, identique quelle que soit la fréquence d'affichage. */
export const suivre = (a, b, vitesse, dt) => melange(a, b, 1 - Math.exp(-vitesse * dt));

export async function creerScene(toile, { base, leger, calme, progres }) {
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  rendu.outputColorSpace = THREE.LinearSRGBColorSpace;
  rendu.setClearColor(0, 0);
  let finesse = Math.min(devicePixelRatio, leger ? 1.5 : 2);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .5, 220);
  const bruit = creerBruit();
  const ensemble = await chargerEnsemble(`${base}relief/ensemble.bin`, leger ? 3 : 2, progres);

  // Valeurs partagées par toutes les matières.
  const u = {
    uSoleil: { value: V(0, 1, 0) }, uExa: { value: 0 }, uVoile: { value: .011 }, uTemps: { value: 0 }, tBruit: { value: bruit.texture },
    uCap: { value: new THREE.Vector2(Math.sin(CAP), Math.cos(CAP)) }, trait: { value: new THREE.Color('#d8292f') }, uLumieres: { value: 0 },
    uNiveau: { value: 0 }, uOnde: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  for (const n of NOMS) u[n] = { value: new THREE.Color() };

  const cible = (w, h) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  const plein = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scenePlein = new THREE.Scene(), camPlein = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  plein.frustumCulled = false; scenePlein.add(plein);
  const ombreLoin = cible(DOMAINE.nx / 2, DOMAINE.nz / 2);
  const taille = new THREE.Vector2(DOMAINE.largeur, DOMAINE.longueur);
  const matiereOmbre = (tAltitude, uTaille, centre, local, portee) => new THREE.ShaderMaterial({
    vertexShader: VERT_PLEIN, fragmentShader: FRAG_OMBRE, depthTest: false, depthWrite: false,
    uniforms: { ...u, tAltitude: { value: tAltitude }, tOmbreLoin: { value: local ? ombreLoin.texture : null }, uTaille: { value: uTaille }, uTailleLoin: { value: taille }, uCentre: { value: centre }, uPortee: { value: portee }, uLocal: { value: local } },
  });
  const ombreEnsemble = matiereOmbre(ensemble.tAltitude, taille, new THREE.Vector2(), false, 34);
  const ombrer = (matiere, sortie) => { plein.material = matiere; rendu.setRenderTarget(sortie); rendu.render(scenePlein, camPlein); rendu.setRenderTarget(null); };

  const matiereTerrain = (tPente, tOmbre, options = {}) => new THREE.ShaderMaterial({
    vertexShader: VERT_TERRAIN, fragmentShader: FRAG_TERRAIN, transparent: true, premultipliedAlpha: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...u, tPente: { value: tPente }, tOmbre: { value: tOmbre }, uParcelle: { value: V(0, 0, 0) }, uDemi: { value: new THREE.Vector2() }, uDetail: { value: 0 }, ...options },
  });
  const terrain = new THREE.Mesh(ensemble.geometrie, matiereTerrain(ensemble.tPente, ombreLoin.texture, { uDemi: { value: taille.clone().multiplyScalar(.5) } }));
  terrain.frustumCulled = false;
  scene.add(terrain);

  // ---------- Caméra : un cadrage visé, rejoint en douceur ----------
  const cadre = { pos: V(0, 9, 58), vise: V(0, 3, 0), fov: 38, dx: 0, dy: 0 };
  const vue = { pos: cadre.pos.clone(), vise: cadre.vise.clone(), fov: 38, dx: 0, dy: 0, souplesse: 3 };
  let L = 1, H = 1;
  function dimensionner() {
    L = innerWidth; H = toile.clientHeight || innerHeight;
    rendu.setPixelRatio(finesse); rendu.setSize(L, H, false);
    camera.aspect = L / H;
  }
  addEventListener('resize', dimensionner); dimensionner();

  const etat = { heure: 1, soleilX: -.55, soleilY: .5, exa: 1.75, voile: .011, parcelle: null, pointeur: null, avant: new Set(), apres: new Set() };
  const lisse = { heure: 0, x: -.95, y: .2 };
  const teintes = {};
  let altitude = ensemble.altitude, dernierSoleil = V(0, 0, 0), derniereExa = -1, derniereHeure = -1, surCouleurs = () => {};

  /** Point du relief sous un pixel de l'écran. */
  const rayon = new THREE.Raycaster(), coin = new THREE.Vector2();
  function viser(px, py) {
    coin.set(px / L * 2 - 1, 1 - py / H * 2);
    rayon.setFromCamera(coin, camera);
    const { origin: o, direction: d } = rayon.ray, exa = u.uExa.value;
    for (let t = camera.near, pas = .05; t < 120;) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, e = y - altitude(x, z) * exa;
      if (e < 0) {
        let a = t - pas, b = t;
        for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (o.y + d.y * m < altitude(o.x + d.x * m, o.z + d.z * m) * exa) b = m; else a = m; }
        const X = o.x + d.x * b, Z = o.z + d.z * b;
        if (Math.abs(X) > DOMAINE.largeur / 2 || Math.abs(Z) > DOMAINE.longueur / 2) return null;
        return { x: X, z: Z, h: altitude(X, Z) };
      }
      if (d.y > 0 && y > 9) return null;
      t += pas = Math.max(.04, Math.min(e * .55, 1.4));
    }
    return null;
  }

  const p3 = V(0, 0, 0);
  /** Position à l'écran d'un point du monde (x, altitude vraie, z). */
  function projeter(x, h, z) {
    p3.set(x, h * u.uExa.value, z).project(camera);
    return { x: (p3.x + 1) / 2 * L, y: (1 - p3.y) / 2 * H, devant: p3.z < 1 };
  }
  /** Vrai si le relief cache ce point à la caméra. */
  function cache(x, h, z) {
    const c = camera.position, y = h * u.uExa.value + .12;
    for (let i = 1; i < 46; i++) {
      const t = i / 48, X = melange(c.x, x, t), Z = melange(c.z, z, t);
      if (Math.abs(X) < DOMAINE.largeur / 2 && Math.abs(Z) < DOMAINE.longueur / 2 && ensemble.altitude(X, Z) * u.uExa.value > melange(c.y, y, t)) return true;
    }
    return false;
  }

  function onde(x, z) { etat.onde = { x, z, t: 0 }; }

  // Si l'ordinateur peine, on réduit la finesse plutôt que la fluidité.
  let lent = 0, compte = 0;
  function mesurer(dt) {
    if (dt > .2 || document.hidden) return;
    compte++; if (dt > .027) lent++;
    if (compte < 70) return;
    if (lent > 38 && finesse > .8) { finesse = Math.max(.8, finesse * .8); dimensionner(); }
    compte = lent = 0;
  }

  function image(dt, temps) {
    mesurer(dt);
    u.uTemps.value = calme ? 0 : temps;
    lisse.heure = suivre(lisse.heure, etat.heure, 2.2, dt);
    lisse.x = suivre(lisse.x, etat.soleilX, 3.2, dt);
    lisse.y = suivre(lisse.y, etat.soleilY, 3.2, dt);
    u.uExa.value = suivre(u.uExa.value, etat.exa, etat.vitesseExa ?? 1.5, dt);
    u.uVoile.value = suivre(u.uVoile.value, etat.voile, 2, dt);
    const nuit = doux((lisse.heure - 3.1) / .9);
    u.uLumieres.value = nuit;

    if (Math.abs(lisse.heure - derniereHeure) > .002) {
      derniereHeure = lisse.heure;
      palette(lisse.heure, teintes);
      for (const n of NOMS) u[n].value.setRGB(...teintes[n]);
      surCouleurs(teintes, lisse.heure);
    }
    const azimut = lisse.x * 1.28, elevation = .2 + (1 - Math.abs(lisse.x) * .75) * .34 + lisse.y * .3;
    u.uSoleil.value.set(Math.sin(azimut) * Math.cos(elevation), Math.sin(elevation), -Math.cos(azimut) * Math.cos(elevation));
    const parcelle = etat.parcelle;
    if (u.uSoleil.value.distanceTo(dernierSoleil) > .0025 || Math.abs(u.uExa.value - derniereExa) > .004 || parcelle?.neuve) {
      dernierSoleil.copy(u.uSoleil.value); derniereExa = u.uExa.value;
      ombrer(ombreEnsemble, ombreLoin);
      if (parcelle) { parcelle.neuve = false; ombrer(parcelle.matiereOmbre, parcelle.ombre); }
    }

    if (etat.onde) {
      etat.onde.t += dt;
      const { x, z, t } = etat.onde;
      u.uOnde.value.set(x, z, 26 * (1 - Math.exp(-t * 1.5)) * (etat.onde.echelle ?? 1), Math.max(0, 1 - t / 2.4));
      if (t > 2.4) etat.onde = null;
    }

    for (const f of etat.avant) f(dt, temps);
    const k = vue.souplesse;
    if (etat.vol) etat.vol(dt);
    else for (const c of ['x', 'y', 'z']) { vue.pos[c] = suivre(vue.pos[c], cadre.pos[c], k, dt); vue.vise[c] = suivre(vue.vise[c], cadre.vise[c], k, dt); }
    vue.fov = suivre(vue.fov, cadre.fov, 3, dt); vue.dx = suivre(vue.dx, cadre.dx, 2.6, dt); vue.dy = suivre(vue.dy, cadre.dy, 2.6, dt);
    camera.position.copy(vue.pos);
    camera.fov = vue.fov;
    const hauteur = vue.pos.y - altitude(vue.pos.x, vue.pos.z) * u.uExa.value;
    camera.near = Math.max(.012, Math.min(.6, hauteur * .12));
    camera.lookAt(vue.vise);
    if (Math.abs(vue.dx) + Math.abs(vue.dy) > .001) camera.setViewOffset(L, H, -vue.dx * L, -vue.dy * H, L, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    rendu.render(scene, camera);
    for (const f of etat.apres) f(dt, temps);
  }

  /** Vol d'un cadrage à l'autre. L'approche ralentit à mesure que la cible grossit. */
  function voler(duree, approche) {
    const A = { pos: vue.pos.clone(), vise: vue.vise.clone() };
    let t = 0;
    return new Promise(fini => {
      etat.vol = dt => {
        t = Math.min(1, t + dt / duree);
        const e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, F = 5.2;
        const part = v => approche ? (1 - Math.exp(-F * v)) / (1 - Math.exp(-F)) : (Math.exp(F * v) - 1) / (Math.exp(F) - 1);
        const a = part(e), b = part(Math.min(1, approche ? e * 1.25 : e * 1.08));
        vue.pos.lerpVectors(A.pos, cadre.pos, a); vue.vise.lerpVectors(A.vise, cadre.vise, b);
        vue.pos.y = Math.max(vue.pos.y + Math.sin(Math.PI * a) * 2.2, altitude(vue.pos.x, vue.pos.z) * u.uExa.value + .06);
        if (t === 1) { etat.vol = null; fini(); }
      };
    });
  }

  return {
    THREE, scene, voler, camera, rendu, u, etat, cadre, vue, lisse, ensemble, bruit, terrain, viser, projeter, cache, onde, image, cible, matiereOmbre, matiereTerrain, css,
    couleurs: f => { surCouleurs = f; derniereHeure = -1; },
    definirAltitude: f => { altitude = f ?? ensemble.altitude; },
    get taille() { return [L, H]; },
    sauter() { vue.pos.copy(cadre.pos); vue.vise.copy(cadre.vise); vue.fov = cadre.fov; vue.dx = cadre.dx; vue.dy = cadre.dy; },
  };
}
