// Démo du solveur de sudoku : les deux méthodes remplissent la même grille, au même rythme.
const GRILLES = [
  ['difficile', '5.7.....8..6.4...7.937........3.7.5..3..2......2..18.........1.1..4...9.9.4..3...'],
  ['facile', '5...634.....7.....1...5.83.....18..7..69......43...9...............7..2.32.64.5..'],
  ['moyenne', '..7.....34...6..12.....37..1.8.57.......8..6......21...........6...459....9....87'],
  ['difficile', '...9.1..69...56...1.6.7.5...7.8..3..82.....5...1..5......7.418.63....2...........'],
  ['moyenne', '1..7.8..6.45...2.......1.9...439............8.3.1..........9.7..9...6..5.5.27....'],
  ['facile', '...8.....86....95.3.9..24.8.....132.6.......52...................19.3.4...2..4.3.'],
];
const GROUPES = Array.from({ length: 81 }, (_, c) => [c / 9 | 0, 9 + c % 9, 18 + (c / 27 | 0) * 3 + (c % 9 / 3 | 0)]);
const CHIFFRES = Array.from({ length: 512 }, (_, bits) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => bits >> n - 1 & 1));
const nombre = n => n.toLocaleString('fr-FR');

/** Le même calcul que dans le projet : donne case + 1 pour un essai, et le même nombre en négatif pour un retour en arrière. */
function* etapes(g, optimisee) {
  const pris = new Array(27).fill(0), pile = [];
  const basculer = (c, n) => { for (const k of GROUPES[c]) pris[k] ^= 1 << n - 1; };
  g.forEach((n, c) => n && basculer(c, n));
  const choisir = () => {
    let choix = null;
    for (let c = 0; c < 81; c++) if (!g[c]) {
      const [l, k, b] = GROUPES[c], reste = CHIFFRES[511 & ~(pris[l] | pris[k] | pris[b])];
      if (!choix || reste.length < choix.reste.length) choix = { c, reste, i: 0 };
      if (!optimisee || choix.reste.length < 2) break;
    }
    return choix;
  };
  for (let choix; choix = choisir();) {
    pile.push(choix);
    for (;;) {
      const p = pile.at(-1);
      if (!p) return;
      if (g[p.c]) { basculer(p.c, g[p.c]); g[p.c] = 0; yield -p.c - 1; }
      if (p.i < p.reste.length) { g[p.c] = p.reste[p.i++]; basculer(p.c, g[p.c]); yield p.c + 1; break; }
      pile.pop();
    }
  }
}

const plateau = nom => `
  <div class="voie">
    <svg viewBox="-1 -1 182 182" role="img" aria-label="Grille remplie par la méthode ${nom.toLowerCase()}">
      ${GROUPES.map((_, c) => `<g transform="translate(${c % 9 * 20} ${(c / 9 | 0) * 20})"><rect width="20" height="20"/><text x="10" y="14.6" text-anchor="middle"></text></g>`).join('')}
      <path d="M0 0H180V180H0ZM60 0V180M120 0V180M0 60H180M0 120H180"/>
    </svg>
    <p><b>${nom}</b><span></span></p>
  </div>`;

export default function (hote, { calme }) {
  hote.className = 'demo';
  hote.innerHTML = `
    <div class="course">${plateau('Classique')}${plateau('Optimisée')}</div>
    <div class="resultat"><p role="status"></p><div><button type="button" class="bouton" data-depart></button><button type="button" class="bouton clair" data-autre>Autre grille</button></div></div>
    <label class="note vitesse">Vitesse <input type="range" min="0" max="3.3" step=".1" value="1.6"></label>`;
  const voies = [...hote.querySelectorAll('.voie')].map((v, i) => ({ optimisee: i === 1, cases: [...v.querySelectorAll('g')], texte: v.querySelector('p span') }));
  const bouton = hote.querySelector('[data-depart]'), texte = hote.querySelector('[role=status]'), vitesse = hote.querySelector('input');
  let choix = 0, marche = false, avant = 0, reste = 0, elan = 1;

  function preparer() {
    const [niveau, signes] = GRILLES[choix];
    for (const v of voies) {
      v.g = [...signes].map(s => +s || 0); v.pas = etapes(v.g, v.optimisee); v.essais = v.dernier = 0; v.fini = false;
      v.cases.forEach((c, i) => { c.lastElementChild.textContent = v.g[i] || ''; c.setAttribute('class', v.g[i] ? 'indice' : ''); });
      v.texte.textContent = '0 essai';
    }
    marche = false; reste = 0; elan = 1; bouton.textContent = 'Départ';
    texte.innerHTML = `<strong>Grille ${niveau}</strong> Les deux méthodes écrivent au même rythme. Laquelle finit la première ?`;
  }
  function dessiner(v) {
    v.cases.forEach((c, i) => {
      if (c.classList.contains('indice')) return;
      c.lastElementChild.textContent = v.g[i] || '';
      c.setAttribute('class', !v.fini && i === Math.abs(v.dernier) - 1 ? (v.dernier > 0 ? 'essai' : 'retour') : '');
    });
    v.cases[0].parentNode.classList.toggle('finie', v.fini);
    v.texte.textContent = `${nombre(v.essais)} essai${v.essais > 1 ? 's' : ''}`;
  }
  function image(t) {
    if (!marche || !hote.isConnected) return;
    const dt = Math.min(50, t - avant), limite = performance.now() + 9; avant = t;
    // Dès que la première a fini, on accélère pour ne pas attendre l'autre trop longtemps.
    if (voies.some(v => v.fini)) elan = Math.min(5000, elan * 2 ** (dt / 450));
    reste = calme ? 1e6 : reste + 10 ** vitesse.value * elan * dt / 1000;
    while (reste >= 1 && voies.some(v => !v.fini) && performance.now() < limite) {
      reste--;
      for (const v of voies) if (!v.fini) { const { value, done } = v.pas.next(); if (done) v.fini = true; else { v.dernier = value; if (value > 0) v.essais++; } }
    }
    reste = Math.min(reste, 2000);
    const fini = voies.every(v => v.fini);
    if (!calme || fini) voies.forEach(dessiner);
    if (!fini) return void requestAnimationFrame(image);
    marche = false; bouton.textContent = 'Recommencer';
    const [a, b] = voies.map(v => v.essais);
    texte.innerHTML = `<strong>${nombre(Math.round(a / b))} fois moins d’essais</strong> La même solution en ${nombre(b)} essais au lieu de ${nombre(a)}.`;
  }
  bouton.addEventListener('click', () => {
    if (voies.every(v => v.fini)) preparer();
    marche = !marche; bouton.textContent = marche ? 'Pause' : 'Reprendre';
    if (marche) { avant = performance.now(); requestAnimationFrame(image); }
  });
  hote.querySelector('[data-autre]').addEventListener('click', () => { choix = (choix + 1) % GRILLES.length; preparer(); voies.forEach(dessiner); });
  preparer();
}
