# Portfolio — El-Mihdhoir MOHAMED ALI

**Site public :** https://elmihdhoirmohamedali.netlify.app/  
**Dépôt GitHub :** https://github.com/mohaelmi86-debug/portfolio-elmi

Portfolio professionnel statique alimenté par des fichiers XML versionnés, avec un CRM connecté à Supabase.

## Positionnement

**Product Builder No-Code & IA** — conception de produits numériques, automatisation, applications métier et plateformes SaaS. Le profil associe cette activité à une expérience de laboratoire d’analyses industrielles, amiante, métrologie et qualité.

## Pages et architecture

- `index.html` : portfolio principal, offres et formulaire de contact.
- `etudes-de-cas.html` : études de cas projets.
- `career.html` : Career Hub.
- `business.html` : Business Hub.
- `admin.html`, `admin.js`, `admin.css` : interface privée du CRM.
- `data/` : profil, projets, services, compétences, parcours et formations en XML.
- `supabase/migrations/` : historique de création et de sécurisation du schéma CRM.
- `supabase/functions/` : fonctions serveur `submit-lead` et `admin-leads`.

## Fonctionnalités

- Catalogue de projets piloté par `data/projects.xml`, recherche et filtres par catégorie.
- Sélection des projets mis en avant, mémorisée dans le navigateur.
- Fiches détaillées : besoin, fonctionnalités, technologies, modèle économique et prochaines étapes.
- Chargement indépendant des sources XML : une source indisponible ne bloque plus toute la page.
- Modales utilisables au clavier, retour du focus après fermeture et lien d’évitement vers le contenu principal.
- Métadonnées SEO, données structurées Person, favicon, robots.txt et sitemap.xml.

## Formulaire et CRM

Le formulaire public envoie les demandes à l’Edge Function `submit-lead`. La fonction vérifie les champs et le consentement, utilise un honeypot anti-robot et enregistre la demande côté serveur.

L’interface `/admin.html` utilise l’Edge Function `admin-leads`. L’accès admin est vérifié côté serveur à partir du JWT Supabase et de la liste d’adresses autorisées. Les six tables CRM ont RLS activée et aucun privilège direct `anon` ou `authenticated` ; les opérations passent par les fonctions serveur avec `service_role`.

**À configurer pour l’accès administrateur :** créer et confirmer le compte dans Supabase Auth, ajouter son adresse exacte dans le secret `PORTFOLIO_ADMIN_EMAILS`, garder `PORTFOLIO_ALLOWED_ORIGIN` limité au domaine de production (prévu par défaut) et activer la protection contre les mots de passe compromis. Ne jamais exposer la clé `service_role`.

## Déploiement

Le site de production est hébergé sur Netlify, projet `elmihdhoirmohamedali`, relié à ce dépôt et à la branche `main`. Netlify publie automatiquement les changements fusionnés dans `main`. Les Pull Requests disposent de prévisualisations. Le site est servi depuis la racine du dépôt via `netlify.toml`, sans étape de build.

## Projet Ma Famille

Application Android native multiservices destinée à simplifier la gestion des services municipaux des enfants : cantine, garderie, centre de loisirs, activités extrascolaires, transport scolaire, factures et aides.

- Android natif : Kotlin, Jetpack Compose et Material 3.
- Services Firebase : Authentication, Cloud Firestore, Storage et Cloud Functions (Node.js 22).
- Assistant Gemini appelé côté serveur.
- Aperçu Google AI Studio : https://ai.studio/apps/999b6e7f-454d-4d02-b284-3c24466d0b2f

Le portfolio publie une présentation et des captures optimisées. Le ZIP source Android, les configurations Firebase et le code serveur ne sont pas exposés publiquement. L’archive reçue ne contient pas d’APK/AAB signé ni de version Web autonome. Le paiement en ligne est désactivé dans la configuration fournie ; les règles d’accès et la protection des données de mineurs doivent être auditées avant diffusion.

## Modifier le portfolio

Modifier le fichier XML concerné dans `data/`, respecter sa structure, puis ouvrir une Pull Request vers `main`. Les statuts doivent refléter l’avancement réel : concept, maquette, prototype, pilote ou production.

Les contrôles GitHub Actions vérifient la syntaxe JavaScript, les fichiers XML, l’unicité des identifiants de projets, des marqueurs HTML/SEO et la présence des ressources publiques.
