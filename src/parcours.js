// Le parcours, posé sur le vrai profil du terrain entre Thonon et le Mont Blanc, et la neige où l’on laisse sa trace.
import { versDomaine } from './carte.js';

const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const THONON = versDomaine(6.4795, 46.3745), MONT_BLANC = versDomaine(6.8652, 45.8326);
const L = 1200, H = 300, M = 200;

export function monterParcours(section, etapes, { calme }) {
  section.innerHTML = `
    <svg class="congere" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 74C180 20 330 14 520 46s300 62 500 34 270-66 420-52v93H0z"/></svg>
    <canvas class="neige" aria-hidden="true"></canvas>
    <div class="dedans">
      <h2 id="t-parcours">De Thonon au Mont Blanc</h2>
      <p class="chapo">Mon parcours, posé sur le profil réel du terrain entre ma ville de lycée et le toit des Alpes.</p>
      <div class="profil"><svg viewBox="0 0 ${L} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="masse"/><path class="fait"/><path class="ligne"/></svg><div class="points"></div></div>
      <ol class="etapes">${etapes.map((e, i) => `<li data-i="${i}"${i === etapes.length - 1 ? ' class="demain"' : ''}><time>${esc(e.date)}</time><strong>${esc(e.titre)}</strong><span>${esc(e.lieu)}</span><p>${esc(e.texte)}</p></li>`).join('')}</ol>
    </div>`;
  const zone = section.querySelector('.profil'), points = section.querySelector('.points'), lignes = [...section.querySelectorAll('li')];
  let ancres = [];

  function choisir(i) {
    lignes.forEach((l, k) => l.classList.toggle('actif', k === i));
    [...points.children].forEach((p, k) => p.classList.toggle('actif', k === i));
    if (ancres[i]) section.querySelector('.fait').style.clipPath = `inset(0 ${100 - ancres[i].x * 100}% 0 0)`;
  }

  function profil(altitude) {
    const h = Array.from({ length: M }, (_, i) => { const t = i / (M - 1); return altitude(THONON[0] + (MONT_BLANC[0] - THONON[0]) * t, THONON[1] + (MONT_BLANC[1] - THONON[1]) * t); });
    const Y = v => H - 14 - (v - .37) / 4.45 * (H - 50), d = h.map((v, i) => `${i ? 'L' : 'M'}${(i / (M - 1) * L).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    section.querySelector('.masse').setAttribute('d', `${d}L${L} ${H}L0 ${H}Z`);
    section.querySelector('.fait').setAttribute('d', `${d}L${L} ${H}L0 ${H}Z`);
    section.querySelector('.ligne').setAttribute('d', d);
    // Chaque étape se pose sur la crête la plus proche de sa place.
    ancres = etapes.map((_, k) => {
      const n = etapes.length - 1; if (k === n) return { x: 1, y: Y(h[M - 1]) / H };
      if (!k) return { x: 0, y: Y(h[0]) / H };
      const c = Math.round(k / n * (M - 1)); let m = c;
      for (let i = c - 9; i <= c + 9; i++) if (h[i] > h[m]) m = i;
      return { x: m / (M - 1), y: Y(h[m]) / H };
    });
    points.innerHTML = ancres.map((a, i) => `<button type="button" style="left:${a.x * 100}%;top:${a.y * 100}%" aria-label="${esc(etapes[i].titre)}, ${esc(etapes[i].date)}"><i></i></button>`).join('');
    [...points.children].forEach((b, i) => { b.addEventListener('focus', () => choisir(i)); b.addEventListener('click', () => { choisir(i); lignes[i].scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' }); }); });
    zone.classList.add('la');
    choisir(etapes.length - 2);
  }
  zone.addEventListener('pointermove', e => {
    if (!ancres.length) return;
    const r = zone.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    choisir(ancres.reduce((m, a, i) => Math.abs(a.x - x) < Math.abs(ancres[m].x - x) ? i : m, 0));
  });
  lignes.forEach((l, i) => l.addEventListener('pointerenter', () => choisir(i)));

  neige(section, calme);
  return { profil };
}

/** Deux traces de ski suivent la souris, puis la neige les recouvre. Un clic lance une boule de neige. */
function neige(section, calme) {
  const toile = section.querySelector('.neige'), c = toile.getContext('2d');
  let avant = null, vit = 0, chute = 0;
  const taille = () => { toile.width = section.clientWidth; toile.height = section.clientHeight; };
  new ResizeObserver(taille).observe(section);
  const ruban = (a, b, d, l, couleur) => { c.strokeStyle = couleur; c.lineWidth = l; c.lineCap = 'round'; c.beginPath(); c.moveTo(a.x + a.nx * d, a.y + a.ny * d); c.lineTo(b.x + b.nx * d, b.y + b.ny * d); c.stroke(); };
  function recouvrir() {
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = `rgb(0 0 0 / ${calme ? .2 : .035})`; c.fillRect(0, 0, toile.width, toile.height); c.globalCompositeOperation = 'source-over';
    if (--chute > 0) vit = setTimeout(recouvrir, 90); else { vit = 0; c.clearRect(0, 0, toile.width, toile.height); }
  }
  const relancer = () => { chute = 150; if (!vit) vit = setTimeout(recouvrir, 900); };
  section.addEventListener('pointermove', e => {
    const r = section.getBoundingClientRect(), p = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (!avant || Math.hypot(p.x - avant.x, p.y - avant.y) > 160) { avant = { ...p, nx: 0, ny: 0 }; return; }
    const dx = p.x - avant.x, dy = p.y - avant.y, l = Math.hypot(dx, dy);
    if (l < 7) return;
    p.nx = -dy / l; p.ny = dx / l;
    if (avant.nx || avant.ny) for (const d of [-8, 8]) { ruban(avant, p, d, 6, '#c3d8ef'); ruban(avant, p, d + 1.6, 2, '#96b7de'); }
    avant = p; relancer();
  }, { passive: true });
  section.addEventListener('pointerleave', () => { avant = null; });
  section.addEventListener('click', e => {
    if (e.target.closest('button, a')) return;
    const r = section.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * 6.28, d = i < 6 ? Math.random() * 10 : 12 + Math.random() ** 2 * 52, t = i < 6 ? 9 + Math.random() * 7 : 1.5 + Math.random() * 5;
      c.fillStyle = i % 3 ? '#b3cdea' : '#8fb2da'; c.beginPath(); c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, t, 0, 7); c.fill();
    }
    relancer();
  });
}
