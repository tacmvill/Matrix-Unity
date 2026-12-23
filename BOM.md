# Liste d'achats

Prix relevés en décembre 2026, en euros. « Payé » comprend la livraison et les frais.

## 1. Pièces mécaniques et outils (AliExpress)

| Photo | Pièce | Référence à choisir | Utilisé | Acheté | Prix article | Payé | Lien |
|:---:|---|---|:---:|:---:|---:|---:|:---:|
| <img src="docs/images/parts/roulement_6808.png" width="90"> | **Roulement 6808‑2RS** : rotation de l'écran | 40 × 52 × 7 mm | 1 | 1 | 4,99 | 10,99 | [Voir](https://www.aliexpress.com/item/1005008734457605.html) |
| <img src="docs/images/parts/doigt_indexage_m6.png" width="90"> | **Doigt d'indexage M6** : verrou de rotation | SS‑M6, inox, autobloquant, pointe Ø 4 mm | 1 | 1 | 1,69 | 12,54 | [Voir](https://www.aliexpress.com/item/1005012380476766.html) |
| <img src="docs/images/parts/molette_m6.png" width="90"> | **Molette étoile M6 × 30** : serrage de l'inclinaison | Tête Ø 31 mm | 1 | 5 | 3,53 | 3,54 | [Voir](https://www.aliexpress.com/item/1005010338432274.html) ou [équivalent](https://www.aliexpress.com/item/1005008100323451.html) (M6, tête 32 mm) |
| <img src="docs/images/parts/insert_quart_20.png" width="90"> | **Insert laiton 1/4"‑20** : fixation du trépied | Borgne, Ø 8 mm, longueur 8 mm | 1 | 20 | 5,39 | 8,39 | [Voir](https://www.aliexpress.com/item/1005012078346567.html) |
| <img src="docs/images/parts/trepied.png" width="90"> | **Mini trépied télescopique** | 33 cm, vis 1/4" | 1 | 1 | 6,29 | 12,29 | [Voir](https://www.aliexpress.com/item/1005008547845709.html) |
| <img src="docs/images/parts/vis_m3x14.png" width="90"> | **Vis M3 × 14** : achetées avant l'essai, remplacées par des M4 (§ 2) | Tête cylindrique 6 pans creux | 0 | 50 | 3,88 | 3,90 | [Voir](https://www.aliexpress.com/item/1005005565916556.html) |
| <img src="docs/images/parts/vis_m3x18.png" width="90"> | **Vis M3 × 18** : capot sur le support | Tête cylindrique 6 pans creux | 3 | 50 | 3,70 | 3,71 | [Voir](https://www.aliexpress.com/item/4001264685558.html) |
| <img src="docs/images/parts/kit_inserts_vis.png" width="90"> | **Kit inserts laiton et vis** M2, M2,5, M3, M4 | 1050 pièces | voir § 4 | 1 | 23,39 | 23,39 | [Voir](https://www.aliexpress.com/item/1005012034593865.html) |
| <img src="docs/images/parts/fer_inserts.png" width="90"> | **Fer à souder et pointes pour inserts** (outil) | Prise EU, pointes M2 à M8 | – | 1 | 14,79 | 17,79 | [Voir](https://www.aliexpress.com/item/1005007438450455.html) |
| | **Total** | | | | **67,65** | **96,54** | |

## 2. Reste à acheter

| Pièce | Quantité | Caractéristiques | Rôle |
|---|:---:|---|---|
| **Vis M4 × 8, tête fraisée** | 2 | Tête affleurante, 2,6 mm de haut maximum | Support de carte sur la matrice |
| **Vis M4 × 10, tête cylindrique** | 4 | 6 pans creux, tête Ø 7 mm | Robe sur la matrice |
| **Vis M4 × 12, tête cylindrique** | 4 | 6 pans creux, tête Ø 7 mm | Capot sur la matrice |
| **Écrou M6** | 1 | Standard, 10 mm sur plats | Logé dans la joue gauche, reçoit la molette |
| **Rondelle M6** | 1 | Standard | Sous la molette |
| **Film diffuseur ou de contraste** | 1 | Environ 324 × 164 mm, 0,5 mm maximum | Glissé devant les LED |
| **Chargeur USB‑C Power Delivery** | 1 | Sortie **20 V / 3 A**, 60 W ou plus | Alimentation |
| **Câble USB‑C vers USB‑C** | 1 | Prévu pour 60 W ou plus | Alimentation |

À vérifier avant de commander, car souvent fournis avec la matrice :

- nappe HUB75 à 16 broches ;
- câble d'alimentation 5 V, avec des cosses à œillet M3 côté carte.

En option, la carte a deux connecteurs prévus :

- CN2 (JST PH, 2 broches) pour un interrupteur en façade ;
- U8 (JST GH 1,25 mm, 5 broches) pour un micro déporté. La carte a déjà un micro soudé.

## 3. Électronique et impression

| Photo | Élément | Fournisseur | Détail | Prix |
|:---:|---|---|---|---:|
| <img src="docs/images/parts/matrice_hub75.png" width="110"> | **Matrice LED HUB75 P2.5**, 128 × 64, 320 × 160 mm | AliExpress, [voir](https://www.aliexpress.com/item/32835581013.html) | Article 40,79, livraison et frais compris : | 43,79 |
| | **PCB PIXELCORE S3** et composants | JLCPCB | [BOM JLCPCB](hardware/fabrication/PIXELCORE_S3_REV1.0_BOM_JLCPCB.csv) : 124 composants par carte. [**Prix, MOQ et stock à jour**](https://tacmvill.github.io/Matrix-Unity/prix/) | ≈ 387 les 5 cartes |
| | **9 pièces en MJF PA12 noir** | JLC3DP | [Fichiers STL](enclosure/stl/), devis pour environ 1 kg | 103,00 |

Le châssis arrière de la matrice change selon les lots. Sur celle reçue, les inserts prennent des vis **M4** : une M3 flotte dedans. Avant d'imprimer le boîtier, faire les [vérifications sur sa matrice](enclosure/README.md#avant-dimprimer).

**Total connu : 243,33 €** (mécanique et outils 96,54, matrice 43,79, impression 103,00), sans le PCB assemblé ni les pièces du § 2.

**PCB assemblé, estimation du 22 décembre 2026 pour 5 cartes** : composants 180 €, PCB nus 35 €, assemblage deux faces 172 €, soit environ 77 € par carte, hors TVA et livraison.

## 4. Visserie du montage

| Vis ou insert | Quantité | Où |
|---|:---:|---|
| Vis M4 × 12, tête cylindrique | 4 | Capot sur les inserts de la matrice |
| Vis M3 × 18 | 3 | Capot sur les colonnes du support |
| Vis M4 × 10, tête cylindrique | 4 | Robe sur la matrice |
| Vis M4 × 8, tête fraisée | 2 | Support sur la matrice |
| Vis M3 × 6 | 2 | Cosses 5 V et GND sur la carte |
| Vis M2 × 5 | 4 | Carte sur le support |
| Insert laiton M3 | 3 | Dans le support de carte |
| Insert laiton M2 | 4 | Dans le support de carte |
| Insert laiton 1/4"‑20 | 1 | Dans la semelle |

Les vis M4 se vissent dans la matrice. Les vis M2 et M3 courtes et les inserts M2 et M3 viennent du kit de 1050 pièces. Vérifier que ces longueurs y sont bien.
