# L.A Dream Travel – Test technique Full-Stack

Prototype réalisé pour le test technique **Développeur Full-Stack (alternance)** de L.A Dream Travel.

| Exercice | Sujet | État |
|---|---|---|
| 1 | Moteur de recherche et de réservation de vols | ✅ Fait |
| 2 | Gestion des réservations + Stripe (mode test) | ✅ Fait |
| 3 | Espace B2B (bonus) | ❌ Pas encore fait |

## Stack

Stack **MERN en TypeScript**, avec la même organisation qu'un projet e-commerce MERN classique (`models / routes / services`).

- **Backend** : Node.js, Express 4, TypeScript (ts-node + nodemon), MongoDB + Mongoose, Stripe SDK
- **Frontend** : React 18, Vite, TypeScript, Material UI (MUI 5), React Router 6, Context API
- **Tests** : Jest + ts-jest (sur une base MongoDB de test séparée)

```
la-dream-travel/
├── backend/
│   ├── src/
│   │   ├── index.ts              # serveur Express + connexion Mongo + données de démo
│   │   ├── models/               # schémas Mongoose (réservations, historique, événements Stripe...)
│   │   ├── routes/               # flightRoute, reservationRoute, webhookRoute
│   │   ├── services/             # toute la logique métier
│   │   │   └── providers/        # fournisseurs de vols (2 simulés + Duffel)
│   │   ├── scripts/resetDemo.ts  # remet les données de démo à zéro
│   │   └── types/
│   ├── tests/                    # tests Jest
│   └── .env.example
├── frontend/
│   └── src/
│       ├── pages/                # une page par étape du parcours + AdminPage
│       ├── components/           # SearchForm, FlightCard, PriceChangeDialog, StatusChip...
│       ├── context/Booking/      # état du parcours de réservation
│       ├── constants/ types/ utils/
└── docs/screenshots/
```

## Installation et lancement

**Prérequis** : Node.js 18 ou plus, et MongoDB qui tourne en local (ou une URL MongoDB Atlas).

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env      # puis adapter si besoin
npm run dev               # http://localhost:3001

# 2. Frontend (dans un autre terminal)
cd frontend
npm install
npm run dev               # http://localhost:5173
```

- Parcours client : http://localhost:5173
- Espace agent (exercice 2) : http://localhost:5173/admin

Les 3 réservations de l'énoncé (RES-001 à RES-003) sont créées automatiquement au premier démarrage.
Pour les remettre à zéro : `npm run reset` dans `backend/`.

### Tests

```bash
cd backend
npm test
```

18 tests, sur une base séparée `la-dream-travel-test` (MongoDB local requis) :
- marge commerciale, validation de la recherche et des dates de naissance, tri par prix, durées et heures locales réalistes, fournisseur trop lent (timeout)
- **cas 430 € → 495 €** : le paiement est refusé, rien n'est enregistré, puis la réservation passe une fois le nouveau prix accepté
- webhooks : paiement confirmé, échoué, **doublon**, **montant incorrect**, **réservation inexistante**, client parti sans payer, échec reçu après un succès
- calcul du tableau de bord

### Variables d'environnement (`backend/.env`)

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | URL MongoDB |
| `FRONTEND_URL` | URL du front (CORS + redirections Stripe) |
| `MARGIN_PERCENT` | Marge commerciale en % (10 par défaut) |
| `DUFFEL_API_KEY` | Clé Duffel **de test** (optionnelle) |
| `MOCK_SLOW_PROVIDER` | `true` = un fournisseur simulé dépasse le délai (démo du timeout) |
| `STRIPE_SECRET_KEY` | Clé Stripe **de test** `sk_test_...` (optionnelle) |
| `STRIPE_WEBHOOK_SECRET` | Secret `whsec_...` donné par `stripe listen` |
| `ENABLE_SIMULATOR` | Affiche le simulateur de webhooks dans l'admin |

Sans aucune clé, tout fonctionne avec les fournisseurs simulés et le simulateur de webhooks.

---

## Architecture

```mermaid
flowchart LR
  subgraph Front["Frontend React (Vite + MUI)"]
    P1[Parcours client<br/>5 étapes]
    P2[Espace agent<br/>/admin]
  end

  subgraph Back["Backend Express"]
    FR[flightRoute] --> FS[flightService]
    FS --> PR{{Fournisseurs}}
    PR --> M1[AirPartner simulé]
    PR --> M2[SkyCompare simulé]
    PR --> DU[Duffel API test]
    FS --> OC[(Cache des offres<br/>en mémoire)]
    RR[reservationRoute] --> RS[reservationService]
    WR[webhookRoute] --> PS[paymentService]
    RS --> ST[stripeClient]
  end

  DB[(MongoDB)]
  STRIPE[(Stripe<br/>mode test)]

  P1 -- REST --> FR
  P2 -- REST, actualisation toutes les 5 s --> RR
  P2 -- simulateur --> WR
  FS --> DB
  RS --> DB
  PS --> DB
  ST -- Checkout Session --> STRIPE
  STRIPE -- webhook signé --> WR
