---
titre: Ferme urbaine
resume: Six plantes, six capteurs. Quand l'une a soif ou trop chaud, la ferme s'en aperçoit toute seule.
date: 2025, repris en 2026
piste: bleue
sommet: pointe-percee
technos: [Kubernetes, Docker, Python, FastAPI, PostgreSQL]
liens:
  - nom: Voir le code sur GitHub
    url: https://github.com/Walix74200/urban-farm-monitoring
---

## Des plantes sous surveillance

Chaque plante a un capteur de température et d'humidité, ici simulé. Un programme enregistre les mesures, un autre cherche ce qui ne va pas, un dernier affiche tout en direct. Kubernetes les garde en vie : si l'un tombe, il le relance.

Nous étions trois sur ce projet, mené en 2025. Je l'ai repris en 2026.

![Le tableau de bord : deux plantes ont soif, deux autres ont trop chaud](tableau.webp)

## À vous de la dérégler

Choisissez une plante et coupez-lui l'eau. Ou arrêtez le serveur, et regardez ce que deviennent les mesures.

:::demo ferme:::

## L'alarme que personne n'écoutait

En reprenant le projet, j'ai trouvé un détecteur d'anomalies qui marchait très bien, mais que rien n'appelait. Sur 92 mesures hors limites, il en avait enregistré zéro.

L'écran affichait pourtant des alertes, parce qu'il refaisait le calcul de son côté. C'est ce qui cachait le problème. Maintenant, le détecteur surveille en continu, et l'écran lui fait confiance.

## Une panne, une ligne

Avant, chaque mesure anormale donnait une alerte. Aujourd'hui, une surchauffe de deux minutes n'en donne qu'une, avec sa pire température et sa durée.

Pour la fermer, il faut redescendre un peu sous la limite. Une valeur qui hésite n'ouvre donc pas dix alertes.

## Sous le capot

- **Rien ne se perd** : si le serveur ou la base s'arrête, les capteurs gardent leurs mesures et les renvoient dans l'ordre.
- **Rien en double** : deux détecteurs tournent en même temps et se partagent les capteurs. Si l'un tombe, l'autre continue.
- **Testé en vrai** : à chaque modification, un petit Kubernetes démarre, supprime le serveur puis la base, et vérifie qu'aucune mesure ne manque.
