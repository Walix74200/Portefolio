import '@fontsource-variable/jost/wght.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import './style.css';
import { profil, projets } from 'virtual:contenu';
import sommets from '../donnees/sommets-relief.json';
import { PISTES, css } from './couleurs.js';
import { monterParcours } from './parcours.js';

const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const metres = h => Math.round(h).toLocaleString('fr-FR') + ' m';
const borne = (v, a, b) => Math.max(a, Math.min(b, v));
const BASE = import.meta.env.BASE_URL;
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tactile = matchMedia('(hover: none)').matches;
const leger = tactile || innerWidth < 760 || (navigator.hardwareConcurrency || 8) < 5;
const petit = () => innerWidth < 860;
const DEMOS = import.meta.glob('./demos/*.js');

for (const s of sommets) s.nom = s.nom.replace("'", '’');
for (const p of projets) { p.lieu = sommets.find(s => s.id === p.sommet); p.couleur = PISTES[p.piste]; }
const lien = p => `${BASE}projet/${p.slug}/`;
const NIVEAUX = { verte: 'petit projet', bleue: 'projet de cours', rouge: 'grand projet', noire: 'projet majeur' };

// ---------- Contenu de la carte ----------
const [prenom, ...suite] = profil.nom.split(' ');
$('#nom').innerHTML = `<span>${esc(prenom)}</span><span>${esc(suite.join(' '))}</span>`;
$('#astuce').textContent = tactile ? 'Glissez le doigt pour déplacer le soleil, touchez la montagne pour la mesurer.' : 'Bougez la souris pour déplacer le soleil, cliquez sur la montagne pour la mesurer.';

$('#sommets').innerHTML = `
  <div class="colonne">
    <h2 id="t-sommets">Choisissez un sommet</h2>
    <p>Chaque projet se raconte en le descendant à ski.</p>
    <ul class="liste">${projets.map(p => `
      <li><a class="fiche" href="${lien(p)}" data-projet="${p.slug}" style="--piste:${p.couleur}">
        <span class="disque" aria-hidden="true"></span>
        <span class="fiche-lieu">${esc(p.lieu.nom)}, ${metres(p.lieu.altitude)}${p.brouillon ? ' · brouillon' : ''}</span>
        <strong>${esc(p.titre)}</strong>
        <span class="fiche-resume">${esc(p.resume)}</span>
        <span class="fiche-technos">${p.technos.map(esc).join(', ')}</span>
        <span class="partir">Descendre la piste</span>
      </a></li>`).join('')}</ul>
    <p class="info" id="info" role="status"></p>
    <ul class="legende" aria-label="Couleur des pistes">${Object.keys(NIVEAUX).map(n => `<li style="--piste:${PISTES[n]}"><span class="disque" aria-hidden="true"></span>${n}, ${NIVEAUX[n]}</li>`).join('')}</ul>
  </div>`;

const { contact } = profil;
$('#contact').innerHTML = `
  <div class="adresse">
    <h2 id="t-contact">${esc(contact.titre)}</h2>
    <p>${esc(contact.texte)}</p>
    <p class="liens"><a class="bouton" href="mailto:${esc(contact.mail)}">${esc(contact.mail)}</a>${contact.liens.map(l => `<a class="bouton clair" href="${esc(l.url)}" rel="noopener" target="_blank">${esc(l.nom)}</a>`).join('')}</p>
  </div>
  <footer>Relief réel de la Haute-Savoie, du Léman au Mont Blanc. Altitudes : IGN RGE ALTI (licence Etalab 2.0) et <a href="https://registry.opendata.aws/terrain-tiles/" rel="noopener" target="_blank">Terrain Tiles</a>.</footer>`;

