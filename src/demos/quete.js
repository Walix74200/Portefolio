// Démo de FitQuest : les mêmes règles que dans le projet, sur les deux dernières semaines.
const XP = { seance: 20, repas: 10, semaine: 50 }, NIVEAU = 100, REPAS_MAX = 42;
const BADGES = [['Premier pas', '1 séance', r => r.nombre >= 1], ['Habitude prise', '10 séances', r => r.nombre >= 10], ['Semaine parfaite', '7 jours de suite', r => r.record >= 7]];

/** Points et séries, déduits de l'historique. Un booléen par jour, le dernier est aujourd'hui. */
export function compter(seances, repas) {
  let suite = 0, record = 0;
  for (const s of seances) { suite = s ? suite + 1 : 0; record = Math.max(record, suite); }
  // Rien aujourd'hui ? La série d'hier tient encore : la journée n'est pas finie.
  let serie = 0;
  for (let i = seances.length - (seances.at(-1) ? 1 : 2); seances[i]; i--) serie++;
  const nombre = seances.filter(Boolean).length;
  return { xp: nombre * XP.seance + repas * XP.repas + (record >= 7 ? XP.semaine : 0), serie, record, nombre };
}

// Le sentier d'un niveau : dix cailloux de 10 XP, puis le drapeau.
const X = i => 30 + i * 49, Y = i => 104 + 17 * Math.sin(i * .95 + .3) - i * 3.5;
const sentier = Array.from({ length: 101 }, (_, i) => `${i ? 'L' : 'M'}${X(i / 10).toFixed(1)} ${Y(i / 10).toFixed(1)}`).join('');
// Part du sentier parcourue, mesurée le long de la courbe.
const points = Array.from({ length: 11 }, (_, i) => { let l = 0; for (let k = 1; k <= i * 10; k++) l += Math.hypot(X(k / 10) - X((k - 1) / 10), Y(k / 10) - Y((k - 1) / 10)); return l; });
const longueur = x => 100 * points[Math.round(x)] / points[10];
const FLAMME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2c.6 4.6 6 6.8 6 12.5A7 7 0 0 1 5 14.5c0-3 1.7-4.7 2.5-7.5 1.900.9 2.900 2.3 3.1 4.2C12.300 8.7 13 5.5 13 2z"/></svg>';

