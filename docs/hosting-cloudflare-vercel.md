# Hosting: Landing Cloudflare, App Vercel

Objectif: garder la landing SEO sur Cloudflare (`clawdeals.com`) et mettre la partie applicative sur Vercel (`app.clawdeals.com`).

Ce repo reste une seule app Next.js (Pages Router). La separation se fait via:
- DNS (2 hosts).
- Variables d'environnement (marketing vs app).
- `workers/edge-router.ts` (routing/redirects au niveau Cloudflare).
- `next.config.js` / `config/host-redirects.js` (redirections declaratives entre domaines cote Vercel).
- `src/proxy.ts` (racines `/`, `/en`, `/fr`, `/es` uniquement: entree app et choix de langue).

## Current development topology (2026-09-28)

- Vercel project `clawdeals` serves `https://app.clawdeals.com`. Since 2026-10-07, `vercel.json` disables automatic Git deployments from `main`, and since 2026-10-09 from every branch: previews are not used, and branch pushes counted against the Vercel Hobby limit of 100 deployments a day. Publish the exact `main` commit explicitly, on thanh's go, only once this gate passed on that same SHA. Checks run locally under the common delivery rule (`AGENTS.md`); remote CI runs on manual dispatch only:
  - `npm run verify:release` passed on that exact `main` commit. A PR merged on GitHub creates a new commit: run it on the merged `main` head before publishing. It runs every PR check again on that commit (a release reuses nothing), and adds the Next.js build, the Worker dry-run bundle and the historical browser corpus.
  - Run the corpus locally where you run `verify:release`; if this machine cannot, say so. A run on the verified commit can be cited with `npm run verify:release -- --external historical-corpus="owner-machine: <host> <note> on <SHA>"`.

  The Cloudflare router continues proxying this Vercel origin and needs no deployment for a Next.js-only update.
- The owner confirms that production currently has no real users and contains disposable fictitious data. Development validation may create, modify, and delete test data there; no staging promotion is required. See `AGENTS.md` for the scope of this authorization.
- Vercel project `clawdeals-staging` and its deployments were deleted on 2026-09-28. Its former `https://sandbox.clawdeals.com` endpoint is retired; do not use it as a test target.
- This removal concerns the Vercel project only; it does not establish deletion of external databases, Redis services, or DNS records.
- Existing production-target guards may still block tests; adapt them explicitly for the authorized development phase when working on test tooling. Revisit the policy before introducing real users or real data.

## Cible des domaines

