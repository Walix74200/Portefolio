// npm run publier <dossier> : déplace un brouillon relu dans « projets », donc sur GitHub et sur le site au prochain envoi.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dossiersDe, lireProjets } from './contenu.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url));
const finir = message => { console.log(message); process.exit(1); };
const brouillons = dossiersDe(racine, 'brouillons'), slug = process.argv[2];
if (!brouillons.length) finir('Aucun brouillon. Pour en créer un : npm run nouveau');
if (!brouillons.includes(slug)) finir(`${slug ? `Pas de brouillon « ${slug} ».` : 'Quel brouillon publier ?'}\n${brouillons.map(b => `  npm run publier ${b}`).join('\n')}`);

let projet;
try { projet = lireProjets(racine, true).find(p => p.brouillon && p.slug === slug); } catch (e) { finir(e.message); }
if (!projet) finir(`Il manque brouillons/${slug}/projet.md.`);

const de = `${racine}/brouillons/${slug}`, vers = `${racine}/projets/${slug}`;
if (existsSync(vers)) finir(`Le dossier projets/${slug} existe déjà.`);
// Copie puis suppression : Windows refuse de renommer un dossier surveillé par « npm run dev ».
cpSync(de, vers, { recursive: true });
rmSync(de, { recursive: true });
console.log(`« ${projet.titre} » est dans projets/${slug}.\nPour le mettre en ligne :\n  git add .\n  git commit -m "Ajoute ${slug}"\n  git push`);