export default function (hote) {
  hote.className = 'demo';
  const jours = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + i - 13); return d; });
  const dire = (d, o) => d.toLocaleDateString('fr-FR', o);
  hote.innerHTML = `
    <svg class="sentier" viewBox="0 -16 560 166" role="img">
      <path class="loin" d="M0 150V96l70-52 58 46 84-74 72 66 70-48 96 78 58-46 52 40v44z"/><path class="pres" d="M0 150v-20c90-34 180-22 280-6s190 14 280-26v52z"/>
      <path class="trace" d="${sentier}"/><path class="trace fait" pathLength="100" d="${sentier}"/>
      ${Array.from({ length: 10 }, (_, i) => `<circle cx="${X(i)}" cy="${Y(i).toFixed(1)}" r="7"/>`).join('')}
      <g class="but" transform="translate(${X(10)} ${Y(10).toFixed(1)})"><path class="mat" d="M0 4v-44"/><path class="toile" d="M0-40h27l-7 9 7 9H0z"/><text x="0" y="-48" text-anchor="middle"></text></g>
      <g class="ici"><path d="M0-9c-5-7-13-11-13-20a13 13 0 0 1 26 0C13-20 5-16 0-9z"/><circle cy="-29" r="5"/></g>
    </svg>
    <div class="jours" role="group" aria-label="Les deux dernières semaines">${jours.slice(0, 7).map(d => `<span aria-hidden="true">${dire(d, { weekday: 'short' }).replace('.', '')}</span>`).join('')}${jours.map((d, i) => `<button type="button" aria-label="Séance du ${dire(d, { weekday: 'long', day: 'numeric', month: 'long' })}${i === 13 ? ', aujourd’hui' : ''}"${i === 13 ? ' class="auj"' : ''}>${FLAMME}<b>${d.getDate()}</b></button>`).join('')}</div>
    <div class="reglages">
      <p>Repas notés : <b></b></p><div><button type="button" class="pas" aria-label="Retirer un repas">−</button><button type="button" class="pas" aria-label="Ajouter un repas">+</button></div>
      <p>Points</p><div><button type="button" class="ancien">Compteur d’origine</button></div>
    </div>
    <div class="resultat empile"><p role="status"></p><ul class="badges">${BADGES.map(([nom, but]) => `<li><b>${nom}</b><span>${but}</span></li>`).join('')}</ul></div>
    <p class="note">Une séance vaut 20 XP, un repas 10, une première semaine parfaite 50.</p>`;
  const $ = s => hote.querySelector(s), $$ = s => [...hote.querySelectorAll(s)], cases = $$('.jours button'), [moins, plus] = $$('.pas');
  const seances = jours.map((_, i) => i > 6 && i !== 10), acquis = new Set();
  let repas = 5, ancien = false, compteur = 0, niveau = 0;

  function dessiner(gagne = 0) {
    const r = compter(seances, repas), avait = acquis.has(2);
    if (!ancien) acquis.clear();
    BADGES.forEach(([, , obtenu], i) => { if (obtenu(r)) acquis.add(i); });
    // Le compteur d'origine ajoutait, mais ne retirait jamais.
    compteur = ancien ? compteur + gagne + (acquis.has(2) && !avait ? XP.semaine : 0) : r.xp;
    const n = Math.floor(compteur / NIVEAU) + 1, dans = compteur % NIVEAU, x = dans / 10;
    $('.sentier').setAttribute('aria-label', `Niveau ${n}, ${dans} XP sur 100`);
    $('.fait').style.strokeDashoffset = 100 - longueur(x);
    $('.ici').style.transform = `translate(${X(x)}px, ${Y(x)}px)`;
    $$('.sentier > circle').forEach((c, i) => c.classList.toggle('passe', i <= x));
    $('.but text').textContent = n + 1;
    if (n > niveau && niveau) { const b = $('.toile'); b.classList.remove('fete'); void b.getBoundingClientRect(); b.classList.add('fete'); }
    niveau = n;
    cases.forEach((c, i) => c.setAttribute('aria-pressed', seances[i]));
    $('.reglages b').textContent = repas; moins.disabled = !repas; plus.disabled = repas >= REPAS_MAX;
    $('.ancien').setAttribute('aria-pressed', ancien);
    $('[role=status]').innerHTML = `<strong>Niveau ${n}</strong> ${ancien
      ? compteur > r.xp ? `Le compteur affiche ${compteur} XP. L’historique n’en vaut que ${r.xp}.` : 'Ajoutez une séance, puis supprimez-la.'
      : `Encore ${NIVEAU - dans} XP avant le niveau ${n + 1}. ${r.serie ? `Série en cours : ${r.serie} jour${r.serie > 1 ? 's' : ''}.` : 'Aucune série en cours.'}`}`;
    $$('.badges li').forEach((l, i) => { l.classList.toggle('acquis', acquis.has(i)); l.setAttribute('aria-label', `${BADGES[i][0]}, ${BADGES[i][1]} : ${acquis.has(i) ? 'obtenu' : 'à gagner'}`); });
  }

  cases.forEach((c, i) => c.addEventListener('click', () => { seances[i] = !seances[i]; dessiner(seances[i] ? XP.seance : 0); }));
  moins.addEventListener('click', () => { repas--; dessiner(); });
  plus.addEventListener('click', () => { repas++; dessiner(XP.repas); });
  $('.ancien').addEventListener('click', () => { ancien = !ancien; dessiner(); });
  dessiner();
}
