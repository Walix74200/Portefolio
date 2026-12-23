// Démo de Livraisons Pommd'api : poser des magasins, et voir la tournée la plus courte se recalculer.
const L = 640, H = 400, KM = .11, MAX = 10, DEPOT = { x: 320, y: 205 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM;
const km = v => v.toLocaleString('fr-FR', { maximumFractionDigits: 0 }) + ' km';

/** Le même calcul que dans l’application : tous les ordres possibles, sans jamais refaire deux fois le même. */
function meilleurOrdre(m) {
  const n = m.length, N = 1 << n;
  if (!n) return [];
  const cout = new Float64Array(N * n).fill(Infinity), avant = new Int8Array(N * n).fill(-1);
  for (let k = 0; k < n; k++) cout[(1 << k) * n + k] = dist(DEPOT, m[k]);
  for (let vus = 1; vus < N; vus++) for (let k = 0; k < n; k++) {
    const c = cout[vus * n + k];
    if (c === Infinity) continue;
    for (let j = 0; j < n; j++) if (!(vus & 1 << j)) {
      const q = (vus | 1 << j) * n + j, v = c + dist(m[k], m[j]);
      if (v < cout[q]) { cout[q] = v; avant[q] = k; }
    }
  }
  let fin = 0;
  for (let k = 1; k < n; k++) if (cout[(N - 1) * n + k] + dist(m[k], DEPOT) < cout[(N - 1) * n + fin] + dist(m[fin], DEPOT)) fin = k;
  const ordre = [];
  for (let vus = N - 1, k = fin; k >= 0;) { ordre.unshift(k); const p = avant[vus * n + k]; vus ^= 1 << k; k = p; }
  return ordre;
}
const longueur = (m, ordre) => { const t = [DEPOT, ...ordre.map(i => m[i]), DEPOT]; return t.slice(1).reduce((s, p, i) => s + dist(t[i], p), 0); };

export default function (hote, { calme }) {
  hote.className = 'demo';
  hote.innerHTML = `
    <svg viewBox="0 0 ${L} ${H}" role="application" aria-label="Carte : touchez pour poser un magasin, glissez pour le déplacer">
      <rect width="${L}" height="${H}" fill="#e6f0fa"/>
      <g fill="none" stroke="#c0d6ec" stroke-width="1.5">${[0, 1, 2, 3, 4].map(i => `<path d="M${95 - i * 22} ${120 + i * 6}c${20 + i * 10} ${-70 - i * 14} ${110 + i * 20} ${-80 - i * 12} ${150 + i * 34} ${-20 + i * 2}s${-40 + i * 4} ${100 + i * 22} ${-90 - i * 12} ${95 + i * 20}s${-78 - i * 26} ${-20 - i * 8} ${-60 - i * 22} ${-75 - i * 22}z"/><path d="M${470 - i * 20} ${300 + i * 4}c${8 + i * 6} ${-60 - i * 18} ${80 + i * 14} ${-85 - i * 14} ${120 + i * 28} ${-35 - i * 4}s${-10 + i * 6} ${85 + i * 22} ${-55 - i * 10} ${90 + i * 18}s${-70 - i * 24} ${-5 - i * 8} ${-65 - i * 18} ${-55 - i * 14}z"/>`).join('')}</g>
      <polyline class="naif" fill="none" stroke="#8aa6c8" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>
      <path class="route" fill="none" stroke="#d8292f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
      <g class="magasins"></g>
      <g transform="translate(${DEPOT.x} ${DEPOT.y})"><path d="M-17 13V-5L0-18 17-5v18z" fill="#12263f"/><path d="M-7 13V1H7v12z" fill="#ffd257"/></g>
      <g class="camion"><path d="M-14-8h17V8h-17z" fill="#fff" stroke="#12263f" stroke-width="2"/><path d="M3-4h7l5 6v6H3z" fill="#ffd257" stroke="#12263f" stroke-width="2" stroke-linejoin="round"/><circle cx="-8" cy="9" r="3.5" fill="#12263f"/><circle cx="8" cy="9" r="3.5" fill="#12263f"/></g>
    </svg>
    <div class="resultat empile" style="--lignes: 2"><p role="status"></p><div><button type="button" class="bouton clair" data-hasard>Au hasard</button><button type="button" class="bouton clair" data-vider>Vider</button></div></div>
    <p class="note">Distances à vol d’oiseau ici, par la route dans l’application. Touchez un magasin pour l’enlever.</p>`;
  const svg = hote.querySelector('svg'), route = hote.querySelector('.route'), camion = hote.querySelector('.camion'), texte = hote.querySelector('[role=status]');
  let m = [{ x: 118, y: 92 }, { x: 530, y: 120 }, { x: 205, y: 318 }, { x: 420, y: 70 }, { x: 545, y: 300 }, { x: 80, y: 235 }], pris = null, bouge = false, total = 0, le = 0;

  function dessiner() {
    const ordre = meilleurOrdre(m), pts = [DEPOT, ...ordre.map(i => m[i]), DEPOT];
    route.setAttribute('d', m.length ? 'M' + pts.map(p => `${p.x} ${p.y}`).join('L') : '');
    hote.querySelector('.naif').setAttribute('points', m.length > 1 ? [DEPOT, ...m, DEPOT].map(p => `${p.x},${p.y}`).join(' ') : '');
    hote.querySelector('.magasins').innerHTML = ordre.map((i, r) => `<g data-m="${i}" transform="translate(${m[i].x} ${m[i].y})"><circle r="22" fill="transparent"/><circle r="15" fill="#fff" stroke="#d8292f" stroke-width="4"/><text text-anchor="middle" dy="5.5">${r + 1}</text></g>`).join('');
    total = m.length ? route.getTotalLength() : 0;
    camion.style.display = m.length ? '' : 'none';
    const brut = longueur(m, m.map((_, i) => i)), mieux = longueur(m, ordre), gain = brut ? Math.round((1 - mieux / brut) * 100) : 0;
    texte.innerHTML = !m.length ? 'Touchez la carte pour poser un premier magasin.' : m.length < 3 ? `<strong>${km(mieux)}</strong> Ajoutez des magasins pour voir l’ordre changer.`
      : `<strong>${km(mieux)}</strong> ${gain > 0 ? `au lieu de ${km(brut)} dans l’ordre où ils ont été posés, soit ${gain} % de moins.` : "C'est déjà le meilleur ordre."}`;
  }
  const lieu = e => { const r = svg.getBoundingClientRect(); return { x: Math.max(20, Math.min(L - 20, (e.clientX - r.left) / r.width * L)), y: Math.max(20, Math.min(H - 20, (e.clientY - r.top) / r.height * H)) }; };
  svg.addEventListener('pointerdown', e => { const g = e.target.closest('[data-m]'); pris = g ? +g.dataset.m : -1; bouge = false; pris >= 0 && svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => { if (pris === null || pris < 0) return; const p = lieu(e); if (!bouge && Math.hypot(p.x - m[pris].x, p.y - m[pris].y) < 9) return; bouge = true; m[pris] = p; dessiner(); });
  svg.addEventListener('pointerup', e => {
    if (pris === null) return;
    if (pris < 0) { if (m.length < MAX) m.push(lieu(e)); else { texte.textContent = `${MAX} magasins au maximum dans cette démo. L'application va jusqu'à 14 en calcul exact.`; pris = null; return; } }
    else if (!bouge) m.splice(pris, 1);
    pris = null; dessiner();
  });
  svg.addEventListener('pointercancel', () => { pris = null; });
  hote.querySelector('[data-vider]').addEventListener('click', () => { m = []; dessiner(); });
  hote.querySelector('[data-hasard]').addEventListener('click', () => { m = Array.from({ length: 8 }, () => ({ x: 40 + Math.random() * (L - 80), y: 36 + Math.random() * (H - 72) })).filter(p => Math.hypot(p.x - DEPOT.x, p.y - DEPOT.y) > 45); dessiner(); });
  dessiner();

  let avant = 0;
  requestAnimationFrame(function rouler(t) {
    if (!hote.isConnected) return;
    const dt = Math.min(50, t - avant); avant = t;
    if (total) {
      if (!calme) le = (le + dt * .11) % total;
      const p = route.getPointAtLength(le), q = route.getPointAtLength(Math.min(total, le + 2));
      camion.setAttribute('transform', `translate(${p.x} ${p.y - 6}) scale(${q.x < p.x - .01 ? -1 : 1} 1)`);
    }
    requestAnimationFrame(rouler);
  });
}
