// Démo de la ferme urbaine : les mêmes plantes, les mêmes capteurs simulés et les mêmes règles que dans le projet.
const FEUILLES = {
  ronde: 'M0 0C-9-3-10-15 0-21 10-15 9-3 0 0Z',
  fine: 'M0 0C-5-5-5-17 0-25 5-17 5-5 0 0Z',
  large: 'M0 0C-15-4-16-22 0-33 16-22 15-4 0 0Z',
  plume: 'M0 0V-34M0-8L-6-13M0-8L6-13M0-13L-8-19M0-13L8-19M0-18L-8-25M0-18L8-25M0-23L-6-30M0-23L6-30M0-28L-3-33M0-28L3-33',
};
// Chaque feuille : hauteur sur la tige, angle, taille. Chaque fruit : position, taille.
const paires = (n, bas, haut, angle, taille) => Array.from({ length: n }, (_, i) => {
  const t = n > 1 ? i / (n - 1) : 0, h = bas + (haut - bas) * t, a = angle * (1 - .45 * t), g = taille * (1 - .35 * t);
  return [[h, -a, g], [h - 3, a, g]];
}).flat();
const ESPECES = {
  Tomate: { tige: 74, feuille: 'fine', feuilles: [...paires(4, 16, 66, 78, 1.05), [74, 0, .8]], fruits: 'tomate', ou: [[-13, 30, 7], [13, 43, 6.5], [-9, 57, 5.5]] },
  Salade: { tige: 0, feuille: 'large', feuilles: [[2, -74, 1.15], [2, 74, 1.15], [2, -48, 1.3], [2, 48, 1.3], [2, -22, 1.35], [2, 22, 1.35], [2, 0, 1.2]] },
  Carotte: { tige: 0, feuille: 'plume', feuilles: [[6, -52, 1.35], [6, 52, 1.35], [6, -27, 1.75], [6, 27, 1.75], [6, 0, 1.95]], fruits: 'carotte', ou: [[0, 1, 9]] },
  Basilic: { tige: 46, feuille: 'ronde', feuilles: [...paires(4, 10, 42, 76, 1.35), [46, -18, 1], [46, 18, 1]] },
  Menthe: { tige: 66, feuille: 'fine', feuilles: [...paires(6, 8, 62, 72, .8), [66, 0, .7]] },
  Aubergine: { tige: 62, feuille: 'large', feuilles: [...paires(3, 20, 56, 80, 1.05), [62, 0, .75]], fruits: 'aubergine', ou: [[-13, 38, 6.5], [15, 30, 7.5]] },
};

function plante(nom) {
  const e = ESPECES[nom] || ESPECES.Basilic;
  const fruit = ([x, y, r]) => e.fruits === 'aubergine'
    ? `<path d="M${x} ${-y}c${r * .5} 0 ${r} ${r} ${r * .9} ${r * 2} 0 ${r * 1.3} ${-r * 1.8} ${r * 1.3} ${-r * 1.8} 0C${x - r} ${-y + r} ${x - r * .5} ${-y} ${x} ${-y}z"/>`
    : `<ellipse cx="${x}" cy="${-y}" rx="${r}" ry="${e.fruits === 'carotte' ? r * .7 : r}"/>`;
  return `<svg class="plante" viewBox="-50 -104 100 138" aria-hidden="true">
    ${e.tige ? `<path class="tige" d="M0 2V${-e.tige}"/>` : ''}
    ${e.fruits === 'carotte' ? `<g class="fruits carotte">${e.ou.map(fruit).join('')}</g>` : ''}
    <g class="feuilles ${e.feuille}">${e.feuilles.map(([h, a, t]) => `<g transform="translate(0 ${-h})"><path style="--a:${a}deg;--c:${a ? Math.sign(a) : .4};--t:${t}" d="${FEUILLES[e.feuille]}"/></g>`).join('')}</g>
    ${e.fruits && e.fruits !== 'carotte' ? `<g class="fruits ${e.fruits}">${e.ou.map(fruit).join('')}</g>` : ''}
    <path class="pot" d="M-25 0h50l-5 32h-40z"/><path class="bord" d="M-28-2h56v8h-56z"/>
  </svg>`;
}

const NOMS = Object.keys(ESPECES), PAS = 5, SILENCE = 30; // une mesure toutes les 5 s, muet après 30 s
//             champ, alerte, critique, retour, sens
const SEUILS = { 'Trop chaud': ['t', 35, 40, 34, 1], 'Trop sec': ['h', 30, 20, 32, -1] };
const nombre = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** Le détecteur du projet : lit une mesure, ouvre, aggrave ou ferme les incidents de son capteur. */
export function lire(incidents, m) {
  const ouvert = type => incidents.find(a => a.n === m.n && a.type === type && a.fin == null);
  const muet = ouvert('Capteur muet'); if (muet) muet.fin = m.date;
  for (const [type, [champ, alerte, critique, retour, sens]] of Object.entries(SEUILS)) {
    const v = m[champ], a = ouvert(type), grave = v * sens > critique * sens ? 'critique' : v * sens > alerte * sens ? 'alerte' : null;
    if (!a) { if (grave) incidents.push({ n: m.n, type, debut: m.date, fin: null, pire: v, grave }); }
    else if (v * sens <= retour * sens) a.fin = m.date;
    else if (v * sens > a.pire * sens) { a.pire = v; a.grave = grave; }
  }
}

