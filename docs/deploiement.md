# Déploiement Bluehost

## Prérequis
Node.js 22, npm, accès FTP/SFTP ou gestionnaire de fichiers Bluehost.

## Variables
`VITE_API_BASE_URL` vaut par défaut `https://api.flylights.space`; voir `.env.example`.

## Étapes
1. `npm ci`
2. `npm run lint`
3. `npm test`
4. `npm run build`
5. Contrôler `dist/index.html`, `dist/.htaccess` et les fichiers `assets/`.
6. Archiver le déploiement précédent.
7. Envoyer le contenu de `dist/` à la racine du site, sans envoyer le dossier `dist/` lui-même.
8. Vérifier que le fichier caché `.htaccess` est présent.

## Vérifications post-déploiement
- HTTPS actif
- `www.flylights.space` redirige vers le domaine nu
- `/connexion` et une sous-page se chargent directement
- CSP, X-Frame-Options et nosniff présents
- une vraie connexion sans erreur CORS

## Retour arrière
Conserver une archive horodatée du déploiement précédent et restaurer son contenu à la racine, puis vérifier `.htaccess`.

## Checklist
- `[ ]` origines localhost retirées du CORS API
- `[ ]` aucun compte de test actif
- `[ ]` aucun jeton dans les logs