// ---------- Repères des sommets ----------
const info = $('#info');
const INFO = `${projets.length > 1 ? `${projets.length} pistes ouvertes` : 'Une piste ouverte'}. Les autres sommets attendent mes prochains projets.`;
info.textContent = INFO;
const reperes = sommets.map(s => {
  const p = projets.find(x => x.sommet === s.id), b = document.createElement(p ? 'a' : 'button');
  b.className = `repere ${p ? 'ouvert' : 'ferme'}`;
  if (p) { b.href = lien(p); b.dataset.projet = p.slug; b.style.setProperty('--piste', p.couleur); } else b.type = 'button';
  b.innerHTML = p ? `<span class="fanion"><span class="disque" aria-hidden="true"></span><span>${esc(p.titre)}<small>${esc(s.nom)}</small></span></span><i></i>` : `<span class="nom-sommet">${esc(s.nom)}<small>${metres(s.altitude)}</small></span><i></i>`;
  $('#reperes').append(b);
  const r = { s, p, b, vu: true, largeur: 0 };
  const montrer = () => { survole = r; info.textContent = p ? `${s.nom} : ${p.titre}, piste ${p.piste}.` : `${s.nom}, ${metres(s.altitude)} (${s.massif}). Piste pas encore ouverte.`; if (p) prechauffer(p); };
  const oublier = () => { if (survole === r) { survole = null; info.textContent = INFO; } };
  b.addEventListener('pointerenter', montrer); b.addEventListener('focus', montrer);
  b.addEventListener('pointerleave', oublier); b.addEventListener('blur', oublier);
  if (!p) b.addEventListener('click', () => { montrer(); monde?.onde(...s.position); b.classList.remove('refus'); void b.offsetWidth; b.classList.add('refus'); });
  return r;
});
// Taille des drapeaux, avec l'allongement au survol : sert à les retourner près du bord droit et à les écarter.
const mesurerFanions = () => { for (const r of reperes) if (r.p) { const f = $('.fanion', r.b); r.largeur = f.offsetWidth + 16; r.hauteur = f.offsetHeight; } };
mesurerFanions(); document.fonts?.ready.then(mesurerFanions); addEventListener('resize', mesurerFanions);
for (const f of $$('.fiche')) {
  const r = reperes.find(x => x.p?.slug === f.dataset.projet);
  f.addEventListener('pointerenter', () => { survole = r; prechauffer(r.p); });
  f.addEventListener('pointerleave', () => { if (survole === r) survole = null; });
}

// ---------- État ----------
let monde = null, moteur = null, survole = null, ouvert = null, course = null, occupe = false, moment = 0;
const souris = { x: innerWidth * .25, y: innerHeight * .4, active: false, sur: false };
const altimetre = $('#altimetre');

addEventListener('pointermove', e => {
  Object.assign(souris, { x: e.clientX, y: e.clientY, active: true, sur: !e.target.closest?.('a, button, .barre, .colonne, .carton, .parcours, .hud, dialog') });
}, { passive: true });
addEventListener('touchmove', e => { const t = e.touches[0]; Object.assign(souris, { x: t.clientX, y: t.clientY, active: true }); }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { souris.sur = false; });

addEventListener('click', e => {
  const a = e.target.closest?.('a[data-projet]');
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); aller(a.dataset.projet); return; }
  if (e.target.closest?.('[data-retour]') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); ouvert ? aller(null) : scrollTo({ top: 0, behavior: calme ? 'auto' : 'smooth' }); return; }
  const ancre = e.target.closest?.('a[href^="#"]');
  if (ancre && ouvert) { e.preventDefault(); aller(null, ancre.getAttribute('href').slice(1)); return; }
  if (ancre) { const c = document.getElementById(ancre.getAttribute('href').slice(1)); if (c) { e.preventDefault(); c.scrollIntoView({ behavior: calme ? 'auto' : 'smooth' }); } return; }
  // Un clic sur la montagne envoie une onde de courbes de niveau.
  if (monde && !ouvert && !occupe && !e.target.closest?.('button, dialog, .colonne, .parcours')) {
    const t = monde.viser(e.clientX, e.clientY);
    if (t) { monde.onde(t.x, t.z); mesurer(t, e.clientX, e.clientY, 1800); }
  }
});

function prechauffer(p) { if (monde && moteur) moteur.preparer(monde, p.lieu, { base: BASE, leger }).catch(() => {}); }

let finMesure = 0;
function mesurer(t, x, y, duree = 0) {
  altimetre.hidden = !t;
  if (!t) return;
  altimetre.textContent = t.h < .3735 && t.z > 20 ? 'Lac Léman, 372 m' : metres(t.h * 1000);
  altimetre.style.transform = `translate(${Math.min(x + 18, innerWidth - 150)}px, ${y + 14}px)`;
  if (duree) finMesure = performance.now() + duree;
}

