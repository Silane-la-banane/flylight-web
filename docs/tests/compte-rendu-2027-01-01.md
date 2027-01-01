# Compte rendu des tests — 2027-01-01

## Résultats réels

### `npm test`
- 7 fichiers de tests passés
- 22 tests passés

### `npm run test:coverage`
- Statements : 13,88 % (118/850)
- Branches : 11,12 % (87/782)
- Functions : 11,55 % (23/199)
- Lines : 14,34 % (104/725)
- 7 fichiers de tests passés; 22 tests passés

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
- Les captures Playwright ne sont pas présentes; elles nécessitent un serveur Vite actif et l’installation du navigateur Playwright.
- Aucun workflow GitHub n’a encore été exécuté localement.
