# Matrix Unity

**Un écran LED connecté 128 × 64 pixels, avec sa carte électronique, son boîtier imprimé en 3D et son pied orientable.**

![Matrix Unity en images](docs/images/matrix_unity.gif)

🎬 [**Voir le film**](media/MATRIX_UNITY_film_1080p.mp4) (53 s, 1080p, avec le son)

🧊 [**Ouvrir la simulation 3D**](https://tacmvill.github.io/Matrix-Unity/simulation/) (dans le navigateur, rien à installer)

> **In short.** Matrix Unity is a 128×64 HUB75 LED display built around a custom ESP32‑S3 board (USB‑C Power Delivery, 5 V / 8 A buck, microphone, IMU), with a 3D‑printed enclosure that tilts and rotates from landscape to portrait. This repository holds the KiCad project, fabrication files, STL files, full bill of materials and an interactive 3D simulation. Designed by Théo‑Alexandre Villand, student at ECE Paris.

## Le projet

| | |
|---|---|
| **Écran** | Matrice HUB75 P2.5, 128 × 64 pixels, 320 × 160 mm |
| **Carte** | PIXELCORE S3, ESP32‑S3 N16R8, 4 couches, 100,5 × 67 mm |
| **Alimentation** | Un seul câble USB‑C, Power Delivery 20 V / 3 A |
| **Capteurs** | Microphone numérique, accéléromètre et gyroscope 6 axes |
| **Boîtier** | 9 pièces imprimées en PA12 noir (MJF) |
| **Pied** | Trépied télescopique de 8,5 à 33 cm, inclinaison de 0 à 15°, rotation paysage / portrait |

Ce que l'écran doit afficher : morceau en cours sur Spotify, spectre audio en direct (FFT), réglages et préréglages de l'ampli de guitare, réponses courtes d'un assistant vocal, météo, agenda, scores de sport, aquarium. Quand on tourne l'écran, l'accéléromètre permet de passer l'affichage de paysage à portrait.

| | |
|---|---|
| ![Assistant](docs/images/ecran_assistant.jpg) | ![Basket](docs/images/ecran_basket.jpg) |
| ![Ampli de guitare](docs/images/ecran_ampli_horizontal.jpg) | ![Ampli de guitare en portrait](docs/images/ecran_ampli_vertical.jpg) |
| ![Aquarium](docs/images/ecran_aquarium.jpg) | ![Agenda en portrait](docs/images/ecran_agenda_vertical.jpg) |

## Avancement

| Partie | État |
|---|---|
| Schéma et PCB, révision 1.0 | ✅ Conçus, fichiers de fabrication prêts |
| Boîtier et pied | ✅ Conçus, STL prêts |
| Simulation 3D et film | ✅ Terminés |
| Fabrication et assemblage | ⏳ En cours |
| Firmware ESP32 | 🔜 À écrire ([brochage prêt](firmware/include/pins.h)) |

Les images de l'objet assemblé sont des **rendus 3D**.

## La matrice LED

| Avant | Arrière |
|---|---|
| ![Matrice, face avant](docs/images/matrice_avant.jpg) | ![Matrice, face arrière](docs/images/matrice_arriere.jpg) |

Photos : [page du vendeur](https://www.aliexpress.com/item/32835581013.html).

## La carte PIXELCORE S3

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

## Le boîtier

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
3. Imprimer les 9 pièces de [`enclosure/stl`](enclosure/stl/).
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
- les modèles 3D de composants (EasyEDA / LCSC) et les bibliothèques three.js et Manifold, qui gardent leurs propres licences.
