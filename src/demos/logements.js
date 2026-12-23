// Démo du prix des logements : cinq quartiers à estimer, contre le modèle du projet.
// 60 quartiers tirés au hasard parmi ceux que le modèle n'a jamais vus, hors prix plafonnés par le recensement :
// longitude, latitude, ville, distance (km), océan, revenu (k$), âge des logements, pièces, habitants, vrai prix (k$), prix estimé par le modèle (k$)
const QUARTIERS = [
  [-119.78,36.3,'Visalia',44,1,22,30,5.2,1255,67,64], [-122.72,38.42,'Santa Rosa',2,0,19,26,4.7,937,146,151], [-118.35,34.04,'Los Angeles',10,0,25,41,4.3,1110,169,155],
  [-121.56,39.16,'Sacramento',65,1,16,35,5.3,1009,63,59], [-118.09,33.97,'Los Angeles',16,0,37,35,5.4,2033,164,179], [-118.17,33.87,'Long Beach',11,0,30,49,4.4,1339,163,167],
  [-118.01,34.1,'Los Angeles',22,1,38,27,4.4,1713,181,202], [-121.66,37.13,'San José',31,0,39,20,5.1,2656,227,220], [-121.41,38.56,'Sacramento',7,1,51,17,5.3,2455,180,176],
  [-117.01,32.8,'San Diego',17,0,31,17,4.8,650,84,141], [-118.18,33.83,'Long Beach',7,2,33,39,5.6,1330,426,240], [-118.99,35.39,'Bakersfield',4,1,25,52,5.4,1325,70,72],
  [-118.21,33.89,'Long Beach',13,0,35,45,4.6,1128,111,138], [-120.94,39.32,'Chico',90,1,35,14,5.6,1569,157,143], [-120.47,34.65,'Santa Maria',33,2,25,31,5.3,816,128,137],
  [-122.07,37.88,'Oakland',20,3,36,11,4.1,590,387,225], [-118.19,34.67,'Lancaster',6,1,50,8,6.7,5731,168,150], [-117.95,33.82,'Anaheim',4,0,37,29,5.0,1618,213,195],
  [-118.31,33.88,'Long Beach',17,0,24,33,4.3,1371,261,166], [-122.45,41.28,'Yreka',52,1,35,15,6.2,1188,129,112], [-121.25,38.14,'Stockton',20,1,23,16,4.5,464,133,108],
  [-118.09,33.82,'Long Beach',11,0,52,36,5.6,1042,240,240], [-118.31,33.81,'Long Beach',12,0,41,23,5.5,1679,363,288], [-121.92,37.25,'San José',10,0,50,36,6.1,1826,258,260],
  [-116.06,34.15,'Palm Springs',57,1,22,15,5.7,4507,67,90], [-118.84,34.22,'Ventura',36,0,75,11,7.3,1418,362,381], [-121.95,37.32,'San José',6,0,31,33,4.9,351,270,200],
  [-118.08,34.04,'Los Angeles',15,0,47,20,5.2,3273,185,235], [-118.52,34.25,'Los Angeles',34,0,47,11,5.2,3561,291,253], [-118.36,33.87,'Long Beach',19,0,49,19,4.6,1275,293,301],
  [-118.23,33.9,'Long Beach',15,0,34,45,6.1,840,112,135], [-122.02,37.36,'San José',12,0,39,21,3.6,1486,244,251], [-118.39,33.86,'Long Beach',21,0,57,34,5.4,915,392,436],
  [-121.48,38.56,'Sacramento',2,1,20,44,4.5,518,114,92], [-117.93,33.86,'Anaheim',3,0,46,36,5.0,1173,182,189], [-122.55,38.42,'Santa Rosa',14,0,43,24,6.1,894,212,240],
  [-122.4,37.75,'San Francisco',3,3,21,52,3.9,1029,215,216], [-122.9,39.23,'Ukiah',28,1,40,39,7.2,534,99,116], [-118.47,35.72,'Bakersfield',63,1,21,18,6.9,1366,81,79],
  [-122.44,37.67,'San Francisco',11,2,44,35,4.7,1025,268,263], [-118.25,34.09,'Los Angeles',5,0,26,43,3.1,1919,174,188], [-120.96,37.66,'Modesto',3,1,39,15,5.7,1296,145,143],
  [-121.81,37.25,'San José',12,0,45,5,4.5,861,159,248], [-122.04,36.96,'Santa Cruz',1,2,26,42,5.0,703,206,218], [-122.41,37.79,'San Francisco',2,3,17,52,2.3,4518,225,264],
  [-118.43,37.4,'Bishop',5,1,42,19,5.8,1225,142,132], [-121.92,37.73,'Oakland',32,0,25,24,4.8,501,157,158], [-118.17,34.02,'Los Angeles',7,0,18,34,3.8,968,145,140],
  [-122.29,37.85,'Oakland',6,3,26,52,4.5,218,120,129], [-118.73,34.27,'Ventura',46,0,46,23,6.1,2301,205,225], [-121.28,38.6,'Sacramento',18,1,32,25,5.3,564,112,125],
  [-117.6,34.11,'Riverside',26,1,49,18,5.9,3360,156,170], [-119.77,36.75,'Fresno',2,1,17,44,4.3,1680,48,51], [-122.46,37.59,'San Francisco',20,2,58,21,6.2,6160,326,331],
  [-122.28,37.86,'Oakland',7,3,19,52,4.6,958,170,157], [-119.71,36.8,'Fresno',10,1,30,25,5.3,646,73,85], [-118.05,34.16,'Los Angeles',21,1,36,41,5.0,1236,279,282],
  [-119.47,35.13,'Bakersfield',49,1,30,44,5.5,2140,64,65], [-120.95,39.93,'Chico',79,1,28,26,5.5,922,84,76], [-121.84,37.28,'San José',8,0,39,18,4.9,1779,166,192],
];
const OCEAN = ['à moins d’une heure de l’océan', 'dans les terres', 'près de l’océan', 'près de la baie de San Francisco'];
const COTE = '-124.21,42 -124.24,41.75 -124.15,41.06 -124.18,40.8 -124.41,40.44 -124.08,40.03 -123.82,39.45 -123.73,38.95 -123.25,38.51 -123.02,38 -122.7,37.9 -122.52,37.78 -122.5,37.5 -122.4,37.18 -122.06,36.95 -121.79,36.8 -121.98,36.58 -121.9,36.3 -121.28,35.66 -120.87,35.37 -120.65,34.9 -120.65,34.57 -120.47,34.45 -119.69,34.41 -119.22,34.15 -118.81,34 -118.5,34.01 -118.41,33.75 -118.19,33.75 -117.9,33.6 -117.39,33.2 -117.28,32.85 -117.12,32.53 -114.72,32.72 -114.52,33.03 -114.72,33.41 -114.53,33.93 -114.14,34.26 -114.38,34.45 -114.63,35 -120,39 -120,42';
const lieu = (lon, lat) => [(lon + 124.5) * 28, (42.1 - lat) * 35].map(v => +v.toFixed(1));
const TOURS = 5, MAX = 500, nombre = n => n.toLocaleString('fr-FR'), prix = k => `${nombre(k * 1000)} $`;

