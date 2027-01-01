# Plan de tests

## Objectifs
Vérifier les routes, la gestion de session, les règles métier employé, les appels API, la sécurité statique et les builds.

## Périmètre
`src/api.js`, `src/auth.jsx`, `src/App.jsx`, pages compagnie/aéroport, pages publiques et configuration `.htaccess`.

## Environnement
- Node.js 22
- Vite 6
- Vitest, jsdom, Testing Library
- Navigateur Playwright pour les captures
- Docker optionnel pour le serveur nginx

## Cas automatisés
| ID | Type | Description | Résultat attendu | Fichier |
|---|---|---|---|---|
| A01 | Auto | Jeton sessionStorage envoyé | Authorization Bearer | src/api.test.js |
| A02 | Auto | 401 expire la session | Jeton effacé + événement | src/api.test.js |
| A03 | Auto | Réseau coupé et erreurs HTTP | Messages adaptés | src/api.test.js |
| AUTH01 | Auto | Voyageur refusé | /logout + message employé | src/auth.test.jsx |
| AUTH02 | Auto | Rôle déduit | compagnie/aéroport | src/auth.test.jsx |
| APP01 | Auto | Gardes de routes | Redirections correctes | src/App.test.jsx |
| LOT01 | Auto | Quantité, carbone, sièges, UTC | Valeurs invalides refusées | src/pages/Company.test.jsx |
| AP01 | Auto | Confirmations et motif | 3 confirmations + motif ≤500 | src/pages/Airport.test.jsx |
| PUB01 | Auto | Token URL et demandes | URL nettoyée + champs présents | src/pages/PublicPages.test.jsx |
| SEC01 | Auto | Interdictions statiques/CSP | Aucun motif interdit | src/security.test.js |
| LOT02 | Auto | Règles réelles quantité/carbone/sièges | Fonctions exportées retournent les résultats attendus | src/pages/Company.test.jsx |
| AP02 | Auto | Carte aéroport | Boutons/actions par onglet | src/pages/Airport.test.jsx |
| PROF01 | Auto | Profil employé | Informations et suppression affichées | src/pages/Profile.test.jsx |

## Cas manuels
Demande de compte, connexion, création d’un lot, validation par les deux aéroports, annulation d’un vol, relance remboursement, réinitialisation mot de passe.

## Critères
`npm test` passe, `npm run build` passe, couverture mesurée, aucun test ne cache une erreur réelle.
