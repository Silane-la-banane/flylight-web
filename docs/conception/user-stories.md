# User stories

## Employé de compagnie
1. **Créer un lot** — Je peux saisir le trajet, les horaires, le prix et les sièges. AC : les validations sont respectées; `src/pages/Company.jsx`.
2. **Voir les validations** — Je peux savoir quels aéroports doivent encore valider. AC : les compteurs et statuts sont affichés; `src/pages/Company.jsx`.
3. **Consulter les billets** — Je peux filtrer les billets par période, vente et validation. AC : les filtres produisent une liste paginée; `src/pages/Company.jsx`.
4. **Voir un billet** — Je peux consulter les détails techniques d’un billet. AC : aucune donnée voyageur n’est affichée; `src/pages/Company.jsx`.
5. **Annuler un billet** — Je peux annuler un billet futur non vendu ou vendu. AC : confirmation obligatoire; `src/pages/Company.jsx`.
6. **Annuler un vol** — Je peux annuler tout un vol avant son départ. AC : confirmation indiquant les remboursements; `src/pages/Company.jsx`.
7. **Relancer un remboursement** — Je peux relancer un remboursement en cours. AC : aucune relance automatique; `src/pages/Company.jsx`.
8. **Suivre les ventes** — Je peux voir les billets vendus et non vendus. AC : les compteurs viennent de l’API; `src/pages/Company.jsx`.
9. **Voir les vols passés** — Je peux filtrer l’historique. AC : filtre « Passés »; `src/pages/Company.jsx`.
10. **Gérer mon profil** — Je peux consulter mes informations. AC : session obligatoire; `src/pages/Profile.jsx`.

## Employé d’aéroport
11. **Valider un lot** — Je peux valider mon côté du contrôle. AC : la vente attend les deux validations; `src/pages/Airport.jsx`.
12. **Refuser avec motif** — Je peux refuser un vol avec un motif limité à 500 caractères. AC : refus confirmé; `src/pages/Airport.jsx`.
13. **Voir mes validations** — Je peux distinguer les vols validés par mon aéroport. AC : onglet dédié; `src/pages/Airport.jsx`.
14. **Annuler un vol** — Je peux annuler un vol futur validé. AC : confirmation avant appel; `src/pages/Airport.jsx`.
15. **Relancer un remboursement** — Je peux relancer le traitement d’un vol annulé. AC : action explicite; `src/pages/Airport.jsx`.
16. **Filtrer les vols** — Je peux suivre les statuts À traiter, En vente, Refusés, Annulés. AC : filtre serveur; `src/pages/Airport.jsx`.

## Accès et compte
17. Demander un compte compagnie; 18. demander un compte aéroport; 19. réinitialiser un mot de passe; 20. supprimer mon compte depuis le profil. AC correspondants dans `src/pages/PublicPages.jsx` et `src/pages/Profile.jsx`.
