# Enchaînement des pages

```mermaid
flowchart TD
  ROOT[/] -->|authentifié| EMP{Rôle}
  ROOT -->|anonyme| LOGIN[/connexion]
  EMP -->|compagnie| COMP[/compagnie]
  EMP -->|aéroport| AIR[/aéroport]
  LOGIN --> RESET[/mot-de-passe-oublie]
  RESET --> RESETPAGE[/reinitialiser-mot-de-passe]
  LOGIN --> ACCOUNT[/demander-un-compte]
  ACCOUNT --> AC[/demander-un-compte/compagnie]
  ACCOUNT --> AA[/demander-un-compte/aeroport]

  COMP --> NEW[/compagnie/nouveau-lot]
  COMP --> TICKETS[/compagnie/billets]
  TICKETS --> DETAIL[/compagnie/billets/:id]
  COMP --> PROFILE[/profil]
  AIR --> PROFILE

  PROFILE -->|RequireEmployee| AUTH{Session valide}
  AUTH -->|oui| PROFILE
  AUTH -->|non| LOGIN

  COMP -->|RequireRole compagnie| COMP
  AIR -->|RequireRole aéroport| AIR
  WRONG{Employé sur mauvais rôle} -->|compagnie| COMP
  WRONG -->|aéroport| AIR
```
