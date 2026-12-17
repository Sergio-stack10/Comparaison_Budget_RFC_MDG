# Comparaison Budget / RFC

Page statique. Le classeur est lu dans le navigateur et n'est envoyé nulle part.
Ne déposez jamais de fichier Excel dans ce dépôt.

## 1. GitHub
Créez un dépôt **privé** vide nommé `budget-rfc-mdg`, puis dans ce dossier :

    git init
    git add .
    git commit -m "Première version"
    git branch -M main
    git remote add origin https://github.com/VOTRE_COMPTE/budget-rfc-mdg.git
    git push -u origin main

## 2. Cloudflare Workers
Option A (automatique à chaque push) : tableau de bord Cloudflare > Workers & Pages >
créer une application en important le dépôt GitHub. Commande de déploiement : `npx wrangler deploy`.
Le nom du Worker doit être identique au champ `name` de `wrangler.toml`.
Si vous avez déjà un Worker à réutiliser, mettez son nom dans `name` (son contenu sera remplacé).

Option B (depuis le PC, Node.js requis) :

    npx wrangler login
    npx wrangler deploy

## 3. Restreindre l'accès (recommandé)
Activez Cloudflare Access sur le Worker et autorisez seulement les adresses e-mail de l'entreprise.

## 4. Utilisation
Synchronisez la bibliothèque SharePoint avec OneDrive, ouvrez la page dans Edge ou Chrome,
puis « Ouvrir un dossier ». Le classeur « Budget RFC » modifié le plus récemment est chargé.
Si le dossier est « en ligne uniquement », choisissez « Toujours conserver sur cet appareil ».

## Modifier le style

Après un changement de classes Tailwind :

    npm install
    npm run build

Puis déposez `public/styles.css` avec le reste.