export default function (hote, { calme }) {
  hote.className = 'demo';
  hote.innerHTML = `
    <div class="serre">${NOMS.map(nom => `<button type="button">${plante(nom)}<b>${nom}</b><span></span><em></em></button>`).join('')}</div>
    <div class="reglages">
      <p><b></b></p><div><button type="button" data-r="eau">Eau</button><button type="button" data-r="froid">Clim</button><button type="button" data-r="capteur">Capteur</button></div>
      <p>Toute la ferme</p><div><button type="button" data-r="serveur">Serveur</button></div>
    </div>
    <div class="resultat empile"><p role="status"></p><ol></ol></div>
    <p class="note">Simulation dans votre navigateur, douze fois plus vite que la vraie.</p>`;
  const $ = s => hote.querySelector(s), tuiles = [...hote.querySelectorAll('.serre button')], boutons = [...hote.querySelectorAll('[data-r]')];
  const plantes = NOMS.map(() => ({ t: 22 + gauss(), h: 65 + 2 * gauss(), eau: true, froid: true, capteur: true, vu: 0, lu: null }));
  let incidents = [], attente = [], serveur = true, date = 0, choisie = 0, touche = false, visible = false, avant = 0;

  function avancer() {
    date += PAS;
    plantes.forEach((p, n) => {
      p.t += ((p.froid ? 22 : 46) - p.t) * .15 + gauss() * .25;
      p.h = Math.min(100, Math.max(0, p.h + ((p.eau ? 65 : 8) - p.h) * .15 + gauss() * .8));
      if (p.capteur) attente.push({ n, date, t: p.t, h: p.h });
    });
    if (serveur) {
      for (const m of attente) { lire(incidents, m); plantes[m.n].lu = m; plantes[m.n].vu = date; }
      attente = [];
      plantes.forEach((p, n) => {
        if (date - p.vu > SILENCE && !incidents.some(a => a.n === n && a.type === 'Capteur muet' && a.fin == null)) incidents.push({ n, type: 'Capteur muet', debut: p.vu, fin: null, grave: 'alerte' });
      });
      const finis = incidents.filter(a => a.fin != null); if (finis.length > 12) incidents = incidents.filter(a => a.fin == null || finis.indexOf(a) > finis.length - 13);
    }
    dessiner();
  }

  function dessiner() {
    const ouverts = incidents.filter(a => a.fin == null);
    plantes.forEach((p, n) => {
      const siens = ouverts.filter(a => a.n === n), pire = siens.find(a => a.grave === 'critique') || siens[0], [valeurs, etat] = [tuiles[n].children[2], tuiles[n].children[3]];
      tuiles[n].style.setProperty('--soif', Math.min(1, Math.max(0, (45 - p.h) / 35)).toFixed(2));
      tuiles[n].setAttribute('aria-pressed', n === choisie);
      valeurs.textContent = p.lu ? `${nombre(p.lu.t)} °C, ${nombre(p.lu.h)} %` : '…';
      etat.className = !serveur ? '' : pire ? pire.grave : 'normal'; etat.textContent = !serveur ? 'Inconnu' : !pire ? 'Normal' : pire.type === 'Capteur muet' ? 'Muet' : pire.type;
    });
    const p = plantes[choisie];
    $('.reglages b').textContent = NOMS[choisie];
    boutons.forEach(b => { const r = b.dataset.r; b.setAttribute('aria-pressed', r === 'serveur' ? serveur : p[r]); });
    const [titre, texte] = !serveur ? [`${nombre(attente.length)} mesures en attente`, 'Les capteurs gardent tout, puis renverront dans l’ordre.']
      : ouverts.length ? [`${ouverts.length} incident${ouverts.length > 1 ? 's' : ''} en cours`, 'Rétablissez ce que vous avez coupé : l’incident se fermera tout seul.']
      : touche ? ['Tout va bien', 'Aucun incident en cours.'] : ['Tout va bien', 'Choisissez une plante, puis coupez-lui l’eau.'];
    if ($('[role=status]').dataset.titre !== titre + texte) { $('[role=status]').innerHTML = `<strong>${titre}</strong> ${texte}`; $('[role=status]').dataset.titre = titre + texte; }
    $('ol').innerHTML = [...ouverts].reverse().concat(incidents.filter(a => a.fin != null).reverse()).slice(0, 3).map(a => `<li class="${a.fin == null ? a.grave : 'fini'}"><b>${NOMS[a.n]}</b> ${a.type.toLowerCase()}${a.pire == null ? '' : `, ${nombre(a.pire)} ${a.type === 'Trop sec' ? '%' : '°C'}<i>au pire</i>`}<span>${a.fin == null ? 'depuis' : 'a duré'} ${(a.fin ?? date) - a.debut} s</span></li>`).join('');
  }

  tuiles.forEach((t, n) => t.addEventListener('click', () => { choisie = n; dessiner(); }));
  boutons.forEach(b => b.addEventListener('click', () => {
    const r = b.dataset.r; touche = true;
    if (r === 'serveur') serveur = !serveur; else plantes[choisie][r] = !plantes[choisie][r];
    dessiner();
  }));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hote);
  for (let i = 0; i < 3; i++) avancer();
  setInterval(() => { if (visible && !document.hidden) avancer(); }, 1000 * PAS / 12);
}
