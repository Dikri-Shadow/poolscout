import type { Pool } from "./coingecko.ts";

export interface Flag { code: string; label: string; points: number }
export interface Analysis {
  pool: Pool;
  ageHours: number;
  riskScore: number; // 0 = calmest, 100 = riskiest
  verdict: "watch" | "caution" | "avoid";
  flags: Flag[];
  reasons: string[];
  summary: string;
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export const usd = (n: number): string =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M`
  : n >= 1_000 ? `$${(n / 1_000).toFixed(1)}k`
  : `$${n.toFixed(0)}`;

/**
 * Explainable risk score for a brand-new Solana pool.
 * Every point comes from a named flag, so the report can show its work.
 * This is a triage heuristic, not financial advice and not a safety guarantee.
 */
export function analyzePool(pool: Pool, now: Date = new Date()): Analysis {
  const flags: Flag[] = [];
  const reasons: string[] = [];
  const created = Date.parse(pool.createdAt);
  const ageHours = Number.isFinite(created) ? Math.max(0, (now.getTime() - created) / 3_600_000) : 0;

  // Liquidity depth: can you exit without moving the price yourself?
  if (pool.reserveUsd < 2_500) flags.push({ code: "thin-liquidity", label: `only ${usd(pool.reserveUsd)} in reserves`, points: 30 });
  else if (pool.reserveUsd < 15_000) flags.push({ code: "thin-liquidity", label: `thin reserves (${usd(pool.reserveUsd)})`, points: 20 });
  else if (pool.reserveUsd < 60_000) flags.push({ code: "modest-liquidity", label: `modest reserves (${usd(pool.reserveUsd)})`, points: 10 });
  else reasons.push(`reserves of ${usd(pool.reserveUsd)} give some exit depth`);

  // Age: most new pools die in their first hours.
  if (ageHours < 1) flags.push({ code: "very-new", label: `pool is ${Math.round(ageHours * 60)} minute${Math.round(ageHours * 60) === 1 ? "" : "s"} old`, points: 26 });
  else if (ageHours < 6) flags.push({ code: "very-new", label: `pool is only ${ageHours.toFixed(1)}h old`, points: 14 });
  else if (ageHours < 24) flags.push({ code: "new", label: `pool is ${ageHours.toFixed(0)}h old`, points: 7 });
  else reasons.push(`pool has survived ${ageHours.toFixed(0)}h`);

  // Churn: 24h volume many times the reserves smells like wash activity or a frenzy.
  const churn = pool.reserveUsd > 0 ? pool.volume24hUsd / pool.reserveUsd : 0;
  if (churn > 40) flags.push({ code: "extreme-churn", label: `24h volume is ${churn.toFixed(0)}x reserves (wash-like churn)`, points: 22 });
  else if (churn > 12) flags.push({ code: "high-churn", label: `24h volume is ${churn.toFixed(1)}x reserves`, points: 13 });
  else if (churn > 0.05) reasons.push(`volume/reserves ratio ${churn.toFixed(1)}x looks like real trading, not churn`);
  else flags.push({ code: "no-activity", label: "almost no trading volume yet", points: 10 });

  // Price violence in either direction.
  const move = Math.abs(pool.priceChange24hPct);
  if (move > 300) flags.push({ code: "violent-move", label: `price moved ${pool.priceChange24hPct.toFixed(0)}% in 24h`, points: 16 });
  else if (move > 100) flags.push({ code: "violent-move", label: `price moved ${pool.priceChange24hPct.toFixed(0)}% in 24h`, points: 11 });
  else if (move > 45) flags.push({ code: "sharp-move", label: `price moved ${pool.priceChange24hPct.toFixed(0)}% in 24h`, points: 6 });
  else reasons.push(`24h price move is contained (${pool.priceChange24hPct.toFixed(1)}%)`);

  // One-sided flow: everyone buying (exit liquidity) or everyone selling (dump).
  const txTotal = pool.buys24h + pool.sells24h;
  if (txTotal >= 20) {
    const buyShare = pool.buys24h / txTotal;
    if (buyShare > 0.85) flags.push({ code: "one-sided-buys", label: `${Math.round(buyShare * 100)}% of trades are buys, late buyers may be exit liquidity`, points: 10 });
    else if (buyShare < 0.3) flags.push({ code: "sell-pressure", label: `only ${Math.round(buyShare * 100)}% of trades are buys, sellers are leaving`, points: 10 });
    else reasons.push(`buy/sell flow is two-sided (${Math.round(buyShare * 100)}% buys)`);
  } else {
    flags.push({ code: "few-trades", label: `only ${txTotal} trades in 24h`, points: 8 });
  }

  // Valuation vs depth: huge FDV on tiny reserves is a trap door.
  if (pool.fdvUsd > 0 && pool.reserveUsd > 0) {
    const ratio = pool.fdvUsd / pool.reserveUsd;
    if (ratio > 120) flags.push({ code: "fdv-trap", label: `FDV is ${ratio.toFixed(0)}x the reserves`, points: 12 });
    else if (ratio > 50) flags.push({ code: "fdv-trap", label: `FDV is ${ratio.toFixed(0)}x the reserves`, points: 7 });
    else reasons.push(`FDV/reserves ratio ${ratio.toFixed(1)}x is not extreme`);
  }

  // Unique traders: few wallets doing everything = concentration.
  const traders = pool.buyers24h + pool.sellers24h;
  if (traders > 0 && traders < 40) flags.push({ code: "few-traders", label: `only ${traders} unique traders in 24h`, points: 8 });
  else if (traders >= 300) reasons.push(`${traders} unique traders in 24h`);

  const riskScore = clamp(flags.reduce((sum, f) => sum + f.points, 0));
  const verdict = riskScore >= 60 ? "avoid" : riskScore >= 35 ? "caution" : "watch";
  const topFlags = [...flags].sort((a, b) => b.points - a.points).slice(0, 2).map((f) => f.label);
  const summary =
    verdict === "avoid"
      ? `Skip for now: ${topFlags.join("; ")}.`
      : verdict === "caution"
        ? `Only with eyes open: ${topFlags.join("; ") || "several soft warnings"}.`
        : `Calmest of this batch: ${reasons[0] ?? "no major flags"}, still a new pool, size accordingly.`;

  return { pool, ageHours, riskScore, verdict, flags, reasons, summary };
}

export function rankPools(pools: Pool[], now: Date = new Date()): Analysis[] {
  return pools.map((p) => analyzePool(p, now)).sort((a, b) => a.riskScore - b.riskScore);
}
