import { createApp } from "./app.js";

export function startServer(db) {
  const port = process.env.PORT || 3000;
  const app = createApp(db, {
    version: process.env.APP_VERSION,
    corsOrigin: process.env.CORS_ORIGIN,
  });

  const server = app.listen(port, (error) => {
    if (error) throw error;
    console.log(`Toy store API is running on port ${port}`);
  });

  // Docker and Kubernetes send SIGTERM. Finish open requests, then stop.
  const stop = () => server.close(() => db.close());
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
}