export default function (hote) {
  hote.className = 'demo';
  hote.innerHTML = `
    <div class="estimer">
      <svg viewBox="0 0 292 338" role="img" aria-label="Carte de la Californie">
        <path d="M${COTE.split(' ').map(p => lieu(...p.split(',').map(Number)).join(' ')).join('L')}Z"/>
        ${[['San Francisco', -122.42, 37.77, 8], ['Los Angeles', -118.24, 34.05, 10]].map(([nom, lon, lat, dx]) => { const [x, y] = lieu(lon, lat); return `<text x="${x + dx}" y="${y - 8}">${nom}</text>`; }).join('')}
        <g></g><circle class="ici" r="8"/>
      </svg>
      <dl></dl>
    </div>
    <div class="paris">
      <label for="pari">Vous</label><input id="pari" type="range" min="20" max="${MAX}" step="5" value="200"><output for="pari"></output>
      <span>Le modèle</span><i></i><output></output>
      <span>Vrai prix</span><i></i><output></output>
    </div>
    <div class="resultat empile"><p role="status"></p><div><button type="button" class="bouton"></button></div></div>
    <p class="note">Prix médian des logements du quartier, au recensement de 1990.</p>`;
  const $ = s => hote.querySelector(s), curseur = $('input'), sorties = hote.querySelectorAll('output'), pistes = hote.querySelectorAll('i');
  const texte = $('[role=status]'), bouton = $('button'), points = $('svg g'), ici = $('.ici'), fiche = $('dl');
  let pioche = [], tour = 0, ecarts, q, joue;

  const lirePari = () => { sorties[0].textContent = prix(+curseur.value); };
  function quartier() {
    if (!pioche.length) pioche = [...QUARTIERS].sort(() => Math.random() - .5);
    q = pioche.pop(); joue = false; tour++;
    const [lon, lat, ville, km, ocean, revenu, age, pieces, habitants] = q, [x, y] = lieu(lon, lat);
    ici.setAttribute('cx', x); ici.setAttribute('cy', y);
    fiche.innerHTML = [['Lieu', `${km ? `À ${km} km de ${ville}` : ville}, ${OCEAN[ocean]}`], ['Revenu médian', `${nombre(revenu * 1000)} $ par an`], ['Logements', `${nombre(pieces)} pièces, ${age} ans`], ['Habitants', nombre(habitants)]].map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    curseur.disabled = false; curseur.value = 200; lirePari();
    pistes.forEach((p, i) => { p.style.removeProperty('--a'); sorties[i + 1].textContent = '?'; });
    texte.innerHTML = `<strong>Quartier ${tour} sur ${TOURS}</strong> Combien vaut un logement ici ?`;
    bouton.textContent = 'Valider';
  }
  function reveler() {
    const reel = q[9], modele = q[10], ecart = [Math.abs(curseur.value - reel), Math.abs(modele - reel)];
    joue = curseur.disabled = true; ecarts.push(ecart);
    [modele, reel].forEach((v, i) => { pistes[i].style.setProperty('--a', (v - 20) / (MAX - 20)); sorties[i + 1].textContent = prix(v); });
    points.insertAdjacentHTML('beforeend', `<circle cx="${ici.getAttribute('cx')}" cy="${ici.getAttribute('cy')}" r="4"/>`);
    texte.innerHTML = `<strong>${ecart[0] < ecart[1] ? 'Vous battez le modèle' : ecart[0] > ecart[1] ? 'Le modèle est plus près' : 'Égalité'}</strong> Vous : ${prix(ecart[0])} d’écart. Lui : ${prix(ecart[1])}.`;
    bouton.textContent = tour < TOURS ? 'Quartier suivant' : 'Voir le score';
  }
  function score() {
    const [vous, lui] = [0, 1].map(i => Math.round(ecarts.reduce((s, e) => s + e[i], 0) / TOURS));
    texte.innerHTML = `<strong>${vous < lui ? 'Vous gagnez !' : vous > lui ? 'Le modèle gagne' : 'Égalité parfaite'}</strong> Écart moyen : ${prix(vous)} pour vous, ${prix(lui)} pour lui.`;
    bouton.textContent = 'Rejouer'; tour = TOURS + 1;
  }
  function rejouer() { ecarts = []; tour = 0; points.innerHTML = ''; quartier(); }

  curseur.addEventListener('input', lirePari);
  bouton.addEventListener('click', () => { if (!joue) reveler(); else if (tour < TOURS) quartier(); else if (tour === TOURS) score(); else rejouer(); });
  rejouer();
}