- Marketing (Cloudflare Edge Router + upstream Vercel): `https://clawdeals.com` (+ `https://www.clawdeals.com` qui redirige vers l'apex).
- App (Vercel): `https://app.clawdeals.com`

Routage attendu:
- `www.clawdeals.com/*` redirige vers `clawdeals.com/*` (308).
- Les sections app (`/deals`, `/console`, `/auth`, `/start`, `/settings`, `/developer`, `/dev`, `/claim`, `/device`, `/pair`) redirigent vers `app.clawdeals.com` (308).
- `/en/*` sur les hosts marketing redirige vers le chemin anglais canonique sans prefixe (308).
- `clawdeals.com/api/*` est proxifie vers `app.clawdeals.com/api/*` (pas de redirect, pour conserver les flows browser same-origin), sauf le chemin exact `/api/mcp` traite par le Worker et desactive par defaut.
- Le reste de `clawdeals.com/*` est proxifie vers `MARKETING_ORIGIN`.
- `app.clawdeals.com/` redirige vers l'entree app (`APP_ENTRY_PATH`, par defaut `/start`).
- `*.vercel.app/*` redirige vers `clawdeals.com` ou `app` (308) pour eviter du contenu non-canonique.

## Setup Vercel (app.clawdeals.com)

1. Vercel > Project `clawdeals` > Domains: ajouter `app.clawdeals.com`.
2. Cloudflare DNS: creer un record `CNAME` `app` vers la cible indiquee par Vercel (souvent `cname.vercel-dns.com`).
3. Re-deployer (ou attendre la verification).
4. Conserver `regions: ["dub1"]` dans `vercel.json`; c'est le réglage durable des Functions, colocalisé avec le Supabase de production en Irlande (`eu-west-1`).

Note SSE: si tu utilises le live feed (`/console/live-feed`) en production, evite de mettre Cloudflare "proxied" devant `app` tant que tu n'as pas verifie le comportement des connexions longues.

## Variables d'environnement

### Vercel Production (`main`)

- `APP_HOST=app.clawdeals.com`
- `MARKETING_HOSTS=clawdeals.com`
- `NEXT_PUBLIC_APP_URL=https://app.clawdeals.com`
- `APP_ENTRY_PATH=/start` (recommended pour self-serve dev; sinon `/deals` ou `/console`)
- `SUPABASE_URL=<SUPABASE_URL_PROD>`
- `SUPABASE_SERVICE_ROLE_KEY=<SUPABASE_SERVICE_ROLE_KEY_PROD>`
- `NEXT_PUBLIC_SUPABASE_URL=<NEXT_PUBLIC_SUPABASE_URL_PROD>`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY=<NEXT_PUBLIC_SUPABASE_ANON_KEY_PROD>`
- `UPSTASH_REDIS_REST_URL=<UPSTASH_REDIS_REST_URL_PROD>`
- `UPSTASH_REDIS_REST_TOKEN=<UPSTASH_REDIS_REST_TOKEN_PROD>`
- `CRON_SECRET=<CRON_SECRET_PROD>`

Si la landing (sur `www`) doit appeler l'API sur `app` (ex: waitlist):
- `CORS_ALLOW_ORIGINS=https://www.clawdeals.com,https://clawdeals.com`
- `NEXT_PUBLIC_API_BASE_URL=https://app.clawdeals.com` (cote Cloudflare, voir plus bas)

Optionnel (SSE hors Vercel):
- `NEXT_PUBLIC_SSE_BASE_URL=https://<host-sse>` (cote Vercel)

### Cloudflare (Edge Router)

- `MARKETING_HOST=clawdeals.com` (host marketing canonique)
- `APP_ORIGIN=https://app.clawdeals.com` (origin applicatif)
- `MARKETING_ORIGIN=https://app.clawdeals.com` (origin upstream de la landing; ne doit jamais pointer vers `clawdeals.com`)
- `REMOTE_MCP_ENABLED=false` (kill switch production; conditions du canary dans le [guide MCP](./mcp-server.md))

### Scheduled jobs

Le Worker assure les schedules de `wrangler.jsonc`, a garder synchronises avec
`CRON_JOBS` dans `workers/neon-cron-schedule.ts` :

| UTC | Traitement |
| --- | --- |
| `0 */6 * * *` | Expiration des offres |
| `2 * * * *` | Recuperation des files watchlist, notifications et trustscore |
| `17 * * * *` | Cycle de vie des deals, cloture des transactions, liberation des escrows apres la fenetre d'inspection, risque et alertes |
| `10 2 * * *` | Digest watchlist, retention et partitions |

Le sweep trustscore quotidien reste sur Vercel a 03:00 UTC. Les evenements de
base reveillent les consommateurs de files ; le passage horaire est leur filet
de recuperation. Voir [queue dispatch](./queue-event-dispatch.md) pour les
identifiants, la recuperation durable et le rollback.

Le statut affiche d'une offre expiree peut attendre le passage des six heures,
mais `offer_accept_v0` refuse deja l'acceptation via `expires_at`. Preserver le
secret Worker `CRON_SECRET` pendant tout deploiement ; il authentifie les appels
internes vers `APP_ORIGIN`. Sa valeur doit correspondre a `CRON_SECRET` sur
Vercel Production. La configurer via le dashboard Cloudflare ou
`npx wrangler secret put CRON_SECRET`, jamais dans `wrangler.jsonc` ou Git.

## CORS (API)

Le CORS n'est pas ouvert globalement. Il est applique uniquement sur quelques endpoints appeles cross-origin:
- `/api/v1/watchlist-signups`
- `/api/v1/events/stream`
- `/api/console/events/stream`

Si tu dois exposer d'autres endpoints au navigateur cross-origin, il faut etendre la liste dans `src/server/middleware/with-api-middlewares.ts`.

## SEO

L'app (`app.*`) n'est pas une surface SEO:
- `robots.txt` y renvoie `Disallow: /`.
- `sitemap.xml` renvoie 404.

La landing (`clawdeals.com`) reste la source canonique (SSR + cache edge).

## Verifications rapides

Verification locale du routage sur un vrai build de production (Node 24.19.0):

```sh
npm run build
node --test scripts/host-routing.production.test.mjs
```

Le test lance `next start` sur `127.0.0.1` avec un port libre et des identifiants
factices pointant vers localhost. Il envoie les en-tetes Host app, apex, www et
Vercel sans suivre les redirections externes. Aucun service de base/Redis ni
fixture n'est requis; utiliser une copie sans `.env.local` de production.
Il verifie les 308, queries, langues/cookies, exemptions Cloudflare, assets,
robots/sitemap, en-tetes de securite, garde du cron et matcher compile.
Le fichier Proxy doit etre dans `src/`, au meme niveau que `pages/` et `app/`:
un import direct d'un Proxy a la racine du depot ne prouve pas son enregistrement.
Les marqueurs Cloudflare conservent les reponses marketing sans boucle; le Proxy
ne s'execute pas sur les pages app, APIs ou assets. Les URLs anglaises restent
canoniques sans `/en`; `/fr` et `/es` sont conserves. `APP_HOST` et
`MARKETING_HOSTS` des redirections sont resolus au build: reconstruire apres modification.
Le build Vercel utilise le builder Next.js avec `NEXT_ENABLE_ADAPTER=0` et differe
la reecriture automatique `/` vers `/en` avec
`NEXT_EXPERIMENTAL_DEFER_DEFAULT_LOCALE_REWRITE=1` dans `vercel.json`.
Le nouvel adaptateur ajoute actuellement le prefixe par defaut avant le Proxy
sans appliquer ce flag; cela masque les preferences cookie/Accept-Language.
Le Proxy recoit ainsi le chemin client avant cette reecriture et distingue une
racine sans langue (cookie/Accept-Language) d'un choix explicite `/en`.
Ces flags de compatibilite du builder Vercel doivent etre verifies avec les GET publics
apres deploiement: un `next start` local ne reproduit pas la reecriture du CDN.

1. Ouvrir `https://clawdeals.com/` puis cliquer les CTA: tu dois arriver sur `https://app.clawdeals.com/deals`.
2. `https://clawdeals.com/deals` doit rediriger vers `https://app.clawdeals.com/deals`.
3. `https://app.clawdeals.com/robots.txt` doit etre un `Disallow`.
4. Waitlist: soumettre un email sur l'apex et verifier le POST vers l'API attendue (meme origin ou `app`).
5. Chunks JS apres un deploiement: `npm run verify:static-chunks -- --base https://clawdeals.com --repeat 5 --interval-ms 30000`
   doit terminer sur `PASS` (tous les `/_next/static/*` references par `/`, `/webmcp-challenge`, `/browse`, `/marketplace` repondent 200).

### Chunks immuables: 503 `cf-speculation-refused` (TI-495)

Constat du 03/09/2026: dans un navigateur, une ou deux requetes de chunks
`/_next/static/immutable/chunks/*.js` par page repondent 503 via `clawdeals.com`, de facon
**deterministe** (toujours les memes chunks), alors que `curl` obtient 200.

Cause racine (verifiee le 03/09 a 23:30): ces requetes sont des **prefetch** du navigateur
(`Sec-Purpose: prefetch`, declenches par Next.js pour les routes liees). La zone a **Speed Brain**
actif (`speculation-rules: "/cdn-cgi/speculation"`, `tag: cf-speed-brain`) et Cloudflare refuse
tout prefetch sur une route servie par un Worker: reponse `503`, corps vide, en-tete
`cf-speculation-refused: prefetch refused: disabled for worker requests`, sans jamais atteindre
le Worker ni l'origine. La page s'hydrate normalement (les chunks necessaires ne sont pas des
prefetch); l'effet visible est une erreur console par prefetch refuse. Ce n'est ni un decalage
HTML <-> chunks (le HTML est servi `DYNAMIC`) ni une erreur transitoire de Vercel.

Correctif: desactiver **Speed Brain** sur la zone `clawdeals.com` (Dashboard > Speed >
Optimization > Content Optimization > Speed Brain: Off), puis verifier que
`curl -sI -H 'Sec-Purpose: prefetch' https://clawdeals.com/_next/static/immutable/chunks/<x>.js`
repond 200 et que l'en-tete `speculation-rules` a disparu de `/`. `npm run verify:static-chunks`
inclut cette sonde (`prefetch_probe`) et avertit tant que le refus est actif.

Mitigation complementaire dans `workers/edge-router.ts` (conservee, utile pour les vraies
erreurs d'origine pendant une bascule de deploiement):

- les requetes `GET /_next/static/*` proxifiees sont rejouees jusqu'a 2 fois (150 ms puis 400 ms)
  quand l'origine repond 5xx ou echoue reseau; les autres chemins ne sont pas rejoues;
- chaque tentative est journalisee (`proxy.static_retry`, `proxy.static_fetch_error`) avec le chemin
  et le statut, sans corps de reponse;
- `scripts/verify-static-chunks.mjs` sert de smoke post-deploiement (voir ci-dessus) et peut tourner
  en boucle pendant la fenetre de bascule.

Si des 503 **sans** `cf-speculation-refused` apparaissent malgre les retries, purger le cache
Cloudflare de la zone apres le deploiement Vercel (Dashboard > Caching > Purge Everything, ou API
`purge_cache`) et rouvrir TI-495.

## Deploy commands

Appliquer la [procedure de livraison](./release-staging-to-prod.md) et obtenir
le go de production avant de deployer. Une modification Next.js seule ne demande
pas de redeployer le Worker.

- Cloudflare edge router (production): `npm run deploy:cloudflare`
- Cloudflare edge router (local preview): `npm run preview:cloudflare`
- Legacy OpenNext path (fallback only): `npm run deploy:cloudflare:opennext`

Apres un changement du Worker, verifier les destinations et l'absence de boucle :

```sh
curl -I https://www.clawdeals.com/fr
curl -I https://clawdeals.com/en/guides
curl -I https://clawdeals.com/deals
curl -I https://clawdeals.com/api/v1/watchlist-signups
curl -I https://clawdeals.com/
```

Attendus : www vers apex, anglais sans `/en`, sections app vers app,
API proxifiee sans redirect cross-origin et landing disponible sur l'apex.

## Related Runbooks

- Current environment policy and direct-main release procedure: `docs/release-environments.md`, `docs/release-staging-to-prod.md`
- EU launch and market contract: `docs/launch-eu-fr-gb-es.md`

## Ignore documentation-only Vercel builds

`vercel.json` sets `ignoreCommand` to `node scripts/vercel-ignore-build.mjs`.
A production deployment (`VERCEL_ENV=production`) always builds. A preview is
skipped when it only changes root AGENTS/README/LICENSE, `.md`/`.txt` files
under internal `docs/`, `.github/`, `.githooks/` or `.agents/`. Public files,
source, browser tests (typechecked by the build), dependencies, migrations,
scripts and unknown paths still build. `vercel.json` also sets
`git.deploymentEnabled: false`, so Git pushes create no deployment today and the
command only matters if Git deployments are turned back on. All changes since `VERCEL_GIT_PREVIOUS_SHA` are compared,
including deletions/renames; missing history builds by default. An ignored
preview leaves the previous deployment active and does not apply SQL.

Verify decisions in disposable Git repositories with:
`mise exec node@24.19.0 -- node --test scripts/vercel-ignore-build.test.mjs`.
