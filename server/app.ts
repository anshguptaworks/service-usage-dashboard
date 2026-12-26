import express from "express";

import type { Snapshot } from "../shared/usage.ts";

export const createApp = (snapshot: Snapshot) => {
  const app = express();
  app.disable("x-powered-by");
  app.get("/api/usage", (_req, res) => res.json(snapshot));
  app.use("/api", (_req, res) =>
    res.status(404).json({ error: "Unknown endpoint" }),
  );

  return app;
};
