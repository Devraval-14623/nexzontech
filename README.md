# Nexzon Technologies

## Live website

**[Open the Nexzon Technologies website](https://devraval-14623.github.io/nexzontech/)**

Use the live website link above to view the site. This GitHub repository page shows the source code and project documentation.

The website sends project enquiries to the Supabase database through the Node.js backend. The browser never receives the Supabase secret key. Admin dashboard and inquiry API access require the admin password/session; trusted server-side clients can optionally use `ADMIN_API_KEY`.

## Configure Supabase

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor to create the inquiry table with row-level security enabled and no public read/write access.
2. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the Supabase project settings. The publishable key is intended for app identification and does not grant table access by itself.
3. Set `SUPABASE_SECRET_KEY` in the server's environment using the project secret key. Never put it in website JavaScript, commit it, or send it in chat. This backend-only key lets the server insert inquiries and read them after admin authentication.
4. Set `ADMIN_PASSWORD`, then start the server.

```bash
npm install
npm start
```

Copy `.env.example` to `.env` for local development. Keep the actual `SUPABASE_SECRET_KEY` in `.env` or your hosting provider's secret settings; `.env` is ignored by Git.

Open `http://localhost:3000` for the site and `http://localhost:3000/admin` to review enquiries. Public form submissions are stored in Supabase; inquiry records are not publicly readable.

The public GitHub Pages site is static. Live inquiry storage requires deploying the Node.js server and configuring its Supabase credentials separately.
