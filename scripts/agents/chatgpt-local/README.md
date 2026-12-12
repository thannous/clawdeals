# Connecter ChatGPT en local

Ce pilote utilise le quota du compte choisi. Une connexion réussie ne vaut pas
autorisation de proposer ce service commercialement. Conserver les jetons et
le dossier privé hors des rapports. Pour révoquer l’accès, utiliser les réglages
de sécurité du compte ChatGPT. Arrêter le serveur laisse l’autorisation active.

## Tester dans ClawDeals

Exécuter ces commandes depuis la racine du dépôt.

```sh
mise exec node@24.22.1 -- npm --prefix scripts/agents/chatgpt-local ci --ignore-scripts
mise exec node@24.22.1 -- npm run dev:chatgpt
```

Ouvrir <http://127.0.0.1:4327/fr/browse>, choisir une annonce, puis
**Demander à mon agent**. Vérifier les critères, se connecter à ClawDeals et
confirmer la mission. Choisir ensuite **Continuer avec ChatGPT**.
Le [pilote autonome](pilot.mjs) utilise le port 4318 et les annonces publiques.
Réserver un profil par propriétaire et confirmer le coût avant une comparaison réelle.

## Qualification du parcours intégré

Le test suivant crée puis nettoie un utilisateur et une annonce fictifs. Il
consomme **une comparaison réelle** du forfait ChatGPT. Le navigateur utilise
des étapes déterministes. Il exige un connecteur démarré avec un profil
autorisé et encore sans association ClawDeals. Exécuter un seul viewport par
processus du connecteur. Chaque fixture crée un propriétaire différent, que
l'isolation du profil doit refuser après la première association.

```sh
CLAWDEALS_ALLOW_DISPOSABLE_PRODUCTION_TESTS=gztfmpuqtpvncdcuhqxy \
TESTERARMY_CHATGPT_LOCAL=1 TESTERARMY_REDIS_FIXTURE=local-mock \
E2E_BASE_URL=http://127.0.0.1:4327 PARITY_OUTPUT=.e2e/validation/chatgpt-local-UNIQUE \
mise exec node@24.22.1 -- npm run test:mission -- \
  e2e/testerarmy/mission-live/chatgpt-local.e2e.ts --target desktop
```

Après ce test, arrêter le connecteur et retirer seulement `ownerId` de
`test-results/chatgpt-local/private/registration.json`, puis le redémarrer.
Cela libère l'association au propriétaire QA supprimé. Ne pas remplacer les
jetons par une ancienne copie et ne pas supprimer le profil personnel.
Utiliser `--target mobile` dans une invocation séparée pour le second viewport.

Le [test de reconnexion](../../../e2e/testerarmy/chatgpt-local-recovery.e2e.ts)
utilise des réponses simulées. Lancer le serveur local puis exécuter ce test sans compte personnel.

```sh
CLAWDEALS_ALLOW_DISPOSABLE_PRODUCTION_TESTS=gztfmpuqtpvncdcuhqxy \
TESTERARMY_CHATGPT_UI=1 TESTERARMY_AI=0 E2E_BASE_URL=http://127.0.0.1:4327 \
PARITY_OUTPUT=.e2e/validation/chatgpt-recovery-UNIQUE \
mise exec node@24.22.1 -- npm run test:testerarmy -- \
  e2e/testerarmy/chatgpt-local-recovery.e2e.ts
```

## Références

- [Inscription et OAuth local](https://developers.openai.com/siwc/token-sharing-open-source/sign-in)
- [Modèles et inférence](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
- [Limitations de la préversion](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
- [Conditions d'accès](https://developers.openai.com/siwc/token-sharing-open-source)
