# Nexzon Technologies

## Live website

**[Open the Nexzon Technologies website](https://devraval-14623.github.io/nexzontech/)**

Use the live website link above to view the site. This GitHub repository page shows the source code and project documentation.

The website sends project enquiries to the Supabase database through the Node.js backend. The browser never receives the Supabase secret key. Admin dashboard and inquiry API access require the admin password/session; trusted server-side clients can optionally use `ADMIN_API_KEY`.

## Configure inquiry storage

The Supabase project URL and publishable key are already filled in `.env.example`. The publishable key is safe to use as an identifier, but cannot create the table or access private inquiry records.

1. In the Supabase dashboard for project `kumgthflgivumasgsvao`, open **SQL Editor**, create a query, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates the table and keeps public reads and writes disabled.
2. Deploy this repository's Node.js server to a Node.js host. **GitHub Pages only serves the static website; it cannot run `server.js` or process `/api/inquiries`.** Serve the website and Node server from the same host so the form's `/api/inquiries` endpoint works.
3. In the Node host's environment settings, add `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, and `ADMIN_PASSWORD`. Create a Supabase secret key in **Project Settings → API Keys** and enter it directly in the host's secret/environment settings. Do not put it in website JavaScript, Git, or chat. Choose your own strong admin password there as well.
4. Deploy the server with `npm install` followed by `npm start`. Open `/admin` on that Node host and sign in with `ADMIN_PASSWORD` to view enquiries.

For local development, copy `.env.example` to `.env`, replace the placeholder `SUPABASE_SECRET_KEY` with your project secret key, and set a private `ADMIN_PASSWORD` before starting the server.
