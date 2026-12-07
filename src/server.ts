import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { fetchNewPools, parsePools } from "./coingecko.ts";
import { rankPools } from "./score.ts";
import { toJson } from "./report.ts";

const port = Number.parseInt(process.env.PORT ?? "4173", 10);
const index = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

createServer(async (req, res) => {
  try {
    if (req.url === "/" || req.url === "/index.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(index);
      return;
    }
    if (req.url === "/api/demo") {
      const fixture = JSON.parse(readFileSync(new URL("../fixtures/new-pools-solana.json", import.meta.url), "utf8"));
      const now = new Date(fixture._demo_now);
      const meta = { source: "offline demo fixture (synthetic data)", network: "solana", generatedAt: now.toISOString() };
      res.writeHead(200, { "content-type": "application/json" }).end(toJson(rankPools(parsePools(fixture), now), meta));
      return;
    }
    if (req.url === "/api/live") {
      const pools = await fetchNewPools({ apiKey: process.env.COINGECKO_API_KEY, mode: process.env.CG_API_MODE });
      const meta = { source: "CoinGecko onchain / GeckoTerminal live", network: "solana", generatedAt: new Date().toISOString() };
      res.writeHead(200, { "content-type": "application/json" }).end(toJson(rankPools(pools).slice(0, 10), meta));
      return;
    }
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  } catch (err) {
    res.writeHead(502, { "content-type": "application/json" })
      .end(JSON.stringify({ error: err instanceof Error ? err.message : "Upstream error" }));
  }
}).listen(port, () => console.log(`PoolScout web UI at http://localhost:${port}`));
