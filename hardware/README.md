# PIXELCORE S3, révision 1.0

Contrôleur de matrice LED HUB75 : 4 couches, 100,5 × 67 mm, épaisseur 1,6 mm.

![Routage du dessus](../docs/images/pcb_routage_dessus.jpg)

## Contenu

| Dossier ou fichier | Contenu |
|---|---|
| [`schematic.pdf`](schematic.pdf) | Schéma complet, 10 pages |
| [`kicad/`](kicad/) | Projet KiCad 9 et modèles 3D des composants |
| [`fabrication/`](fabrication/) | Gerbers et perçages, BOM, placement |

## Commander chez JLCPCB

1. Envoyer `PIXELCORE_S3_REV1.0_gerbers.zip`. Choisir **4 couches, 1,6 mm**.
2. Activer l'assemblage (PCBA) sur les **deux faces**.
3. Envoyer `PIXELCORE_S3_REV1.0_BOM_JLCPCB.csv` puis `PIXELCORE_S3_REV1.0_CPL_JLCPCB.csv`.
4. Vérifier les ruptures de stock sur la [page des prix](https://tacmvill.github.io/Matrix-Unity/prix/).
5. Contrôler l'orientation des composants dans l'aperçu avant de payer.

**Huit composants sont au dos de la carte** : le micro U2, le condensateur C27 et les résistances R23, R25, R26, R27, R28 et R29. En assemblage sur une seule face, il faut les souder à la main. Le micro U2 est le plus délicat, car ses pastilles sont sous le boîtier.

## Composants principaux

| Fonction | Composant |
|---|---|
| Microcontrôleur | ESP32‑S3‑WROOM‑1 N16R8 |
| Négociation USB‑C Power Delivery | HUSB238 (20 V, environ 3 A) |
| Protection d'entrée | TVS2200, eFuse MX26631DL |
| Convertisseur 5 V | SY8368A, 8 A |
| Convertisseur 3,3 V | AP63203 |
| Coupure du 5 V de la matrice | Fusible F1, TPS22990 commandé par l'interrupteur U14 |
| Adaptation 3,3 V vers 5 V | 2 × SN74AHCT245 |
| Afficheur 3 chiffres | CH455G, FJ3361AH |
| Accéléromètre et gyroscope | BMI270 |
| Microphone | ICS‑43434 |

## Brochage de l'ESP32‑S3

| Fonction | Broches |
|---|---|
| HUB75, couleurs | R1 IO1, G1 IO2, B1 IO4, R2 IO5, G2 IO6, B2 IO10 |
| HUB75, lignes | A IO11, B IO12, C IO13, D IO14, E IO15 |
| HUB75, contrôle | CLK IO16, LAT IO17, OE IO18 |
| I²C (BMI270, CH455G) | SDA IO8, SCL IO9 |
| Interruption BMI270 | IO7 |
| Micro I²S | BCLK IO38, WS IO39, DATA IO40 |
| LED RGB | R IO42, G IO41, B IO48 |
| Buzzer | IO47 |
| Boutons | UP IO43, DOWN IO44, BOOT IO0, RESET sur EN |
| Interrupteur en façade (CN2, en option) | IO21 |
| LED de debug | IO3 |
| USB | D− IO19, D+ IO20 |
| Libres | IO35, IO36, IO37, IO45, IO46 |

Sur le module N16R8, IO35 à IO37 servent à la PSRAM : ne pas les utiliser. UP et DOWN partagent les broches de l'UART0 : utiliser l'USB pour le moniteur série.

## À savoir

Les fichiers de fabrication sont la référence. Avant de lancer « Mettre à jour le PCB depuis le schéma », faire une copie du projet : quelques repères diffèrent encore entre les deux (par exemple `GND1` dans le schéma et `GND` sur le PCB), et les pastilles de la prise USB‑C n'y portent pas les mêmes numéros.
