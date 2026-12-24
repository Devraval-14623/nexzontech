# Nexzon Technologies

The site uses a self-hosted Node.js backend and SQLite to store project enquiries.

## Run locally

```bash
cp .env.example .env
npm install
npm start
```

Set `ADMIN_PASSWORD` in `.env` before starting the server. Optionally set `ADMIN_API_KEY` for server-to-server access to the protected admin inquiry API. Generate a value with `openssl rand -hex 32` and store it only in the server environment; never put it in website JavaScript or commit it to the repository.

Open `http://localhost:3000`. The inquiry form submits to the backend.

Open `http://localhost:3000/admin` to review enquiries. The admin page requires `ADMIN_PASSWORD`; the optional API key can be sent as an `Authorization: Bearer <key>` header to `/api/admin/inquiries` from trusted server-side clients. Public website form submissions are stored in SQLite and do not need an API key.
