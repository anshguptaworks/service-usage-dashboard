import { access, readFile } from "node:fs/promises";
import express from "express";

import { createApp } from "./app.ts";
import { normalizeUsage } from "./usage/normalizeUsage.ts";

const DATA_FILE = new URL("../data/service-usage.json", import.meta.url);
const PORT = Number(process.env.PORT ?? 4173);
const IS_DEV = process.argv.includes("--dev");
const HOST = IS_DEV ? "127.0.0.1" : process.env.HOST || "127.0.0.1";

const start = async () => {
  const source = await readFile(DATA_FILE, "utf8");
  const app = createApp(normalizeUsage(JSON.parse(source)));

  if (IS_DEV) {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: { middlewareMode: true, hmr: false },
    });
    app.use(vite.middlewares);
  } else {
    await access("dist/index.html");
    app.use(express.static("dist"));
  }

  app.listen(PORT, HOST, (error) => {
    if (error) {
      console.error("Could not listen on port", PORT, error.message);
      process.exit(1);
    }
    console.log(`Dashboard available at http://${HOST}:${PORT}`);
  });
};

start().catch((error) => {
  console.error("Could not start dashboard:", error);
  process.exitCode = 1;
});
