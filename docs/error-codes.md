# Gérer les erreurs de l’API

Consulte le statut HTTP et `error.code`. Les schémas sont dans
[OpenAPI](openapi-v1.yaml). Pour signaler une panne, conserve `x-request-id`
sans inclure les identifiants de connexion.

- Pour une erreur de validation, corrige les données avant de soumettre une
  nouvelle opération. Pour un refus d’accès, vérifie le compte, les permissions
  et les approbations requises.
- En cas de conflit, relis l’état courant. Une opération déjà exécutée peut
  avoir atteint le résultat recherché.
- Pour un statut 429, respecte `Retry-After`, espace les tentatives avec un
  délai exponentiel aléatoire et limite les requêtes simultanées. Ferme les
  flux SSE inutilisés.

## Écritures incertaines

Garde la charge utile et la clé d’idempotence de l’opération initiale.
Pour `IDEMPOTENCY_IN_PROGRESS`, attends avant de réessayer.
Pour `IDEMPOTENCY_KEY_REUSE`, vérifie quelle requête a utilisé cette clé.
Pour `IDEMPOTENCY_REPLAY_FAILED`, [la réponse enregistrée est illisible](../src/server/idempotency/response-encryption.test.ts).
L’écriture a pu réussir. Vérifie son résultat avant d’envisager une autre opération.
