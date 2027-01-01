# Compte rendu des tests — 2027-01-01

## Résultats réels

### `npm test`
- 7 fichiers de tests passés
- 24 tests passés

### `npm run test:coverage`
- Statements : 18,69 % (161/861)
- Branches : 20,93 % (166/793)
- Functions : 20,19 % (41/203)
- Lines : 19,59 % (144/735)
- 8 fichiers de tests passés; 24 tests passés

### Correction de la qualité des tests
Les anciens tests Company/Airport ont été remplacés par des tests des fonctions réelles exportées et des composants rendus. Les tests ne réécrivent plus les règles ni ne cherchent des chaînes dans le code source. Un test Profile augmente aussi la couverture réelle de cette page.

### Captures Playwright
- Chromium Playwright installé
- Serveur Vite démarré sur `127.0.0.1:5173`
- 68 captures PNG produites en public, compagnie et aéroport, desktop/mobile, clair/sombre

### `npm run lint`
- Passe sans erreur.

### `npm run build`
- Passe; Vite a produit `dist/`.
- Le bundle JavaScript principal faisait environ 328,35 kB non compressé.

### `npm audit --audit-level=high --omit=dev`
- 0 vulnérabilité trouvée.

## Docker
Non vérifié dans cet environnement : la commande `docker --version` a échoué car Docker n’est pas installé.

## Limites
- Les tests manuels avec comptes réels restent à effectuer par le propriétaire.
- Aucun workflow GitHub n’a encore été exécuté localement.
