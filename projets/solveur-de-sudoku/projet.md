---
titre: Solveur de sudoku
resume: Deux algorithmes remplissent la même grille. Le premier avance case après case, le second choisit où écrire.
date: 2024, repris en 2026
piste: verte
sommet: mole
technos: [Python, Tkinter, Matplotlib]
liens:
  - nom: Voir le code sur GitHub
    url: https://github.com/Walix74200/Solveur_Sudoku
---

## Écrire, avancer, effacer

Pour remplir une grille, un ordinateur peut faire comme nous : écrire un chiffre permis, passer à une autre case, et effacer dès que ça bloque. Cette idée s'appelle le retour sur trace.

J'ai programmé deux versions. La méthode classique prend toujours la première case vide. La méthode optimisée cherche d'abord la case où il reste le moins de chiffres possibles.

## La course

Même grille, même rythme. En jaune, un chiffre essayé. En rose, un chiffre effacé.

:::demo sudoku:::

## 3 000 grilles plus tard

La méthode optimisée les résout toutes, avec 55 à 92 fois moins d'essais selon le niveau. La méthode classique dépasse le million d'essais sur 41 grilles.

Autre résultat : une grille difficile lui demande seulement 1,5 fois plus d'essais qu'une facile. Ce qui est facile pour nous ne l'est pas forcément pour un algorithme.

![Le nombre d'essais des deux méthodes, pour chaque niveau](comparaison.webp)

## Suivre chaque geste

Une fenêtre montre la résolution à la vitesse voulue. On peut mettre en pause, avancer d'un chiffre, ou revenir en arrière pour comprendre une erreur.

![La fenêtre du solveur, pendant et après la résolution](fenetre.webp)

## Sous le capot

- **Un seul moteur** : il donne la résolution geste par geste. La fenêtre, les mesures et les tests s'en servent tous.
- **Des bits plutôt que des listes** : les chiffres déjà pris dans une ligne tiennent dans 9 bits. Le calcul va 22 fois plus vite que dans ma première version.
- **Des tests** : chaque solution est comparée à la correction, sur les 3 000 grilles.
