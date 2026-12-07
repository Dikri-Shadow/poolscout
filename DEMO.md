# Demo video script (under 3 minutes)

Record your screen and your own voice. Simple English is fine. Speak slowly.
Revised 7 Dec 2026 after peer review: product on screen in the first
15 seconds, live scan before the offline breakdown, only two pools
explained in depth, no unproven statistics, no accuracy claims.
If a take runs long, trim pauses, not the flags explanation.
Judges score the explanation.

## 0:00 to 0:15, hook (web UI already on screen, one scored pool visible)

"New Solana pools appear all day, and from our own scans most of them
have thin liquidity. PoolScout checks them in seconds: one risk score,
0 to 100, from CoinGecko onchain data, and every point is explained.
Not a black box. And that is not a recording. Here is the live data,
from a minute ago."

## 0:15 to 1:00, live scan (run: npm run scout -- --limit 5)

"First, live. This calls the CoinGecko onchain new pools endpoint for
Solana. These are real pools, created minutes ago. PoolScout scores
them the same way: liquidity, age, volume churn, price movement, buy
and sell balance, and valuation against reserves. Whatever scores come
out, that is the honest picture right now."

Record with a buffer so endpoint loading never becomes dead air; cut
the wait in editing and keep talking over it. If live mode is rate
limited during recording, say: "The keyless endpoint is rate limited,
so here is the same live output from my test run," and show a
screenshot or terminal scrollback from an earlier live run. Do not
fake it.

## 1:00 to 1:50, offline breakdown, two pools in depth (run: npm run demo)

Before switching, spend five seconds pointing at the single most
interesting flag on one live pool. Then say it out loud:

"For the extremes, we use two recorded cases. Mooncat:
nineteen minutes old, only eighteen hundred dollars in reserves,
price up four hundred percent, ninety percent of trades are buys.
Risk ninety-four. Avoid. And here is why, point by point."

Read Mooncat's flags slowly. Then one calm pool (Orchard, risk 7,
watch): deep reserves, two-sided trading, almost no points added.
Say it plainly: "PoolScout never labels anything safe. Watch is our
lowest verdict."
The other three pools only appear in the summary counts. Say once:
"Every point is explained. That is the whole idea."

## 1:50 to 2:30, web UI, one real task (run: npm run web, open localhost:4173)

"Show me the pools to avoid today." Click the Avoid filter and land
on Mooncat, the same pool from the breakdown. Done.
Then show the JSON mode briefly: "And the same verdicts come out as
JSON, so other agents can consume them." Do not read the feature
list; let the summary counts, risk meter, and read-only stamp be seen
without narration. If you have the Analyst key set in `.env`, the
"Scan live Solana pools" button can replace the terminal live scan;
say the key is used on the server, never in the browser.

## 2:30 to 2:55, close (show README architecture section)

"PoolScout is zero-dependency TypeScript with a passing test suite,
built during this hackathon. Version one focuses on liquidity and
volume signals on purpose; holder concentration and mint authority
checks are next. The repo and one command to run it are on screen.
Thank you for watching."

Show the repo link and the same command from the live segment,
`npm run scout -- --limit 5`, on screen while saying this. End on
the same frame the video opened with: a score on screen. Target
2:55 total, never a hard 3:00.

## Recording checklist

- Terminal font large enough to read at 720p.
- Product visible before second 15. No logo intro.
- Keep the whole video under 3:00. Trim pauses, not content.
- Never claim accuracy or rug prevention. Speed and transparency are
  the claims, and both are proven live in this video.
- Upload unlisted or public, then paste the link into the Superteam form.
