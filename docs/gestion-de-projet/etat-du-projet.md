# État du projet

## Fonctionnalités faites
- Authentification employé par rôle
- Demandes de compte compagnie/aéroport
- Réinitialisation de mot de passe
- Création de lots de billets
- Consultation et annulation de billets
- Validation/refus/annulation côté aéroport
- Gestion du profil
- Mode clair/sombre

## Manques connus
- Aucun écran de scan QR des billets. L’API `POST /aeroport/billets/verifier` existe mais n’est pas intégrée.
- Les confirmations utilisent encore `window.confirm`/`window.prompt`.
- Les maquettes doivent être générées et archivée avec Playwright.

## Risques
- CORS local à ajouter temporairement côté API
- Dépendance à la disponibilité de l’API
- Hébergement Apache : `.htaccess` doit être appliqué
- Captures Playwright peuvent nécessiter l’installation du navigateur
