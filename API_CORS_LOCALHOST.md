# Changement API requis : autoriser le site employé en développement local

## Contexte

Le site React des employés tourne localement sur `http://localhost:5173` et appelle directement l’API `https://api.flylights.space`.

La création d’une demande de compte compagnie (`POST /demandes/compagnie`) échoue dans le navigateur à cause de CORS. Le navigateur envoie d’abord une requête de pré-vérification `OPTIONS`; l’API répond actuellement `204`, mais sans `Access-Control-Allow-Origin` pour `http://localhost:5173`. Le navigateur bloque donc la requête avant l’envoi du POST.

## Changement demandé

Dans la configuration CORS de l’API, autoriser **temporairement et explicitement** les origines suivantes :

- `http://localhost:5173` — développement local
- conserver les origines de production déjà prévues : `https://flylights.space` et `https://www.flylights.space`

Pour les origines autorisées, prendre en charge les méthodes et en-têtes utilisés par le site :

- Méthodes : `GET`, `POST`, `PATCH`, `DELETE`, `OPTIONS`
- En-têtes : `Authorization`, `Content-Type`
- Répondre aux requêtes `OPTIONS` de pré-vérification sans exiger d’authentification.
- Ne pas activer les requêtes avec credentials/cookies : le site utilise `Authorization: Bearer <token>` et n’envoie pas de cookies.
- Ne pas renvoyer `Access-Control-Allow-Origin: *` si l’API utilise une liste d’origines autorisées; renvoyer l’origine exacte de la requête lorsqu’elle est permise.

Le cas observé est une requête préflight avec `Origin: http://localhost:5173`, `Access-Control-Request-Method: POST` et `Access-Control-Request-Headers: content-type`. Le contrôle CORS doit également fonctionner pour les appels authentifiés qui pré-déclarent `authorization`.

## Vérification

Depuis un terminal, vérifier le préflight de création de compte :

```sh
curl -i -X OPTIONS 'https://api.flylights.space/demandes/compagnie' \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```

La réponse doit autoriser l’origine locale, la méthode `POST` et l’en-tête `Content-Type`, par exemple :

```http
HTTP/2 204
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: GET, POST, PATCH, DELETE, OPTIONS
Access-Control-Allow-Headers: Authorization, Content-Type
Vary: Origin
```

Vérifier également le préflight d’un appel protégé :

```sh
curl -i -X OPTIONS 'https://api.flylights.space/me' \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: authorization'
```

Enfin, depuis le navigateur sur `http://localhost:5173`, soumettre une demande de compte de test et confirmer que le POST atteint l’API. Ne pas créer de compte réel sans autorisation.

## Avant la mise en production

Retirer `http://localhost:5173` de la liste d’origines autorisées. Garder uniquement les origines de production approuvées (`https://flylights.space` et, si nécessaire, `https://www.flylights.space`). Ne pas ajouter de proxy ou de contournement CORS côté frontend.
