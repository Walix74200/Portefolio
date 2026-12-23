// Transforme les dossiers « projets », « brouillons » et « contenu » en données pour le site.
// Un brouillon n'est visible qu'avec « npm run dev » : git ignore son dossier et le site publié ne le contient jamais.
import { existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { marked } from 'marked';
import { parse } from 'yaml';

const PISTES = ['verte', 'bleue', 'rouge', 'noire'];
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/** Apostrophes courbes et espaces insécables, comme dans un livre. Les adresses des images et des liens ne changent pas. */
const soigner = t => t.replace(/(\]\([^)\s]*|https?:\S+|:::.*:::)|(?<=\p{L})'(?=\p{L})| (?=[?!:;»%])|(?<=«) /gu, (m, garder) => garder ?? (m === "'" ? '’' : '\u00a0'));
const soignerTout = v => typeof v === 'string' ? soigner(v) : Array.isArray(v) ? v.map(soignerTout) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, soignerTout(x)])) : v;

/** Les dossiers de projets d'un emplacement (« projets » ou « brouillons », qui peut ne pas exister). */
export const dossiersDe = (racine, lieu) => existsSync(join(racine, lieu)) ? readdirSync(join(racine, lieu), { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_')).map(d => d.name).sort() : [];

export function lireProjets(racine, brouillons) {
  const sommets = JSON.parse(readFileSync(join(racine, 'donnees/sommets-relief.json'), 'utf8'));
  const pris = new Map(), projets = [];
  const tous = (brouillons ? ['projets', 'brouillons'] : ['projets']).flatMap(lieu => dossiersDe(racine, lieu).map(slug => [lieu, slug]));
  for (const [lieu, slug] of tous) {
    const fichier = join(racine, lieu, slug, 'projet.md');
    const rater = m => { throw new Error(`${lieu}/${slug}/projet.md : ${m}`); };
    if (!existsSync(fichier)) continue;
    const m = readFileSync(fichier, 'utf8').replace(/\r/g, '').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!m) rater("l'en-tête entre --- est introuvable.");
    const infos = soignerTout(parse(m[1]));
    if (infos.statut) rater(`retirez la ligne « statut ». Un brouillon reste dans « brouillons » jusqu'à « npm run publier ${slug} ».`);
    if (projets.some(p => p.slug === slug)) rater('un projet publié porte déjà ce nom de dossier.');
    for (const champ of ['titre', 'resume', 'date']) if (!infos[champ]) rater(`« ${champ} » est vide.`);
    if (!PISTES.includes(infos.piste)) rater(`« piste » doit être ${PISTES.join(', ')}.`);
    if (infos.sommet) {
      if (!sommets.some(s => s.id === infos.sommet)) rater(`sommet « ${infos.sommet} » inconnu. Choix : ${sommets.map(s => s.id).join(', ')}.`);
      if (pris.has(infos.sommet)) rater(`le sommet « ${infos.sommet} » est déjà pris par ${pris.get(infos.sommet)}.`);
      pris.set(infos.sommet, slug);
    }
    const images = [];
    const etapes = soigner(m[2]).split(/^## /m).slice(1).map(bloc => {
      const [titre, ...reste] = bloc.split('\n');
      let html = marked.parse(reste.join('\n').replace(/^:::demo\s+([\w-]+):::$/gm, '<div data-demo="$1"></div>'));
      html = html.replace(/<p>\s*<img src="([^"]+)" alt="([^"]*)"(?: title="([^"]*)")?\s*\/?>\s*<\/p>/g, (_, src, alt, legende) => {
        let adresse = src;
        if (!/^https?:/.test(src)) {
          if (!existsSync(join(racine, lieu, slug, src))) rater(`image « ${src} » introuvable dans le dossier du projet.`);
          if (!images.includes(src)) images.push(src);
          adresse = `%%IMAGE:${src}%%`;
        }
        return `<figure><button class="agrandir" type="button" aria-label="Agrandir : ${alt}"><img src="${adresse}" alt="${alt}" loading="lazy"></button>${legende ? `<figcaption>${legende}</figcaption>` : ''}</figure>`;
      });
      return { titre: titre.trim(), html };
    });
    if (!etapes.length) rater('il faut au moins une partie qui commence par « ## ».');
    projets.push({ slug, ...infos, technos: infos.technos ?? [], liens: infos.liens ?? [], brouillon: lieu === 'brouillons', etapes, images });
  }
  // Un projet sans sommet choisi prend le premier sommet libre.
  for (const p of projets) if (!p.sommet) {
    const libre = sommets.find(s => !pris.has(s.id));
    if (!libre) throw new Error('Tous les sommets sont pris : ajoutez-en un dans donnees/sommets.json, puis lancez « npm run relief ».');
    p.sommet = libre.id; pris.set(libre.id, p.slug);
  }
  return projets;
}

