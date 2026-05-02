# Campus Connect Hub

Full-stack Campus Connect Hub app with a Node.js backend and a built-in frontend dashboard.

## Run

```bash
npm install
npm start
```

Open `http://localhost:4000`

## Storage Modes

The app supports two storage modes:

- Local JSON mode: the app stores data in `data/store.json`

For local use, data persists to `data/store.json`.
You can override the file location with `STORE_PATH`, for example:

```bash
STORE_PATH=./data/custom-store.json npm start
```
