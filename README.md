# Matrix Unity

**Un écran LED de décoration qui affiche ta journée : la météo, l'agenda, la musique en cours, le score du match ou les réglages d'un ampli guitare.**

![Matrix Unity dans une maison](docs/images/matrix_unity.gif)

[**Voir le film**](https://tacmvill.github.io/Matrix-Unity/media/MATRIX_UNITY_film_1080p.mp4) (1 min 13, avec le son) · [**Ouvrir la simulation 3D**](https://tacmvill.github.io/Matrix-Unity/simulation/) (dans le navigateur, rien à installer)

> **In short.** Matrix Unity is a decorative 128×64 LED display for the home: weather, calendar, music, live scores or guitar amp settings. It is built around a custom ESP32‑S3 board (USB‑C Power Delivery, 5 V / 8 A buck, microphone, IMU), with a 3D‑printed enclosure that tilts and rotates from landscape to portrait. The hardware is designed and ordered; the firmware is still to be written. Designed by Théo‑Alexandre Villand, student at ECE Paris.

**Sommaire** : [À quoi ça sert](#à-quoi-ça-sert) · [Comment l'utiliser](#comment-lutiliser) · [Ce qui a été réalisé](#ce-qui-a-été-réalisé) · [Les étapes](#les-étapes) · [La technique](#la-technique) · [Construire le sien](#construire-le-sien)

## À quoi ça sert

C'est un objet de déco, posé sur un bureau, un plan de travail, une table de nuit ou un ampli. Il montre une information utile d'un coup d'œil, sans sortir son téléphone. Le reste du temps, il affiche une animation qui habille la pièce.

| | |
|---|---|
| ![Cuisine](docs/images/lieux/cuisine_matin.jpg) **Dans la cuisine** : la météo avant de sortir, et s'il faut un parapluie | ![Bureau le matin](docs/images/lieux/bureau_matin.jpg) **Au bureau** : l'agenda du jour, à la verticale |
| ![Salon](docs/images/lieux/salon_match.jpg) **Dans le salon** : le score du match en direct | ![Studio](docs/images/lieux/studio_musique.jpg) **Au studio** : les réglages de l'ampli, lisibles de loin |
| ![Bureau le soir](docs/images/lieux/bureau_soir.jpg) **Le soir** : le morceau en cours, avec un égaliseur qui suit le son | ![Chambre](docs/images/lieux/chambre_nuit.jpg) **Dans la chambre** : l'heure et la Terre vue de nuit |

Ces images sont des **rendus 3D** : l'objet est en cours de fabrication. Les affichages montrés sont ceux prévus pour le programme.

[![Voir le film](docs/images/film.jpg)](https://tacmvill.github.io/Matrix-Unity/media/MATRIX_UNITY_film_1080p.mp4)

*Cliquer sur l'image pour lancer le film.*

## Comment l'utiliser

| Étape | Geste |
|---|---|
| **1. Poser** | Déplier le trépied et régler sa hauteur, de 8,5 à 33 cm. |
| **2. Brancher** | Un seul câble USB‑C, sur un chargeur Power Delivery 20 V / 3 A (60 W ou plus). |
| **3. Allumer** | Mettre l'interrupteur ON/OFF en marche, à l'arrière. |
| **4. Incliner** | Desserrer la molette, choisir un cran de 0 à 15°, resserrer. |
| **5. Tourner** | Tirer le doigt d'indexage, faire pivoter l'écran de 90°, relâcher : il se bloque en paysage ou en portrait. |
| **6. Choisir l'affichage** | *À venir avec le programme.* L'écran se connectera en Wi‑Fi et les boutons UP et DOWN sont à l'arrière. |

Quand on tourne l'écran, l'accéléromètre permettra à l'affichage de passer tout seul de paysage à portrait.

| Tourner et verrouiller | Régler la hauteur |
|---|---|
| ![Molette et doigt d'indexage à l'arrière](docs/images/dos_rotation.jpg) | ![Sur son trépied](docs/images/sur_trepied.jpg) |

## Ce qui a été réalisé

| Domaine | Travail |
|---|---|
| **Électronique** | Schéma de 10 pages et carte 4 couches de 100,5 × 67 mm sous KiCad, 124 composants, autour d'un ESP32‑S3 |
| **Alimentation** | USB‑C Power Delivery en 20 V, protection par eFuse, convertisseur 5 V / 8 A pour la matrice et 3,3 V pour la logique |
| **Capteurs et interface** | Micro numérique, accéléromètre et gyroscope 6 axes, afficheur 3 chiffres, buzzer, LED RGB et boutons |
| **Mécanique** | Boîtier de 9 pièces à imprimer en 3D, rotation sur roulement avec verrou à deux positions, inclinaison par crans, pied sur trépied |
| **Fabrication** | Gerbers, liste des composants et fichier de placement pour l'assemblage, STL, [liste d'achats chiffrée](BOM.md) |
| **Outils** | [Simulation 3D interactive](https://tacmvill.github.io/Matrix-Unity/simulation/) et [relevé automatique des prix et des stocks](https://tacmvill.github.io/Matrix-Unity/prix/) des composants, avec GitHub Actions |

## Les étapes

| | Étape | État |
|:---:|---|---|
| 1 | Définir l'usage, la taille et les affichages | Terminé |
| 2 | Schéma et routage de la carte, révision 1.0 | Terminé |
| 3 | Boîtier, rotation et pied | Terminé |
| 4 | Vérification de l'ensemble en 3D : simulation et film | Terminé |
| 5 | Commande de la carte, des pièces et de l'impression 3D | **Commandé** |
| 6 | Mesures sur la vraie matrice : [boîtier corrigé](enclosure/README.md#révision-du-23-décembre-2026) et vis M4 | En cours |
| 7 | Test de la carte seule, puis [montage](docs/ASSEMBLY.md) | À venir |
| 8 | [Programme de l'ESP32](firmware/README.md) : LED, Wi‑Fi, affichages | À venir ([brochage prêt](firmware/include/pins.h)) |
| 9 | Photos et vidéo du vrai objet, corrections pour la révision suivante | À venir |

## La technique

| | |
|---|---|
| **Écran** | Matrice HUB75 P2.5, 128 × 64 pixels (8 192 LED), 320 × 160 mm |
| **Carte** | PIXELCORE S3, ESP32‑S3 N16R8, 4 couches, 100,5 × 67 mm |
| **Alimentation** | Un seul câble USB‑C, Power Delivery 20 V / 3 A |
| **Capteurs** | Microphone numérique, accéléromètre et gyroscope 6 axes |
| **Boîtier** | 9 pièces imprimées en PA12 noir (MJF) |
| **Pied** | Trépied télescopique de 8,5 à 33 cm, inclinaison de 0 à 15°, rotation paysage / portrait |

### La matrice LED

| Avant | Arrière |
|---|---|
| ![Matrice, face avant](docs/images/matrice_avant.jpg) | ![Matrice, face arrière](docs/images/matrice_arriere.jpg) |

Photos : [page du vendeur](https://www.aliexpress.com/item/32835581013.html).

### La carte PIXELCORE S3

| Dessus | Dessous |
|---|---|
| ![PCB dessus](docs/images/pcb_dessus.jpg) | ![PCB dessous](docs/images/pcb_dessous.jpg) |

```mermaid
flowchart LR
  USB[USB-C] --> PD[HUSB238<br/>négociation 20 V] --> EF[MX26631DL<br/>eFuse] --> BUCK[SY8368A<br/>5 V, 8 A]
  BUCK --> SW[Fusible + TPS22990] --> LED[Matrice 5 V]
  PD --> LDO[AP63203<br/>3,3 V] --> ESP[ESP32-S3]
  ESP --> LVL[2 x SN74AHCT245<br/>3,3 V vers 5 V] --> HUB[HUB75]
  MIC[Micro ICS-43434] --> ESP
  IMU[IMU BMI270] --> ESP
  ESP --> SEG[CH455G<br/>afficheur 3 chiffres]
  ESP --> BUZ[Buzzer et LED RGB]
```

- [Schéma en PDF](hardware/schematic.pdf)
- [Projet KiCad 9](hardware/kicad/) (modèles 3D inclus)
- [Fichiers de fabrication JLCPCB](hardware/fabrication/) : Gerbers, BOM, placement
- [Guide de commande et brochage](hardware/README.md)
- [**Prix, MOQ et stock des composants**](https://tacmvill.github.io/Matrix-Unity/prix/), relevés toutes les heures chez JLCPCB

### Le boîtier

![Vue éclatée](docs/images/vue_eclatee_arriere.jpg)

| Intérieur | Verrou de rotation, en coupe |
|---|---|
| ![Intérieur](docs/images/interieur_transparent.jpg) | ![Verrou](docs/images/verrou_rotation_coupe.jpg) |

La tête tourne dans un roulement 6808. Un doigt d'indexage la bloque en paysage ou en portrait : on tire, on tourne, on relâche. L'inclinaison se règle par crans de 5° avec une molette.

- [Fichiers STL et réglages d'impression](enclosure/)
- [Guide d'assemblage](docs/ASSEMBLY.md)

## Construire le sien

1. Lire la [liste d'achats complète](BOM.md), avec photos, liens et prix.
2. Commander la carte avec les fichiers de [`hardware/fabrication`](hardware/fabrication/).
3. Contrôler les [mesures de sa matrice](enclosure/README.md#avant-dimprimer), puis imprimer les 9 pièces de [`enclosure/stl`](enclosure/stl/).
4. Suivre le [guide d'assemblage](docs/ASSEMBLY.md).

## Simulation 3D

**[Ouvrir la simulation en ligne](https://tacmvill.github.io/Matrix-Unity/simulation/)**

Le dossier [`simulation`](simulation/) contient le modèle 3D interactif. On peut tourner autour de l'objet, le déplacer, l'éclater, l'incliner, le passer à la verticale et régler la hauteur du pied. Pour la lancer depuis son ordinateur :

```bash
cd simulation
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## Organisation du dépôt

```
hardware/     schéma, projet KiCad, fichiers de fabrication
enclosure/    pièces à imprimer en 3D
firmware/     brochage de l'ESP32 (code à venir)
simulation/   modèle 3D interactif (page web)
media/        film de présentation
prix/         prix des composants, relevés automatiquement
docs/         guide d'assemblage et images
BOM.md        liste d'achats, liens et prix
LICENSE       conditions de réutilisation
```

## Licence

© 2026 Théo‑Alexandre Villand, étudiant à l'ECE Paris. Projet sous licence [**CC BY‑NC 4.0**](LICENSE).

| Vous pouvez | Vous devez | Vous ne pouvez pas |
|---|---|---|
| Fabriquer, copier, modifier et partager le projet | Citer **Théo‑Alexandre Villand** et mettre le lien de ce dépôt | L'utiliser à des fins commerciales |
| | Mettre le lien de la licence et indiquer ce que vous avez modifié | Faire croire que l'auteur approuve votre version |

Une petite modification n'en fait pas votre projet : l'auteur d'origine doit toujours être cité.

*In short: free to build, modify and share for non‑commercial use, with credit to Théo‑Alexandre Villand, a link to this repository and a note of your changes.*

## Crédits

La licence ci‑dessus couvre le travail de l'auteur. Elle ne couvre pas :

- la musique du film, la pochette d'album, les logos de clubs, les photos de démonstration et les photos de produits, qui restent la propriété de leurs auteurs et servent uniquement d'illustration ;
- les modèles 3D de composants (EasyEDA / LCSC) et les bibliothèques three.js et Manifold, qui gardent leurs propres licences ;
- certains objets du décor dans les images et le film (canapé et pouf, plantes, lunettes, plat d'olives), par Eric Chadwick, tirés de [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ; éclairages et textures de décor de [Poly Haven](https://polyhaven.com) et [ambientCG](https://ambientcg.com), en CC0.