// ---------- Cadrages de la carte ----------
// Un par section : on glisse de l’un à l’autre en faisant défiler, et la journée avance.
const VUES = [
  { pos: [-4, 6.8, 56], vise: [-5.4, 6.1, 0], fov: 36, heure: 1, exa: 1.95, voile: .0075 },
  { pos: [9, 27, 61], vise: [4.5, -1.5, 6], fov: 44, heure: 1.9, exa: 1.7, voile: .006 },
  { pos: [-6, 9, 40], vise: [0, 3.5, -10], fov: 40, heure: 2.9, exa: 1.8, voile: .01 },
  { pos: [14, 5, 46], vise: [-4, 4.6, 4], fov: 40, heure: 4, exa: 1.8, voile: .009 },
];
const SECTIONS = ['accueil', 'sommets', 'parcours', 'contact'].map(i => document.getElementById(i));
function avancement() {
  const y = scrollY + innerHeight * .5, m = SECTIONS.map(s => s.offsetTop + Math.min(s.offsetHeight, innerHeight) * .5);
  for (let i = 0; i < m.length - 1; i++) if (y < m[i + 1]) return i + borne((y - m[i]) / (m[i + 1] - m[i]), 0, 1);
  return m.length - 1;
}
const mix = (a, b, t) => a + (b - a) * t, adoucir = t => t * t * (3 - 2 * t);

function cadrerCarte() {
  const s = moment = avancement(), i = Math.min(VUES.length - 2, s | 0), t = adoucir(s - i), a = VUES[i], b = VUES[i + 1], { cadre, etat } = monde;
  const nx = souris.x / innerWidth * 2 - 1, ny = souris.y / innerHeight * 2 - 1, etroit = innerWidth / innerHeight < 1;
  const g = calme ? 0 : 1, zone = 1 - Math.min(1, Math.abs(s - 1));
  cadre.pos.set(mix(a.pos[0], b.pos[0], t) + nx * 1.6 * g, mix(a.pos[1], b.pos[1], t) - ny * .5 * g, mix(a.pos[2], b.pos[2], t));
  cadre.vise.set(mix(a.vise[0], b.vise[0], t), mix(a.vise[1], b.vise[1], t), mix(a.vise[2], b.vise[2], t));
  cadre.fov = mix(a.fov, b.fov, t) * (etroit ? 1.25 + .6 * zone : 1 + (s < 1 ? 1 : zone) * borne(1.8 / (innerWidth / innerHeight) - 1, 0, .3));
  if (etroit) { cadre.vise.x -= 2 * zone; cadre.pos.x -= 6 * zone; }
  cadre.dx = petit() ? 0 : .15 * zone; cadre.dy = etroit ? -.14 * zone : 0;
  if (survole && zone > .5 && g) { cadre.vise.x = mix(cadre.vise.x, survole.s.position[0], .16); cadre.vise.z = mix(cadre.vise.z, survole.s.position[1], .16); cadre.fov *= .94; }
  etat.heure = mix(a.heure, b.heure, t) + (s < .5 ? nx * .28 : 0);
  etat.exa = mix(a.exa, b.exa, t); etat.voile = mix(a.voile, b.voile, t);
  etat.soleilX = souris.active ? nx * .95 : -.6; etat.soleilY = souris.active ? borne(.5 - ny * .5, 0, 1) : .5;
}

