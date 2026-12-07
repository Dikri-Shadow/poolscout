# PoolScout: Solana New-Pool Due Diligence Agent

New Solana pools appear all day, and from our own scans most of them have
thin liquidity, one-sided buying, or a valuation with no depth under it.
Reading raw DEX feeds pool by pool is slow, and a single opaque "score" does
not tell you what to do next.

PoolScout is a small agent that scans fresh Solana pools from CoinGecko
onchain data, scores each pool's risk from 0 (calm) to 100 (riskiest), and
explains every point it assigns. You get a ranked shortlist with a verdict
(watch, caution, avoid), the flags behind it, and the things that look fine.
It never trades, never signs, and never touches a wallet. It reads public
pool data and helps you decide what deserves a second look.

Built for the Superteam Long Tail track: AI Agents with CoinGecko Data.

## What it checks

- Liquidity depth: can you exit without moving the price yourself?
- Pool age: most new pools die in their first hours.
- Churn: 24h volume many times the reserves is not normal trading depth.
- Price violence: a 400% move in a day is not a calm market.
- Flow balance: 90% buys means late buyers may be exit liquidity.
- FDV versus reserves: a huge valuation on tiny depth is a trap door.
- Unique traders: a handful of wallets doing everything is concentration.

Every point comes from a named flag, so the report shows its work instead of
asking you to trust a black box.

## How the score works

The score is a sum of named flags, clamped to 0 to 100. Verdicts:
**watch** under 35, **caution** from 35 to 59, **avoid** from 60 up.
Pools are ranked calmest first, so the top of the report is the shortlist
and the bottom is what to skip.

| Signal | Worst case | Points |
| --- | --- | --- |
| Reserves under $2.5k | almost no exit depth | +30 |
| Pool under 1 hour old | unproven, most die here | +26 |
| 24h volume over 40x reserves | wash-like churn | +22 |
| 24h price move over 300% | violent move, either direction | +16 |
| FDV over 120x reserves | valuation with no depth under it | +12 |
| Over 85% of trades are buys | late buyers as exit liquidity | +10 |
| Under 40 unique traders | a few wallets doing everything | +8 |

Smaller versions of the same signals add fewer points. Signals that look
fine are listed too, under "what looks fine", so a calm pool has to earn
its verdict in the open. The full thresholds live in `src/score.ts` and
are covered by the test suite.

## Web UI

![PoolScout web UI: field report with risk scores, verdicts, and the read-only stamp](docs-ui.png)

![PoolScout web UI on mobile: same field report, verdict legend and batch summary](docs-ui-mobile.png)

`npm run web` serves a report page at http://localhost:4173 with the same
scoring as the CLI: batch summary (how many watch, caution, avoid),
verdict filters, a risk meter per pool with the 35 and 60 thresholds
marked, the pool data behind the score, the flags that added points, and
the signals that look fine. It loads the offline demo first, so the page
works with no key and no network. The live button scans real Solana pools
through the same code path as `npm run scout`. The JSON behind the page
(`/api/demo`, `/api/live`) is the same report other agents can consume.

## Quick start

Requires Node.js 22 or newer. Zero dependencies, nothing to install.

```bash
npm run demo        # offline demo on bundled fixture data
npm run demo:json   # same demo as JSON, for other agents and tools
npm run scout       # live scan of new Solana pools (keyless, rate limited)
npm run web         # web UI at http://localhost:4173
npm test            # test suite
```

Useful flags:

```bash
npm run scout -- --limit 5 --min-liquidity 10000 --max-risk 50
npm run scout -- --json
```

Three ways to run it, in order of setup:

1. **Offline demo, no key, no network.** `npm run demo` scores the bundled
   fixture, which is synthetic data in the exact shape of the API response
   and is labeled synthetic in every output. In the demo video this is
   the controlled breakdown segment, after the live scan, so the
   extremes can be explained point by point.
2. **Live, keyless.** `npm run scout` reads real new Solana pools from the
   GeckoTerminal endpoint. Shared limit is around 5 calls per minute, so
   it is fine for a look, not for a loop.
