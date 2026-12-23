---
titre: Prix des logements
resume: Des quartiers de Californie arrivent un par un. Un modèle estime leur prix, et une carte se remplit en direct.
date: 2025, repris en 2026
piste: bleue
sommet: buet
technos: [Python, scikit-learn, Kafka, Flask, PostgreSQL, Docker]
liens:
  - nom: Voir le code sur GitHub
    url: https://github.com/Walix74200/housing-lucas-bonsergent
---

## Un quartier entre, un prix sort

Un quartier, ce sont quelques nombres : sa position, le revenu de ses habitants, l'âge et la taille des logements. Il arrive dans une file d'attente, Kafka. Un modèle estime son prix, une base de données le garde, et il apparaît sur la carte.

J'ai construit cette chaîne en quatre étapes, pendant un cours de cloud : l'API et sa base, le modèle, son suivi, puis Kafka.

![La carte des quartiers reçus, plus foncés quand le prix est élevé](carte.webp)

## À vous d'estimer

Cinq quartiers que le modèle n'a jamais vus. Qui sera le plus près du vrai prix ?

:::demo logements:::

## Ce que le modèle sait faire

Sur 4 128 quartiers inconnus, il se trompe de 30 800 $ en moyenne. Près de trois fois sur quatre, il tombe à moins de 20 % du vrai prix.

Mais il connaît surtout les régions qu'il a déjà vues. Quand je lui cache des régions entières, son score passe de 0,82 à 0,51 sur 1.

## L'erreur que personne ne signalait

Ma première version répondait toujours, sans jamais planter. Pourtant, ses estimations étaient fausses de 215 000 $ en moyenne.

Le modèle avait appris sur des données transformées, et l'API lui envoyait des données brutes. Maintenant, la transformation est enregistrée avec le modèle : on ne peut plus l'oublier.

## Sous le capot

- **Rien ne se perd** : un message n'est validé qu'une fois le quartier enregistré. Si l'API s'arrête, il attend.
- **Rien en double** : chaque quartier porte une référence, et un message reçu deux fois ne compte qu'une fois.
- **Une panne reste locale** : sans le modèle, les quartiers sont gardés, juste sans estimation.