function placerReperes() {
  const visible = !ouvert && !occupe && moment < 1.55;
  document.body.classList.toggle('en-haut', !ouvert && moment < .45);
  $('#reperes').classList.toggle('la', visible);
  $('#reperes').classList.toggle('tous', moment > .55);
  if (!visible) return;
  tour = (tour + 1) % reperes.length;
  // Sur petit écran, un drapeau ne cache ni le nom ni la présentation : il apparaît dès qu'ils s'écartent.
  const textes = petit() ? ['#nom', '.intro'].map(t => $(t).getBoundingClientRect()) : [];
  const gene = y => textes.some(t => y - 80 < t.bottom - 12 && y - 26 > t.top + 4);
  const drapeaux = [];
  reperes.forEach((r, i) => {
    const [x, z] = r.s.position, h = monde.ensemble.altitude(x, z), q = monde.projeter(x, h, z);
    if (i === tour) r.b.classList.toggle('cache', monde.cache(x, h, z));
    // Un sommet à peine sorti de l'écran garde son drapeau au bord, entier.
    const bord = r.p ? borne(q.x, 6, innerWidth - 6) : q.x;
    r.b.style.transform = `translate(${bord.toFixed(1)}px, ${q.y.toFixed(1)}px)`;
    const montre = q.devant && q.x > -80 && q.x < innerWidth + 80 && !(r.p && gene(q.y));
    r.b.style.visibility = montre ? '' : 'hidden';
    r.b.classList.toggle('actif', survole === r);
    if (!r.p) return;
    const tourne = bord + r.largeur > innerWidth - 8;
    r.b.classList.toggle('tourne', tourne);
    if (montre) drapeaux.push({ r, y: q.y, gauche: tourne ? bord - r.largeur : bord });
  });
  // Deux drapeaux se chevauchent : celui de derrière prend un mât plus long, sauf s'il devait sortir de la carte.
  const pied = petit() ? 26 : 44, places = [];
  drapeaux.sort((a, b) => b.y - a.y).forEach((d, rang) => {
    const haut = d.r.hauteur; let bas = d.y - pied;
    for (const p of [...places].sort((a, b) => b.bas - a.bas)) {
      if (d.gauche < p.gauche + p.r.largeur && p.gauche < d.gauche + d.r.largeur && bas > p.bas - p.r.hauteur - 5 && bas - haut < p.bas + 5) bas = p.bas - p.r.hauteur - 6;
    }
    if (bas - haut < 66 || gene(bas + pied)) bas = d.y - pied;
    d.bas = bas; places.push(d);
    d.r.b.style.setProperty('--mat', `${Math.round(d.y - pied - bas)}px`);
    d.r.b.style.zIndex = 3 + drapeaux.length - rang;
  });
}
let tour = 0;

// ---------- Descente d’un projet ----------
const page = $('#projet');
function ecrireProjet(p) {
  const n = p.etapes.length, rang = projets.indexOf(p), apres = projets[(rang + 1) % projets.length];
  page.style.setProperty('--piste', p.couleur);
  page.innerHTML = `
    <header class="depart">
      <div>
        <p class="lieu"><span class="disque" aria-hidden="true"></span>${esc(p.lieu.nom)}, ${metres(p.lieu.altitude)} · piste ${p.piste}</p>
        <h1 tabindex="-1">${esc(p.titre)}</h1>
        <p class="resume">${esc(p.resume)}</p>
        <p class="technos">${esc(String(p.date))} · ${p.technos.map(esc).join(', ')}</p>
        <p class="consigne">${tactile ? 'Faites défiler pour descendre, glissez le doigt pour diriger le skieur.' : 'Faites défiler pour descendre. La souris dirige le skieur.'}</p>
      </div>
    </header>
    ${p.etapes.map((e, i) => `
    <section class="etape ${i % 2 ? 'droite' : 'gauche'}"><div class="carton">
      <span class="balise" aria-hidden="true">${n - i}</span><h2>${esc(e.titre)}</h2>${e.html}</div></section>`).join('')}
    <footer class="arrivee"><div class="carton">
      <h2>Bas de la piste</h2>
      <p class="liens">${p.liens.map(l => `<a class="bouton" href="${esc(l.url)}" rel="noopener" target="_blank">${esc(l.nom)}</a>`).join('')}
      ${apres !== p ? `<a class="bouton clair" href="${lien(apres)}" data-projet="${apres.slug}">Sommet suivant : ${esc(apres.titre)}</a>` : ''}
      <a class="bouton clair" href="${BASE}" data-retour>Remonter à la carte</a></p>
    </div></footer>
    <div class="hud" aria-hidden="true"><strong id="hud-altitude">${metres(p.lieu.altitude)}</strong><svg viewBox="0 0 200 60" preserveAspectRatio="none"><path/><path/></svg><i></i></div>`;
  for (const d of $$('[data-demo]', page)) DEMOS[`./demos/${d.dataset.demo}.js`]?.().then(m => m.default(d, { calme }));
}

function dessinerHud(c) {
  const h = c.profil(60), haut = h[0], bas = Math.min(...h), X = i => i / 59 * 200, Y = v => 56 - (v - bas) / (haut - bas) * 48;
  const l = h.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
  const [fond, trait] = $$('.hud path', page);
  fond.setAttribute('d', l + 'L200 60L0 60Z'); trait.setAttribute('d', l);
  return { h, Y };
}

