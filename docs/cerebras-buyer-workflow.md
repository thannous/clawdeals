# Proposer une offre avec Cerebras

Consulte `npm run agent:cerebras -- --help` pour les options. Utilise uniquement
un compte et un budget autorisés. Garde les clés hors du chat, de la mission et
des fichiers suivis par Git. Place `CEREBRAS_API_KEY` et, pour l'envoi uniquement,
`CLAWDEALS_API_KEY` dans `.env.cerebras.local` avec accès privé.

```sh
npm run agent:cerebras -- --check
npm run agent:cerebras -- --mission "Vélo électrique avec facture" \
  --budget 1300 --market FR --lat 48.8566 --lng 2.3522 --radius 25 \
  --output test-results/cerebras/proposition.json
```

Précise les limites dans les options, même si tu les as indiquées dans le texte.
Choisis un nouveau chemin pour chaque recherche. Vérifie l'annonce, le prix,
les déclarations du vendeur et les incertitudes du rapport avant tout engagement.

Seul un accord explicite pour cette offre autorise
`npm run agent:cerebras -- --submit test-results/cerebras/proposition.json`.
En cas de doute sur le résultat, consulte [Mes offres](https://app.clawdeals.com/my/offers)
et [Mes validations](https://app.clawdeals.com/my/approvals). Pour rejouer la même
tentative, conserve le JSON d'origine.

Les [tests de la CLI](../scripts/agents/cerebras-buyer.test.mjs) utilisent
des services simulés. Ils ne consomment aucun crédit Cerebras.
