# Comparaison Budget / RFC (Cloudflare Worker + MongoDB Atlas)

Code administrateur : publier et effacer. Code consultation : voir et filtrer.

    npm install
    npx wrangler secret put MONGODB_URI
    npx wrangler secret put ADMIN_PASSWORD
    npx wrangler secret put VIEWER_PASSWORD
    npx wrangler deploy

Atlas : autoriser 0.0.0.0/0 dans Network Access (les Workers n'ont pas d'IP fixe).
Ne mettez jamais la chaîne de connexion ni les codes dans le dépôt.