let hud = null;
function cadrerDescente() {
  const max = document.documentElement.scrollHeight - innerHeight, t = max > 0 ? scrollY / max : 0;
  course.aller(t);
  course.diriger(souris.active ? souris.x / innerWidth * 2 - 1 : 0);
  const p = course.progression, { etat, cadre } = monde;
  etat.heure = mix(1, 2.75, p); etat.soleilX = mix(-.75, .7, p); etat.soleilY = mix(.6, .25, p);
  // Le skieur se décale du côté libre de l’écran.
  if (petit()) { cadre.dx = 0; cadre.dy = -.3 * (1 - adoucir(borne(p / .06, 0, 1))); } else {
    let cote = 1, proche = Infinity;
    for (const e of page.children) if (e.matches('.depart, .etape, .arrivee')) {
      const r = e.getBoundingClientRect(), d = Math.abs((r.top + r.bottom - innerHeight) / 2);
      if (d < proche) { proche = d; cote = e.matches('.droite') ? -1 : 1; }
    }
    cadre.dx = .21 * cote; cadre.dy = -.06;
  }
  $('#hud-altitude').textContent = metres(course.altitude * 1000);
  if (hud) { const i = p * 59, a = hud.h[i | 0], b = hud.h[Math.min(59, (i | 0) + 1)]; $('.hud i', page).style.cssText = `left:${p * 100}%;top:${hud.Y(mix(a, b, i % 1)) / 60 * 100}%`; }
}

let scrollCarte = 0;
const titrer = p => { document.title = p ? `${p.titre} · ${profil.nom}` : profil.nom; };
const attendre = ms => new Promise(f => setTimeout(f, ms));

async function aller(slug, ancre, { historique = true, direct = false } = {}) {
  const p = projets.find(x => x.slug === slug) ?? null;
  if (occupe || p === ouvert && !ancre) return;
  occupe = true;
  if (historique) history.pushState({ slug }, '', p ? lien(p) : BASE + (ancre ? '#' + ancre : ''));
  const rapide = direct || calme;
  if (!ouvert && p) scrollCarte = scrollY;
  document.body.classList.add('en-vol');
  mesurer(null);
  if (!rapide) await attendre(280);
  let d = null;
  if (p && monde) d = await moteur.preparer(monde, p.lieu, { base: BASE, leger }).catch(() => null);
  const ancienne = course; course = null; hud = null;
  ancienne?.fermer();
  ouvert = p; titrer(p);
  document.body.classList.toggle('en-projet', !!p);
  $('.marque').textContent = p ? 'Retour à la carte' : profil.nom;
  $('#carte').hidden = !!p; page.hidden = !p;
  if (p) { ecrireProjet(p); scrollTo({ top: 0, behavior: 'instant' }); }
  else {
    page.innerHTML = '';
    const c = ancre && document.getElementById(ancre);
    scrollTo({ top: c ? c.offsetTop : scrollCarte, behavior: 'instant' });
  }
  if (monde) {
    const { etat, vue, cadre } = monde;
    if (p && d) {
      course = moteur.lancer(monde, d, p.couleur); course.sauter(0); hud = dessinerHud(course);
      etat.exa = 1.25; etat.voile = .02; cadre.fov = innerWidth < innerHeight ? 52 : 42; vue.souplesse = 7;
      course.avancer(.016);
    } else { vue.souplesse = 3; cadrerCarte(); }
    if (rapide) { monde.u.uExa.value = etat.exa; if (course) course.avancer(.016); monde.sauter(); } else await monde.voler(p ? 3 : 2.4, !!p);
  }
  document.body.classList.remove('en-vol');
  occupe = false;
  if (p && !direct) $('h1', page).focus({ preventScroll: true });
}
addEventListener('popstate', () => aller(chemin(), location.hash.slice(1) || undefined, { historique: false }));
const chemin = () => location.pathname.slice(BASE.length).match(/^projet\/([^/]+)/)?.[1] ?? null;

// ---------- Images agrandies ----------
const loupe = $('#loupe');
page.addEventListener('click', e => {
  const i = e.target.closest('.agrandir')?.querySelector('img');
  if (i) { Object.assign($('img', loupe), { src: i.src, alt: i.alt }); loupe.showModal(); }
});
loupe.addEventListener('click', () => loupe.close());

// ---------- Ciel et couleurs ----------
const racine = document.documentElement.style;
const neige = $('#parcours');
/** Inutile de dessiner la montagne quand la page enneigée la recouvre. */
const recouverte = () => { if (ouvert || occupe) return false; const r = neige.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; };
function peindre(t, heure) {
  for (const n of ['cielHaut', 'cielMilieu', 'cielBas', 'soleil']) racine.setProperty('--' + n, css(t[n]));
  racine.setProperty('--nuit', borne((heure - 3) / .8, 0, 1).toFixed(3));
}

