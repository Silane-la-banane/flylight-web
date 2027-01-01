# Checklist d'accessibilité RGAA

| Page | Point | Statut | Fichier |
|---|---|---|---|
| Toutes | Navigation clavier sur liens et boutons | Conforme | src/App.jsx, src/shared.jsx |
| Toutes | Contrastes clair/sombre | À corriger | src/styles.css, src/shared.jsx |
| Toutes | Messages d’erreur annoncés via `role=alert` | Conforme | src/shared.jsx |
| Connexion | Libellés mail/mot de passe | Conforme | src/pages/PublicPages.jsx |
| Demandes | Champs obligatoires et libellés | Conforme | src/pages/PublicPages.jsx |
| Création lot | Erreurs visibles et champs associés | À corriger | src/pages/Company.jsx |
| Aéroport | Onglets avec `aria-pressed` | Conforme | src/pages/Airport.jsx |
| Confirmation | `window.confirm`/`window.prompt` | À corriger | src/pages/Company.jsx, src/pages/Airport.jsx |

`window.confirm` est utilisé pour les actions irréversibles. Il bloque le navigateur et sa présentation n’est pas entièrement contrôlable; il doit être remplacé ultérieurement par un dialogue accessible avec titre, description, focus initial sur Annuler, piégeage du focus et fermeture avec Échap. Le remplacement n’a pas été demandé dans cette phase.
