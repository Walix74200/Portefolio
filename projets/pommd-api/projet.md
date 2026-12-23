---
titre: Livraisons Pommd'api
resume: L'application web d'une entreprise d'arboriculture, du coup de fil au magasin jusqu'à la caisse de pommes déposée devant la porte.
date: 2024 à 2026
piste: rouge
sommet: dent-doche
technos: [Python, Flask, SQLite, JavaScript, Leaflet, OSRM]
liens:
  - nom: Voir le code sur GitHub
    url: https://github.com/Walix74200/application-web-pommd-api
---

## Une journée de livraison, en un seul outil

Chaque semaine, l'entreprise appelle ses magasins, prend des commandes en caisses, remplit ses camions et part livrer. J'ai construit l'application qui suit tout ce chemin.

Elle sert à trois endroits : au bureau pour les commandes, au dépôt pour le chargement, et dans la poche des livreurs sur la route.

## Qui appeler aujourd'hui ?

Chaque magasin a ses jours d'appel, et chaque jour sa couleur. Les magasins à appeler remontent en haut de la liste. Celui qui n'a pas répondu passe dans « À rappeler », trié par heure.

![La liste des magasins, regroupés par jour d'appel](magasins.webp "Captures réalisées avec des magasins et des commandes inventés.")

## Charger le camion à l'envers

Le dernier magasin livré doit être le premier chargé, tout au fond. L'écran dessine le camion de la cabine à la porte, coche les caisses une par une et surveille le poids total.

![Le chargement d'un camion, de la cabine à la porte](chargement.webp)

## Trouver le meilleur ordre

Jusqu'à 14 magasins, l'application compare tous les ordres possibles sans jamais refaire deux fois le même calcul (programmation dynamique) : le résultat est le meilleur à coup sûr. Au-delà, elle part de plusieurs tournées et les améliore pas à pas.

À vous d'essayer : touchez la carte pour poser des magasins.

:::demo tournee:::

## Sur la route

Chaque livreur a son code et ne voit que sa tournée. Il ouvre la navigation, marque ses livraisons, et les heures d'arrivée suivantes se recalculent. Au bureau, on suit l'avance ou le retard de chaque camion.

![Les tournées du jour sur la carte](circuit.webp)

## Sous le capot

- **Serveur** : Python, Flask et SQLAlchemy, avec une base SQLite.
- **Interface** : JavaScript, HTML et CSS, sans framework, pensée pour les tablettes.
- **Cartes** : Leaflet et OpenStreetMap, trajets par la route avec OSRM, adresses avec la Géoplateforme de l'IGN.
- **Sécurité** : les codes d'accès ne sont jamais enregistrés en clair.
- **Export** : les commandes sortent en Excel, filtrées par période, magasin et variété.
