import { readFileSync } from "node:fs";
import { fetchNewPools, parsePools } from "./coingecko.ts";
import { rankPools } from "./score.ts";
import { toJson, toText } from "./report.ts";

const args = process.argv.slice(2);
const has = (flag: string) => args.includes(flag);
const value = (flag: string, fallback: string) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

if (has("--help") || has("-h")) {
  console.log(`PoolScout: Solana new-pool due diligence agent

Usage:
  npm run demo                 Offline demo on bundled fixture data
  npm run demo:json            Same demo, JSON output
  npm run scout                Live scan (keyless GeckoTerminal, ~5 calls/min)
  COINGECKO_API_KEY=... npm run scout   Live scan with your CoinGecko key

Options:
  --demo               Use fixtures/new-pools-solana.json (synthetic, labeled)
  --json               Print JSON instead of the human report
  --limit N            Show at most N pools (default 10)
  --min-liquidity USD  Drop pools below this reserve (default 0)
  --max-risk N         Drop pools above this risk score (default 100)
  --network NAME       Network id (default solana)

Env:
  COINGECKO_API_KEY    Optional Demo or Analyst/Pro key
  CG_API_MODE          "demo" (default) or "pro" for Analyst/Pro keys`);
  process.exit(0);
}

const limit = Number.parseInt(value("--limit", "10"), 10);
const minLiquidity = Number.parseFloat(value("--min-liquidity", "0"));
const maxRisk = Number.parseFloat(value("--max-risk", "100"));
const network = value("--network", "solana");

let pools;
let source: string;
let now = new Date();
if (has("--demo")) {
  const fixture = JSON.parse(readFileSync(new URL("../fixtures/new-pools-solana.json", import.meta.url), "utf8"));
  pools = parsePools(fixture);
  now = new Date(fixture._demo_now);
  source = "offline demo fixture (synthetic data, same shape as the API)";
} else {
  const apiKey = process.env.COINGECKO_API_KEY;
  pools = await fetchNewPools({ apiKey, mode: process.env.CG_API_MODE, network });
  source = apiKey ? "CoinGecko onchain API (your key)" : "GeckoTerminal keyless API (CoinGecko onchain data)";
}

const analyses = rankPools(pools, now)
  .filter((a) => a.pool.reserveUsd >= minLiquidity && a.riskScore <= maxRisk)
  .slice(0, limit);
const meta = { source, network, generatedAt: now.toISOString() };
console.log(has("--json") ? toJson(analyses, meta) : toText(analyses, meta));
