// npm run nouveau : crée le dossier d'un nouveau projet, en brouillon.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { lireProjets } from './contenu.mjs';

const racine = fileURLToPath(new URL('..', import.meta.url));
const sommets = JSON.parse(readFileSync(new URL('../donnees/sommets-relief.json', import.meta.url)));
const pris = new Set(lireProjets(racine, true).map(p => p.sommet)), libres = sommets.filter(s => !pris.has(s.id));
if (!libres.length) { console.log('Tous les sommets sont pris. Ajoutez-en un dans donnees/sommets.json, puis lancez « npm run relief ».'); process.exit(1); }

const console_ = createInterface({ input: process.stdin, output: process.stdout });
const lignes = console_[Symbol.asyncIterator]();
const demander = async (question, defaut = '') => {
  process.stdout.write(`${question}${defaut ? ` [${defaut}]` : ''} : `);
  const { value, done } = await lignes.next();
  return done ? defaut : value.trim() || defaut;
};
const choisir = async (question, choix, defaut) => {
  for (;;) { const r = (await demander(question, defaut)).toLowerCase(); if (choix.includes(r)) return r; console.log(`  Choix possibles : ${choix.join(', ')}`); }
};

const titre = await demander('Titre du projet');
if (!titre) { console.log('Il faut un titre.'); process.exit(1); }
const slug = titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dossier = `${racine}/brouillons/${slug}`;
if (!slug) { console.log('Le titre doit contenir au moins une lettre ou un chiffre.'); process.exit(1); }
for (const lieu of ['projets', 'brouillons']) if (existsSync(`${racine}/${lieu}/${slug}`)) { console.log(`Le dossier ${lieu}/${slug} existe déjà.`); process.exit(1); }
const resume = await demander('En une phrase, à quoi sert-il ?', 'À compléter.');
const piste = await choisir('Piste : verte (petit), bleue (cours), rouge (grand), noire (majeur)', ['verte', 'bleue', 'rouge', 'noire'], 'bleue');
console.log(`Sommets libres : ${libres.map(s => `${s.id} (${s.altitude} m)`).join(', ')}`);
const sommet = await choisir('Sommet', libres.map(s => s.id), libres[0].id);
const technos = (await demander('Technologies, séparées par des virgules')).split(',').map(t => t.trim()).filter(Boolean);
const code = await demander('Adresse du dépôt GitHub (vide si aucun)');
console_.close();

mkdirSync(dossier, { recursive: true });
writeFileSync(`${dossier}/projet.md`, `---
titre: ${JSON.stringify(titre)}
resume: ${JSON.stringify(resume)}
date: ${new Date().getFullYear()}
piste: ${piste}
sommet: ${sommet}
technos: ${JSON.stringify(technos)}
liens:${code ? `\n  - nom: Voir le code sur GitHub\n    url: ${JSON.stringify(code)}` : ' []'}
---

## Le point de départ

Quel problème ce projet résout-il, et pour qui ?

## Ce que ça fait

Montrez-le. Déposez une image dans ce dossier, puis écrivez :
\`![Ce qu'on voit sur l'image](image.webp)\`

## Sous le capot

- **Un choix technique** : et pourquoi celui-là.

## Ce que j'en retiens

Ce qui a été difficile, et ce que vous feriez autrement.
`);
console.log(`\nCréé : brouillons/${slug}/projet.md\nIl reste sur cet ordinateur : visible avec « npm run dev », absent de GitHub et du site publié.\nQuand il est relu : npm run publier ${slug}`);
