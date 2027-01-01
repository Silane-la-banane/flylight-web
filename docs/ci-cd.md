# CI/CD

```mermaid
flowchart LR
  PUSH[Push / PR] --> LINT[ESLint]
  LINT --> TEST[Vitest + couverture]
  TEST --> BUILD[Vite build]
  BUILD --> ART[Artefacts coverage/dist]
  PUSH --> AUDIT[npm audit]
  PUSH --> DOCKER[Build Docker]
  TAG[Tag v*] --> ZIP[package-release.sh]
  ZIP --> RELEASE[Release GitHub]
```

Chaque rapport est lisible dans l’onglet Actions. Une erreur ESLint indique le fichier et la règle; les tests Vitest indiquent le test en échec; la couverture est publiée comme artefact; l’audit échoue à partir d’une vulnérabilité high en dépendances de production; Sonar est facultatif et ignoré sans `SONAR_TOKEN`.

Exemple réel local du 2027-01-01 : 8 fichiers de tests et 24 tests passent, lint et build passent, couverture globale lignes 19,59 %, Company 3,67 %, Airport 9,89 %, Profile 21,62 %, audit production 0 vulnérabilité.