// ---------- Départ ----------
const parcours = monterParcours($('#parcours'), profil.parcours, { calme });
history.scrollRestoration = 'manual';
const demande = projets.find(p => p.slug === chemin());
if (demande) document.body.classList.add('en-vol');

(async () => {
  const etat = $('#chargement');
  try {
    if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL 2 indisponible');
    const [{ creerScene }, m] = await Promise.all([import('./scene.js'), import('./descente.js')]);
    moteur = m;
    monde = await creerScene($('#relief'), { base: BASE, leger, calme, progres: v => { etat.textContent = `Le relief arrive, ${Math.round(v * 100)} %`; } });
  } catch (e) {
    console.warn('Relief 3D non affiché :', e.message);
    monde = null;
    document.body.classList.add('sans-3d');
    peindre({ cielHaut: [.12, .5, .66], cielMilieu: [.56, .79, .81], cielBas: [.99, .92, .77], soleil: [1, .82, .34] }, 1);
  }
  etat.hidden = true;
  if (monde) {
    if (import.meta.env.DEV) window.monde = monde;
    monde.couleurs(peindre);
    parcours.profil(monde.ensemble.altitude);
    const ciel = $('.soleil'), nom = $('#nom'), regard = new monde.THREE.Vector3();
    let nomLigne = nom.lastElementChild.offsetHeight;
    addEventListener('resize', () => { nomLigne = nom.lastElementChild.offsetHeight; });
    monde.etat.avant.add(() => { if (course) cadrerDescente(); else if (!ouvert) cadrerCarte(); });
    monde.etat.avant.add(dt => course?.avancer(dt));
    monde.etat.apres.add(() => {
      const [L, H] = monde.taille, { x, y } = monde.lisse;
      let sx = x * .44;
      if (course) {
        // En descente, le soleil n’apparaît que si l’on skie vers lui.
        const c = monde.camera.getWorldDirection(regard), s = monde.u.uSoleil.value;
        const a = Math.atan2(c.x * s.z - c.z * s.x, c.x * s.x + c.z * s.z);
        sx = a * 1.05; ciel.style.opacity = Math.abs(a) < .9 ? 1 : 0;
      } else ciel.style.opacity = 1;
      // La nuit, la lune laisse la place au texte.
      const nuit = course ? 0 : monde.u.uLumieres.value;
      sx = mix(sx, petit() ? .3 : .26 + x * .16, nuit);
      ciel.style.transform = `translate(${(L * (.5 + sx)).toFixed(1)}px, ${(H * mix(.3 - y * .16 + Math.abs(x) * .14, petit() ? .15 : .27 - y * .08, nuit)).toFixed(1)}px)`;
      if (!ouvert && scrollY < H * 2) {
        // Le nom reste planté derrière les cimes, quelle que soit la forme de l’écran.
        const cime = monde.projeter(0, 4.55, -33.1).y, pied = (petit() ? .14 : .27) * nomLigne;
        nom.style.transform = `translateY(${(cime * Math.min(1, monde.u.uExa.value / 1.7 + .02) + pied - nom.offsetHeight - scrollY * .5).toFixed(1)}px)`;
      }
      placerReperes();
      const surMonde = souris.sur && !tactile && !ouvert && !occupe && (moment < 1.5 || moment > 2.6);
      const t = surMonde ? monde.viser(souris.x, souris.y) : null;
      if (performance.now() > finMesure || t) mesurer(t, souris.x, souris.y);
      monde.u.uNiveau.value = t && t.h > .3735 ? t.h : 0;
    });
    if (calme) monde.u.uExa.value = 1.8;
    if (demande) await aller(demande.slug, undefined, { historique: false, direct: true });
    else { cadrerCarte(); monde.sauter(); }
    let avant = performance.now();
    monde.rendu.setAnimationLoop(t => { const dt = Math.min(.05, Math.max(.001, (t - avant) / 1000)); avant = t; if (!recouverte()) monde.image(dt, t / 1000); });
    document.body.classList.add('pret');
    projets.slice(0, 1).forEach(p => setTimeout(() => prechauffer(p), 2500));
  } else {
    document.body.classList.add('pret');
    if (demande) await aller(demande.slug, undefined, { historique: false, direct: true });
  }
  if (!demande && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