export function contenu({ brouillons }) {
  const id = 'virtual:contenu', interne = '\0' + id;
  let config;
  const profil = () => soignerTout(parse(readFileSync(join(config.root, 'contenu/profil.yaml'), 'utf8')));
  return {
    name: 'contenu-portfolio',
    configResolved(c) { config = c; },
    resolveId: s => s === id ? interne : null,
    load(s) {
      if (s !== interne) return;
      const projets = lireProjets(config.root, brouillons), imports = [];
      projets.forEach((p, i) => p.images.forEach((image, k) => {
        imports.push(`import img${i}_${k} from ${JSON.stringify(`/${p.brouillon ? 'brouillons' : 'projets'}/${p.slug}/${image}`)};`);
        // Le même nom de fichier peut exister dans deux projets : on remplace projet par projet.
        p.cles = [...(p.cles ?? []), [image, `img${i}_${k}`]];
      }));
      const code = `[${projets.map(({ images, cles = [], ...p }) => {
        let j = JSON.stringify(p);
        for (const [image, variable] of cles) j = j.replaceAll(`%%IMAGE:${image}%%`, `" + ${variable} + "`);
        return j;
      }).join(',')}]`;
      return `${imports.join('\n')}\nexport const profil = ${JSON.stringify(profil())};\nexport const projets = ${code};`;
    },
    configureServer(serveur) {
      const suivis = ['projets', 'brouillons', 'contenu'].map(d => resolve(config.root, d));
      serveur.watcher.add(suivis);
      const recharger = f => {
        if (!suivis.some(d => resolve(f).startsWith(d))) return;
        const m = serveur.moduleGraph.getModuleById(interne);
        if (m) serveur.moduleGraph.invalidateModule(m);
        serveur.ws.send({ type: 'full-reload' });
      };
      for (const e of ['add', 'change', 'unlink']) serveur.watcher.on(e, recharger);
    },
    transformIndexHtml(html) {
      const p = profil(), projets = lireProjets(config.root, brouillons);
      // SITE_URL (fourni par le déploiement) permet l'image d'aperçu quand on partage un lien.
      if (process.env.SITE_URL) html = html.replace('</title>', `</title>\n<meta property="og:image" content="${process.env.SITE_URL.replace(/\/$/, '')}/partage.jpg">\n<meta name="twitter:card" content="summary_large_image">`);
      return html.replaceAll('%NOM%', esc(p.nom)).replaceAll('%DESCRIPTION%', esc(p.description)).replaceAll('%PRESENTATION%', esc(p.presentation))
        .replace('%VOIR%', projets.length > 1 ? `Voir les ${projets.length} projets` : 'Voir les sommets')
        .replace('%SANS_JS%', `<h2>Projets</h2>${projets.map(x => `<h3>${esc(x.titre)}</h3><p>${esc(x.resume)}</p>${x.liens.map(l => `<p><a href="${esc(l.url)}">${esc(l.nom)}</a></p>`).join('')}`).join('')}<h2>Contact</h2><p><a href="mailto:${esc(p.contact.mail)}">${esc(p.contact.mail)}</a></p>`);
    },
    // Une page par projet, pour que chaque lien partagé ait son titre et sa description.
    writeBundle() {
      const sortie = resolve(config.root, config.build.outDir), base = readFileSync(join(sortie, 'index.html'), 'utf8'), p = profil();
      for (const x of lireProjets(config.root, brouillons)) {
        const titre = `${esc(x.titre)} · ${esc(p.nom)}`;
        const page = base.replace(/<title>.*?<\/title>/, `<title>${titre}</title>`)
          .replace(/(<meta property="og:title" content=")[^"]*/, `$1${titre}`)
          .replace(/(<meta (?:name="description"|property="og:description") content=")[^"]*/g, `$1${esc(x.resume)}`);
        mkdirSync(join(sortie, 'projet', x.slug), { recursive: true });
        writeFileSync(join(sortie, 'projet', x.slug, 'index.html'), page);
      }
      writeFileSync(join(sortie, '404.html'), base);
    },
  };
}
