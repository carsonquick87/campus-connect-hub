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

- In-memory mode: default when `DATABASE_URL` is not set
- PostgreSQL mode: enabled automatically when `DATABASE_URL` is set

## PostgreSQL Setup

1. Create a PostgreSQL database
2. Set your connection string
3. Start the app

Example:

```bash
export DATABASE_URL="postgres://postgres:password@localhost:5432/campus_connect_hub"
npm start
```

When PostgreSQL mode is enabled, the app automatically initializes the schema from [database/schema.sql](/Users/kumudhinisresuresh/Desktop/Campus-Connect-Hub/database/schema.sql).
