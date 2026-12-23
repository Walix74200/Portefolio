# Portfolio de Lucas Bonsergent

La vraie Haute-Savoie en 3D, du Léman au Mont Blanc. Chaque projet est un sommet que l'on descend à ski.

## Voir le site

    npm install
    npm run dev

Puis ouvrir l'adresse affichée (http://localhost:5173 par défaut). Le site se recharge à chaque modification.

## Ajouter un projet

    npm run nouveau

La commande pose quelques questions, puis crée `brouillons/mon-projet/projet.md`. Il ne reste qu'à écrire dans ce fichier :

- l'en-tête, entre les `---`, donne le titre, le résumé, la date, la piste, le sommet, les technologies et les liens ;
- chaque partie qui commence par `## ` devient une étape de la descente, avec sa balise numérotée ;
- une image se dépose dans le même dossier et s'écrit `![Ce qu'on voit](image.webp "Légende facultative")`.

**Brouillon ou publié.** Le dossier `brouillons/` reste sur l'ordinateur : git l'ignore, il n'est donc ni sur GitHub ni sur le site publié. On voit quand même les brouillons avec `npm run dev`. Quand un projet est relu :

    npm run publier mon-projet

La commande le déplace dans `projets/`. Il sera en ligne au prochain envoi (voir plus bas).

| Piste | Pour |
| --- | --- |
| `verte` | un petit projet |
| `bleue` | un projet de cours |
| `rouge` | un grand projet |
| `noire` | un projet majeur |

**Sommets.** `dent-doche`, `roc-denfer`, `cornettes-de-bise`, `hauts-forts`, `mole`, `marcelly`, `pointe-percee`, `tournette`, `buet`, `brevent`, `aiguille-verte`, `mont-blanc`. Sans choix, le projet prend le premier sommet libre. Pour en ajouter un : une ligne dans `donnees/sommets.json`, puis `npm run relief`.

**Démo interactive (facultatif).** Créer `src/demos/ma-demo.js`, qui exporte une fonction recevant l'élément à remplir, puis écrire `:::demo ma-demo:::` sur une ligne du projet. `src/demos/tournee.js` sert d'exemple.

## Changer les textes personnels

Présentation, parcours, contact et liens sont dans `contenu/profil.yaml`.

## Mettre en ligne

Chaque envoi sur `main` met le site à jour sur GitHub Pages en une ou deux minutes (`.github/workflows/pages.yml`) :

    git add .
    git commit -m "Ajoute un projet"
    git push

Pour un autre hébergeur, `npm run build` fabrique le site complet dans `dist/`.

## Où est quoi

- `projets/` : un dossier par projet publié
- `brouillons/` : les projets pas encore relus, jamais envoyés
- `contenu/profil.yaml` : textes personnels
- `src/scene.js`, `src/shaders.js`, `src/couleurs.js` : la montagne, la lumière et les couleurs
- `src/descente.js` : le skieur, la piste et la forêt
- `src/main.js`, `src/parcours.js`, `src/style.css` : la page
- `scripts/relief.mjs` : fabrique `public/relief` depuis les données publiques

## Sources

Altitudes : IGN RGE ALTI (Géoplateforme, licence Etalab 2.0) et Terrain Tiles (AWS Open Data). Polices : Jost et Alegreya Sans (licence OFL). 3D : Three.js (MIT).
