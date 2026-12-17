# Comparaison Budget / RFC

L'administrateur publie le classeur ; les utilisateurs autorisés consultent et filtrent.
Ne déposez jamais de fichier Excel dans le dépôt GitHub (gardez-le privé).

## Mise en place
1. Créer le stockage : `npx wrangler login` puis `npx wrangler kv namespace create DATA`.
   Copier l'identifiant affiché dans `id` de `wrangler.toml`.
2. Déployer : `npx wrangler deploy` (ou `git push` si le dépôt est relié au Worker).
3. Tableau de bord Cloudflare > Workers & Pages > ce Worker > Settings > Domains & Routes :
   activer **Cloudflare Access** sur l'adresse workers.dev.
4. Dans la règle Access, autoriser seulement les e-mails des utilisateurs (et le vôtre).
5. Reporter dans `wrangler.toml` : le domaine d'équipe (TEAM_DOMAIN, sans / final),
   le tag AUD de l'application Access (POLICY_AUD) et votre e-mail (ADMIN_EMAIL). Redéployer.

## Utilisation
Vous voyez les boutons de chargement ; les autres non (et le serveur refuse leurs envois).
Après une mise à jour, les utilisateurs actualisent la page (délai possible d'environ une minute).
