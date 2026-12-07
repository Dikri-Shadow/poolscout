export interface Pool {
  id: string;
  address: string;
  name: string;
  symbol: string;
  baseTokenAddress: string;
  dex: string;
  createdAt: string;
  priceUsd: number;
  reserveUsd: number;
  fdvUsd: number;
  marketCapUsd: number | null;
  volume24hUsd: number;
  volume1hUsd: number;
  priceChange24hPct: number;
  priceChange1hPct: number;
  buys24h: number;
  sells24h: number;
  buyers24h: number;
  sellers24h: number;
}

const num = (v: unknown): number => {
  const n = typeof v === "string" ? Number.parseFloat(v) : typeof v === "number" ? v : Number.NaN;
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown): number | null => {
  const n = typeof v === "string" ? Number.parseFloat(v) : typeof v === "number" ? v : Number.NaN;
  return Number.isFinite(n) ? n : null;
};

/** Parse a CoinGecko / GeckoTerminal new_pools payload (JSON:API shape). */
export function parsePools(payload: any): Pool[] {
  const included = new Map<string, any>((payload?.included ?? []).map((i: any) => [i.id, i]));
  return (payload?.data ?? []).map((item: any): Pool => {
    const a = item.attributes ?? {};
    const rel = item.relationships ?? {};
    const base = included.get(rel.base_token?.data?.id)?.attributes ?? {};
    const dex = included.get(rel.dex?.data?.id)?.attributes ?? {};
    const tx = a.transactions?.h24 ?? {};
    return {
      id: String(item.id ?? ""),
      address: String(a.address ?? ""),
      name: String(a.name ?? "Unknown pool"),
      symbol: String(base.symbol ?? String(a.name ?? "?").split("/")[0].trim()),
      baseTokenAddress: String(base.address ?? ""),
      dex: String(dex.name ?? rel.dex?.data?.id ?? "unknown DEX"),
      createdAt: String(a.pool_created_at ?? ""),
      priceUsd: num(a.base_token_price_usd),
      reserveUsd: num(a.reserve_in_usd),
      fdvUsd: num(a.fdv_usd),
      marketCapUsd: numOrNull(a.market_cap_usd),
      volume24hUsd: num(a.volume_usd?.h24),
      volume1hUsd: num(a.volume_usd?.h1),
      priceChange24hPct: num(a.price_change_percentage?.h24),
      priceChange1hPct: num(a.price_change_percentage?.h1),
      buys24h: num(tx.buys),
      sells24h: num(tx.sells),
      buyers24h: num(tx.buyers),
      sellers24h: num(tx.sellers),
    };
  });
}

export interface ClientConfig {
  apiKey?: string;
  mode?: string; // "demo" | "pro" | "keyless"
  network?: string;
  page?: number;
}

/**
 * Verified against CoinGecko docs (Dec 2026):
 * - With a key: GET https://api.coingecko.com/api/v3/onchain/networks/{network}/new_pools
 *   header x-cg-demo-api-key (Demo) or pro-api host + x-cg-pro-api-key (Analyst/Pro).
 * - Keyless: GeckoTerminal base https://api.geckoterminal.com/api/v2, same resource
 *   at /networks/{network}/new_pools, shared ~5 calls/min limit.
 */
export function buildRequest(cfg: ClientConfig = {}): { url: string; headers: Record<string, string> } {
  const network = encodeURIComponent(cfg.network ?? "solana");
  const page = cfg.page ?? 1;
  const query = `include=base_token,quote_token,dex&page=${page}`;
  if (cfg.apiKey && cfg.mode === "pro") {
    return {
      url: `https://pro-api.coingecko.com/api/v3/onchain/networks/${network}/new_pools?${query}`,
      headers: { accept: "application/json", "x-cg-pro-api-key": cfg.apiKey },
    };
  }
  if (cfg.apiKey) {
    return {
      url: `https://api.coingecko.com/api/v3/onchain/networks/${network}/new_pools?${query}`,
      headers: { accept: "application/json", "x-cg-demo-api-key": cfg.apiKey },
    };
  }
  return {
    url: `https://api.geckoterminal.com/api/v2/networks/${network}/new_pools?${query}`,
    headers: { accept: "application/json" },
  };
}

export async function fetchNewPools(cfg: ClientConfig = {}): Promise<Pool[]> {
  const { url, headers } = buildRequest(cfg);
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const hint = res.status === 429 ? " Rate limited: wait a minute, or set COINGECKO_API_KEY." : "";
    throw new Error(`CoinGecko request failed: HTTP ${res.status}.${hint}`);
  }
  return parsePools(await res.json());
}
