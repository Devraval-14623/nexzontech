# Nexzon Technologies

The site uses a self-hosted Node.js backend and SQLite to store project enquiries.

## Run locally

```bash
cp .env.example .env
npm install
npm start
```

Set `ADMIN_PASSWORD` in `.env` before starting the server.

Open `http://localhost:3000`. The inquiry form submits to the backend.

Open `http://localhost:3000/admin` to review enquiries. Set `ADMIN_PASSWORD` before starting the server.
