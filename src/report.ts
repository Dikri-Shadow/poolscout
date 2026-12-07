import type { Analysis } from "./score.ts";
import { usd } from "./score.ts";

export interface ReportMeta { source: string; generatedAt: string; network: string }

export function toJson(analyses: Analysis[], meta: ReportMeta): string {
  return JSON.stringify({
    agent: "poolscout-solana",
    ...meta,
    disclaimer: "Triage heuristic from public pool data. Not financial advice.",
    pools: analyses.map((a) => ({
      symbol: a.pool.symbol,
      name: a.pool.name,
      dex: a.pool.dex,
      poolAddress: a.pool.address,
      baseTokenAddress: a.pool.baseTokenAddress,
      ageHours: Number(a.ageHours.toFixed(2)),
      reserveUsd: a.pool.reserveUsd,
      volume24hUsd: a.pool.volume24hUsd,
      volume1hUsd: a.pool.volume1hUsd,
      fdvUsd: a.pool.fdvUsd,
      marketCapUsd: a.pool.marketCapUsd,
      priceUsd: a.pool.priceUsd,
      priceChange24hPct: a.pool.priceChange24hPct,
      priceChange1hPct: a.pool.priceChange1hPct,
      buys24h: a.pool.buys24h,
      sells24h: a.pool.sells24h,
      buyers24h: a.pool.buyers24h,
      sellers24h: a.pool.sellers24h,
      createdAt: a.pool.createdAt,
      riskScore: a.riskScore,
      verdict: a.verdict,
      flags: a.flags,
      reasons: a.reasons,
      summary: a.summary,
    })),
  }, null, 2);
}

const badge = (v: Analysis["verdict"]) => (v === "watch" ? "WATCH  " : v === "caution" ? "CAUTION" : "AVOID  ");

export function toText(analyses: Analysis[], meta: ReportMeta): string {
  const lines: string[] = [
    "PoolScout: Solana new-pool due diligence",
    `Source: ${meta.source} | Network: ${meta.network} | Generated: ${meta.generatedAt}`,
    "Risk score 0 (calm) to 100 (riskiest). Every point is explained below each pool.",
    "",
  ];
  analyses.forEach((a, i) => {
    lines.push(`${i + 1}. [${badge(a.verdict)}] ${a.pool.symbol} on ${a.pool.dex}  risk ${a.riskScore}/100`);
    lines.push(`   age ${a.ageHours < 1 ? `${Math.round(a.ageHours * 60)}m` : `${a.ageHours.toFixed(1)}h`} | reserves ${usd(a.pool.reserveUsd)} | 24h volume ${usd(a.pool.volume24hUsd)} | 24h price ${a.pool.priceChange24hPct >= 0 ? "+" : ""}${a.pool.priceChange24hPct.toFixed(1)}% | trades ${a.pool.buys24h} buys / ${a.pool.sells24h} sells`);
    lines.push(`   ${a.summary}`);
    for (const f of a.flags) lines.push(`   - flag (+${f.points}): ${f.label}`);
    for (const r of a.reasons) lines.push(`   + ok: ${r}`);
    lines.push(`   pool: ${a.pool.address}`);
    lines.push("");
  });
  const watch = analyses.filter((a) => a.verdict === "watch").length;
  lines.push(`Bottom line: ${watch} of ${analyses.length} pools are calm enough to watch. The rest need a reason to exist in your wallet.`);
  lines.push("Data: CoinGecko onchain / GeckoTerminal. Triage heuristic, not financial advice.");
  return lines.join("\n");
}
