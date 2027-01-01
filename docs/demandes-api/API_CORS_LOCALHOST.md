# Changement API requis : autoriser le site employé en développement local

## Contexte
Le site React tourne localement sur `http://localhost:5173` et appelle `https://api.flylights.space`. Les pré-vérifications CORS pour `POST /demandes/compagnie` sont actuellement bloquées sans `Access-Control-Allow-Origin` pour cette origine.

## Changement demandé
Autoriser temporairement `http://localhost:5173` ainsi que les origines de production, avec les méthodes `GET`, `POST`, `PATCH`, `DELETE`, `OPTIONS` et les en-têtes `Authorization`, `Content-Type`. Les réponses `OPTIONS` ne doivent pas exiger d’authentification. Ne pas utiliser `*` ni ajouter les cookies; le frontend utilise uniquement `Authorization: Bearer`.

## Vérification
```sh
curl -i -X OPTIONS 'https://api.flylights.space/demandes/compagnie' \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type'
```
La réponse doit contenir l’origine exacte, les méthodes autorisées et les en-têtes `Authorization, Content-Type`.

## Avant production
Retirer `http://localhost:5173` de `CORS_ORIGINS`; conserver uniquement les origines approuvées.
