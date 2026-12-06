# Good First Issues Queue (`coding-plans`)

Ready to open once the public repo push is approved (`gh issue create --repo aetw-labs/coding-plans ...`):

1. **`Add Augment Code subscription tiers to data/augment-code.json`** (`good first issue`, `data`)
   - Verify US list prices and published credit/message limits on Augment Code's official pricing page, add `data/augment-code.json`, and run `npm run check`.
2. **`Add JetBrains AI Assistant / Junie individual plans to data/jetbrains-ai.json`** (`good first issue`, `data`)
   - Add individual AI Pro / AI Ultimate USD plans with official JetBrains cloud quota rules and source links.
3. **`Add Sourcegraph Amp pricing entry to data/amp.json`** (`good first issue`, `data`)
   - Document Amp's current credit/pay-as-you-go pricing model with official docs URLs.
4. **`Add Amazon Q Developer Pro tier to data/amazon-q.json`** (`good first issue`, `data`)
   - Add Free and Pro ($19/mo) individual developer tiers and published monthly agent/transformation limits from AWS docs.
5. **`Add Replit Core individual coding agent plan to data/replit.json`** (`good first issue`, `data`)
   - Add Replit Core monthly/annual USD prices and monthly included agent credit allowance (`creditValueUSD` if published).
6. **`Add CLI helper: npx coding-plans list [--vendor <name>] [--json]`** (`good first issue`, `enhancement`)
   - Add a tiny zero-dependency `bin` entry that prints the bundled plans table or JSON from the terminal.
