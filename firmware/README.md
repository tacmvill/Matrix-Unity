# Firmware

Le code reste à écrire. Le brochage de la carte est prêt dans [`include/pins.h`](include/pins.h).

Prévu :

- affichage HUB75 128 × 64 ;
- égaliseur à partir du micro I²S ;
- rotation automatique de l'affichage avec le BMI270 ;
- morceau en cours avec Spotify ;
- réglages et préréglages de l'ampli de guitare ;
- météo, agenda et scores par Wi‑Fi ;
- réponses courtes d'un assistant vocal, affichées sur la matrice.

Les mots de passe Wi‑Fi et les clés d'API iront dans `include/secrets.h`. Ce fichier est ignoré par Git : ne jamais les écrire ailleurs dans le code. Modèle à copier : [`include/secrets.example.h`](include/secrets.example.h).