```

---

## Exercice 1 – Recherche et réservation de vols

![Recherche](docs/screenshots/01-recherche.jpg)

### Fonctionnement

1. **Recherche** : aller simple ou aller-retour, aéroports (liste + n'importe quel code IATA), dates, 1 à 9 voyageurs.
2. **Résultats** : le backend interroge **tous les fournisseurs en même temps** (`Promise.allSettled`), applique la marge, trie par prix croissant.
3. **Voyageurs** : nom, prénom, date de naissance de chaque voyageur + e-mail et téléphone. **Aucun compte.**
4. **Vérification & paiement** : le prix et la disponibilité sont redemandés au fournisseur, puis paiement simulé.
5. **Confirmation** : référence `LADT-XXXXXX`.

### Fournisseurs

| Fournisseur | Type | Remarque |
|---|---|---|
| AirPartner | Simulé | Contient le vol de démo « LA Dream Air » pour le cas 430 € → 495 € |
| SkyCompare | Simulé | Plus lent, peut dépasser le délai avec `MOCK_SLOW_PROVIDER=true` |
| Duffel | **API externe** (mode test) | Activé seulement si `DUFFEL_API_KEY` est renseignée |

Chaque fournisseur respecte la même interface `FlightProvider` (`searchFlights` + `getCurrentPrice`). Ajouter Amadeus = un nouveau fichier dans `services/providers/`.

**Limitation** : je n'ai pas de clé Duffel, donc l'intégration Duffel est écrite d'après la documentation mais **n'a pas été testée** avec une vraie clé. Les deux fournisseurs simulés remplissent l'exigence « au moins deux fournisseurs ».

Les vols simulés sont générés mais restent crédibles : la durée est calculée avec la distance entre les aéroports (formule de haversine, ~800 km/h), les heures sont affichées en **heure locale** de chaque aéroport (décalage horaire), le prix dépend de la distance, et les escales passent par le hub de la compagnie (KLM → Amsterdam, Lufthansa → Francfort…). Ce ne sont pas de vrais vols.

### Gestion des erreurs et des délais

- Chaque fournisseur a **8 secondes** pour répondre. Au-delà, ses résultats sont ignorés et un message prévient le client (« résultats partiels »).
- Si **aucun** fournisseur ne répond : message clair + bouton « Réessayer ».
- Skeletons de chargement pendant la recherche, spinner pendant la vérification et le paiement.

### Marge commerciale

`MARGIN_PERCENT` dans le `.env`. Le prix fournisseur (`basePrice`) **n'est jamais envoyé au navigateur**.
Tous les montants sont stockés **en centimes** (entiers) pour éviter les erreurs d'arrondi.

### Cas particulier : 430 € → 495 €

![Changement de prix](docs/screenshots/03-changement-de-prix.jpg)

Pour le tester : rechercher n'importe quel vol et choisir **« LA Dream Air » à 430 €** (avec la marge de 10 % par défaut).

| Exigence | Comment c'est fait |
|---|---|
| Détecter la modification | Le serveur redemande le prix au fournisseur à l'arrivée sur l'étape 4 **et** au moment du clic sur « Payer » |
| Informer clairement | Fenêtre « Le tarif de ce vol a changé » avec ancien prix barré et nouveau prix |
| Proposer une solution | « Accepter 495 € » ou « Choisir un autre vol » |
| Conserver les infos | Le parcours est dans un Context React sauvegardé dans le `sessionStorage` (survit même à un rechargement) |
| Ne pas facturer un montant non accepté | Le front envoie le `acceptedPrice`. Le serveur compare avec le prix actuel : s'il est différent → **HTTP 409, aucune réservation, aucun paiement**. La case « J'accepte de payer X € » doit être recochée après un changement de prix. |

Le prix n'est **jamais** pris depuis le navigateur : le serveur retrouve l'offre dans son cache et recalcule lui-même le prix.

---

## Exercice 2 – Gestion des réservations + Stripe

![Tableau de bord](docs/screenshots/06-admin-tableau-de-bord.jpg)

### Fonctionnement

- Base MongoDB avec 3 collections : `reservations`, `operations` (historique), `stripeevents` (notifications déjà traitées).
- Bouton **« Payer via Stripe »** : crée une Stripe Checkout Session (mode test) avec la référence de la réservation dans les `metadata`.
- Stripe appelle `POST /webhooks/stripe`. La **signature est vérifiée** (`stripe.webhooks.constructEvent`), puis le paiement est associé à la réservation grâce à la référence.
- Le statut est mis à jour **uniquement par le webhook** (jamais par la page de retour du client).
- L'interface se rafraîchit automatiquement toutes les 5 secondes.

### Les 6 scénarios

| Scénario | Comportement | Statut |
|---|---|---|
| Paiement confirmé (`checkout.session.completed`) | Montant encaissé enregistré | 🟢 Payée |
| Paiement échoué (`payment_intent.payment_failed`) | Raison enregistrée dans l'historique. L'agent peut renvoyer un lien de paiement. | 🔴 Paiement échoué |
| Notification reçue plusieurs fois | L'`id` de l'événement est enregistré avec un **index unique**. La 2ᵉ fois, l'insertion échoue → ignorée + ligne « doublon » dans l'historique | inchangé |
| Montant payé ≠ montant attendu | Le montant reçu est enregistré, la réservation n'est **pas** marquée payée | 🟠 Montant incorrect (à vérifier) |
| Réservation inexistante | Rien n'est modifié, erreur dans l'historique pour qu'un agent vérifie. Réponse 200 à Stripe pour qu'il arrête de renvoyer. | — |
| Client ferme son navigateur | Le webhook est envoyé **de serveur à serveur** par Stripe, donc le paiement est quand même enregistré. Si le client part sans payer, la session expire (`checkout.session.expired`) → la réservation reste « En attente ». | inchangé |

Cas en plus : un échec reçu **après** un paiement réussi ne remet pas la réservation en échec.
Si une erreur technique arrive pendant le traitement, l'événement est « oublié » et le serveur répond 500 : Stripe renverra la notification.

### Tester sans compte Stripe : le simulateur

Dans `/admin`, le **simulateur de webhooks** construit un faux événement au même format que Stripe et le passe à la **même fonction** `handleStripeEvent` que les vrais webhooks. Le bouton « Renvoyer la même notification » permet de tester les doublons.

![Historique](docs/screenshots/07-admin-historique.jpg)

### Tester avec Stripe (mode test)

1. Créer un compte Stripe et récupérer la clé `sk_test_...` dans *Developers → API keys* (mode test).
2. L'ajouter dans `backend/.env` : `STRIPE_SECRET_KEY=sk_test_...` (le serveur refuse les clés live).
3. Installer la [Stripe CLI](https://docs.stripe.com/stripe-cli), puis :
   ```bash
   stripe login
   stripe listen --forward-to localhost:3001/webhooks/stripe
   ```
4. Copier le `whsec_...` affiché dans `STRIPE_WEBHOOK_SECRET`, puis relancer le backend.
5. Dans `/admin`, cliquer sur « Payer via Stripe » et payer avec une [carte de test Stripe](https://docs.stripe.com/testing) (`4242 4242 4242 4242` pour un succès, `4000 0000 0000 0002` pour un refus).
6. Pour tester un doublon : `stripe events resend evt_...`.

> **Limitation** : la partie Stripe réelle est écrite d'après la documentation officielle mais je ne l'ai pas encore testée avec une vraie clé. Toute la logique (doublons, montants, statuts) est testée via le simulateur et les tests Jest.

### Question complémentaire : intégrer d'autres systèmes

L'idée est de garder **le cœur métier (réservations, paiements) indépendant des outils externes**, et de mettre chaque outil derrière une petite couche d'adaptation, comme les fournisseurs de vols de l'exercice 1.

- **Fournisseur de billets d'avion (Amadeus...)** : un nouveau fichier `providers/amadeusProvider.ts` qui respecte l'interface `FlightProvider`. Le reste du code ne change pas.
- **Logiciel comptable** : quand un paiement est confirmé, on enregistre un événement « paiement confirmé ». Un module `accountingService` l'écoute et envoie l'écriture au logiciel (export CSV/FEC ou API). Si le logiciel est indisponible, on réessaie plus tard sans bloquer le paiement (file d'attente, par ex. BullMQ + Redis).
- **CRM** : même principe. Création ou mise à jour du contact à la réservation, statut synchronisé au paiement. Les webhooks entrants du CRM passent par une route dédiée, avec vérification de signature et anti-doublon (le même mécanisme que `stripeEventModel`).
- Dans tous les cas : un identifiant commun (la référence `RES-xxx`) envoyé dans les `metadata` de chaque système pour pouvoir **rapprocher** les données, et l'historique des opérations pour tracer chaque échange.

---

## Choix techniques

- **MERN + TypeScript** : une seule langue (TS) côté front et back. TypeScript évite beaucoup d'erreurs sur les objets « offre » et « réservation ».
- **Organisation models / routes / services** : les routes ne font que lire la requête et renvoyer la réponse. Toute la logique est dans les services, ce qui permet de la tester directement avec Jest.
- **Montants en centimes** : pas d'erreurs d'arrondi sur les flottants (0,1 + 0,2 ≠ 0,3).
- **Le serveur décide du prix** : le navigateur n'envoie que l'id de l'offre et le prix qu'il a accepté.
- **Webhook = source de vérité** pour le paiement, pas la redirection du navigateur.
- **Index unique MongoDB** pour l'anti-doublon : plus fiable qu'un simple `if`, même si deux notifications arrivent en même temps.
- **Cache des offres en mémoire** : suffisant pour un prototype. En production, j'utiliserais Redis (plusieurs serveurs, redémarrages).
- **Paiement simulé** pour l'exercice 1 (comme demandé), **Stripe Checkout** pour l'exercice 2 : la page de paiement est hébergée par Stripe, aucune donnée de carte ne passe par notre serveur.

## Sécurité

- Aucune clé dans le code : `.env` ignoré par Git, `.env.example` sans secrets.
- Seules les clés Stripe de test (`sk_test_`) sont acceptées.
- Signature des webhooks Stripe vérifiée.
- Validation des données côté serveur (aéroports, dates, voyageurs, e-mail, montants).
- CORS limité à l'URL du frontend.
- Le prix fournisseur et la marge ne sont pas exposés au client.

## Ce qui n'est pas fait / à améliorer

- **Exercice 3 (B2B)** : pas encore réalisé.
- **Espace agent sans authentification** : dans un vrai projet, `/admin` et les routes `/reservations` seraient protégés (JWT + rôle agent).
- Duffel et Stripe réels non testés faute de clés (voir les limitations plus haut).
- Pas d'envoi d'e-mail de confirmation.
- Pas de tests automatisés côté frontend (testé à la main dans le navigateur, desktop + mobile).
- Simulateur de webhooks à désactiver en production (`ENABLE_SIMULATOR=false`).
- Les offres Duffel peuvent être dans une autre devise que l'euro : le tri compare les montants sans conversion.

## Captures d'écran

| | |
|---|---|
| ![Résultats](docs/screenshots/02-resultats.jpg) | ![Paiement](docs/screenshots/04-paiement.jpg) |
| ![Confirmation](docs/screenshots/05-confirmation.jpg) | ![Mobile](docs/screenshots/08-mobile-resultats.jpg) |
