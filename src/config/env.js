export const env = {
  port: Number.parseInt(process.env.PORT ?? "4000", 10),
  jwtSecret: process.env.JWT_SECRET ?? "campus-connect-hub-dev-secret",
  databaseUrl: process.env.DATABASE_URL ?? "",
};
