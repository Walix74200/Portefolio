---
titre: FitQuest
resume: Une séance de sport, un repas, et on avance de quelques cailloux sur le sentier.
date: 2026
piste: bleue
sommet: roc-denfer
technos: [React, Tailwind, Express, MongoDB, Docker]
liens:
  - nom: Voir le code sur GitHub
    url: https://github.com/Walix74200/FitQuest-Project
---

## Le sport comme un jeu

On note ses séances et ses repas. Chacun rapporte des points, et les points font avancer sur un sentier, niveau après niveau. Sept jours de sport de suite donnent un badge et un bonus.

Nous étions trois sur ce projet, mené au printemps 2026. Je l'ai repris en fin d'année.

![L'accueil de FitQuest : le sentier du niveau 12, une série de quatre jours et les calories de la semaine](accueil.webp)

## Il manque un jour

Une seule séance vous sépare d'une semaine parfaite. Trouvez le jour vide et cliquez dessus.

:::demo quete:::

## Des points sans bouger

En reprenant le projet, j'ai trouvé une façon de tricher : ajouter une séance, puis la supprimer. Les points restaient. En recommençant six fois, on passait au niveau 2 sans avoir quitté sa chaise.

Le serveur tenait un compteur, qui ne redescendait jamais. Je l'ai retiré. Les points se recalculent maintenant à partir de l'historique, donc une séance effacée reprend les siens. Le bouton « Compteur d'origine » de la démo permet de comparer.

## Minuit, mais chez vous

Une série se compte en jours, et le jour ne change pas partout à la même heure. FitQuest suit le calendrier de la personne : une séance à minuit et demi tombe le bon jour.

Et si vous n'avez encore rien fait aujourd'hui, la série d'hier tient jusqu'à ce soir.

## Sous le capot

- **Protégé** : le serveur vérifie tout ce qu'il reçoit, et dix mots de passe faux imposent une pause d'un quart d'heure.
- **Bilingue** : tout existe en français et en anglais. Un test vérifie qu'aucun texte ne manque.
- **Testé en vrai** : à chaque modification, l'application démarre, un compte fictif s'entraîne, puis tout redémarre pour vérifier que rien n'est perdu.