3. **Live, with your CoinGecko key.** Copy `.env.example` to `.env`, set
   `COINGECKO_API_KEY`, and set `CG_API_MODE=pro` for an Analyst or Pro
   key (leave it as `demo` for a Demo key). Then `npm run scout` and the
   web UI live button both use the key. The key stays in your local
   `.env`, which is gitignored. Never commit it.

## Example output

From `npm run demo` (synthetic fixture data, labeled as such in the output):

```text
1. [WATCH  ] HARBOR on Raydium  risk 0/100
   age 30.0h | reserves $486.0k | 24h volume $540.0k | 24h price +11.2%
   Calmest of this batch: reserves of $486.0k give some exit depth.
   + ok: pool has survived 30h
   + ok: buy/sell flow is two-sided (53% buys)

5. [AVOID  ] MOONCAT on Pump.fun  risk 94/100
   age 19m | reserves $1.8k | 24h volume $9.2k | 24h price +412.0%
   Skip for now: only $1.8k in reserves; pool is 19 minutes old.
   - flag (+30): only $1.8k in reserves
   - flag (+26): pool is 19 minutes old
   - flag (+16): price moved 412% in 24h
   - flag (+10): 90% of trades are buys, late buyers may be exit liquidity

Bottom line: 2 of 5 pools are calm enough to watch.
```

Live mode prints the same report from real pools. A live run during
development ranked a 1-minute-old Meteora pool at risk 36 (caution) and a
2-minute-old Pump.fun pool down 67% at risk 52, with the same explanations.

## How CoinGecko API is used

CoinGecko onchain data is the core of the product: every score comes
from the CoinGecko onchain API, powered by GeckoTerminal.

- With a key: `GET https://api.coingecko.com/api/v3/onchain/networks/solana/new_pools`
  with header `x-cg-demo-api-key`, or the Pro host with `x-cg-pro-api-key`
  for Analyst and above. Set `COINGECKO_API_KEY` and `CG_API_MODE=pro` if
  your key is an Analyst/Pro key. See `.env.example`.
- Without a key: the keyless GeckoTerminal endpoint
  `GET https://api.geckoterminal.com/api/v2/networks/solana/new_pools`
  (shared limit around 5 calls per minute, attribution required).

## How Solana is used

PoolScout reads Solana onchain data: the newest pools across Solana
DEXes (Raydium, Pump.fun, Meteora, and others as they appear in the
feed), their reserves, volume, price movement, transactions, and
unique traders. The integration is read-only pool discovery and due
diligence on Solana pools. No trading, no signing, no custody, no
wallet connection.

## Architecture

```text
CoinGecko onchain / GeckoTerminal new_pools
        |
src/coingecko.ts   fetch + parse JSON:API payload into typed pools
        |
src/score.ts       explainable risk scoring, flags, verdicts
        |
src/report.ts      human report and JSON for other agents
        |
src/cli.ts         terminal agent (demo, live, filters)
src/server.ts      tiny web UI + /api/demo + /api/live
fixtures/          synthetic demo data in the exact API shape
test/              node:test suite for parser and scoring
```

## Honest limits

- This is a triage heuristic, not financial advice and not a safety
  guarantee. A low score means "nothing obviously wrong in these signals",
  not "safe". New pools can go to zero for reasons no feed shows.
- The thresholds are hand-set from the shape of new-pool traps, not fitted
  on labeled rug data. They are readable and testable, and they will be
  wrong at the edges. Treat the flags as questions to check, not proof.
- It does not check holder distribution, mint or freeze authority, locked
  liquidity, or socials yet. Those are the natural next signals, and
  several need token-level endpoints beyond `new_pools` (see STATUS.md).
- It reads one page of the newest pools per scan. It is a snapshot tool,
  not a monitor: a pool can change minutes after the report.
- Keyless mode is rate limited. Use a CoinGecko key for anything repeated.
- The demo fixture is synthetic. It exists so the report format can be
  shown offline, and it is labeled synthetic wherever it appears. Live
  numbers in this README come from actual development runs.

Data: CoinGecko onchain / GeckoTerminal.
