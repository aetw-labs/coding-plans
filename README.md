# coding-plans

![Data updated](https://img.shields.io/badge/data_updated-2026--12--26-brightgreen)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Every AI coding subscription (Claude Code, Codex, Cursor, GitHub Copilot, Google Antigravity, Windsurf, GLM, Kimi, Qwen Code, and pay-as-you-go baselines) with its price, included models, and usage limits as dated, sourced JSON you can `npm install` or fetch.

```bash
npm install coding-plans
```

```ts
import { plans, getPlan, byVendor, DATA_VERSION, VERIFIED_ON } from "coding-plans";

console.log(DATA_VERSION, VERIFIED_ON); // "2026.12.6" "2026-12-06"
console.log(getPlan("github-copilot-pro")?.limits);
console.log(byVendor("Anthropic"));
```

**Neutrality & privacy:** Pure static dataset with zero telemetry, zero runtime network calls, and zero affiliate links. Every price and limit links directly to the vendor's official pricing documentation.

---

## Fetch as Static JSON (No Install Required)

- **GitHub Pages:** `https://aetw-labs.github.io/coding-plans/plans.json`
- **GitHub Raw:** `https://raw.githubusercontent.com/aetw-labs/coding-plans/main/dist/plans.json`
- **JSON Schema:** `https://aetw-labs.github.io/coding-plans/schema.json`

---

## Covered Vendors

<!-- VENDOR_TABLE_START -->
| Tool | Vendor | Plans | Price range (USD) | Numeric limits published? | Verified on | Source |
|---|---|---:|---|---|---|---|
| **Amazon Q Developer** (`amazon-q`) | AWS | 2 | Free – $19/mo | Yes | 2026-12-07 | [Pricing](https://aws.amazon.com/q/developer/pricing/) |
| **Claude Code** (`claude-code`) | Anthropic | 3 | $20 – $200/mo | No (vendor text only) | 2026-12-06 | [Pricing](https://claude.com/pricing) |
| **Codex** (`codex`) | OpenAI | 6 | Free – $500/mo | No (vendor text only) | 2026-12-26 | [Pricing](https://learn.chatgpt.com/docs/pricing) |
| **Cursor** (`cursor`) | Anysphere (X Subscription) | 5 | Free – $200/mo | No (vendor text only) | 2026-12-26 | [Pricing](https://cursor.com/pricing) |
| **DeepSeek API** (`deepseek`) | DeepSeek | 1 | Pay-as-you-go | No (vendor text only) | 2026-12-06 | [Pricing](https://api-docs.deepseek.com/quick_start/pricing) |
| **GitHub Copilot** (`github-copilot`) | GitHub | 4 | Free – $100/mo | Yes | 2026-12-06 | [Pricing](https://github.com/features/copilot/plans) |
| **GLM Coding Plan** (`glm-coding-plan`) | Z.ai | 3 | $18 – $168/mo | Yes | 2026-12-23 | [Pricing](https://z.ai/subscribe) |
| **Google Antigravity (Gemini CLI / agy)** (`google-antigravity`) | Google | 4 | Free – $199.99/mo | No (vendor text only) | 2026-12-06 | [Pricing](https://antigravity.google) |
| **Kimi Code** (`kimi-code`) | Moonshot AI | 3 | $19 – $99/mo | No (vendor text only) | 2026-12-06 | [Pricing](https://www.kimi.com) |
| **OpenRouter** (`openrouter`) | OpenRouter | 1 | Pay-as-you-go | No (vendor text only) | 2026-12-06 | [Pricing](https://openrouter.ai/pricing) |
| **Qwen Code (Alibaba Cloud Token Plan)** (`qwen-code`) | Alibaba Cloud | 4 | $6 – $43/mo | Yes | 2026-12-06 | [Pricing](https://www.alibabacloud.com/help/en/model-studio/) |
| **Windsurf** (`windsurf`) | Cognition | 3 | Free – $200/mo | No (vendor text only) | 2026-12-06 | [Pricing](https://windsurf.com/pricing) |
<!-- VENDOR_TABLE_END -->

---

## Design Principles

1. **No invented limits:** `limits.text` quotes or summarizes the vendor's stated rule. `limits.windows[].amount` is a number **only** when the vendor publishes one (`limits.published: true`). When a vendor keeps its cap opaque, `amount` is `null` and `published` is `false`.
2. **US list prices in USD:** `priceMonthlyUSD` is the standard month-to-month price; `priceMonthlyAnnualUSD` is the effective monthly rate when billed annually (or `null` if unavailable).
3. **Staleness fails CI:** Every vendor entry carries `verifiedOn` (`YYYY-MM-DD`). Entries older than 45 days trigger CI warnings; entries older than 90 days fail CI.
4. **Calendar versioning:** Releases follow `YYYY.M.D` (for example `2026.12.6`) whenever plan prices or limits change.

---

## API Reference

| Export | Type | Description |
|---|---|---|
| `plans` | `FlattenedCodingPlan[]` | Flat array of all plans across all vendors |
| `tools` | `VendorTool[]` | Grouped vendor/tool objects (`data/*.json`) |
| `dataset` | `CodingPlansDataset` | Full bundle (`version`, `verifiedOn`, `tools`, `plans`) |
| `getPlan(id)` | `(id: string) => FlattenedCodingPlan \| undefined` | Lookup a single plan by unique ID (`"claude-code-pro"`) |
| `byTool(toolId)` | `(toolId: string) => FlattenedCodingPlan[]` | All plans for a `toolId` (`"codex"`) |
| `byVendor(vendor)` | `(vendor: string) => FlattenedCodingPlan[]` | Case-insensitive vendor match (`"Anthropic"`) |
| `DATA_VERSION` | `string` | Package calendar version |
| `VERIFIED_ON` | `string` | Oldest `verifiedOn` date across all bundled vendors |

---

## How to Contribute a Plan or Price Update

Vendors change limits and tiers frequently. Pull requests are welcome:

1. Edit an existing `data/<toolId>.json` or add a new file matching `dist/schema.json`.
2. Include the official HTTPS pricing/docs URL in `sources` and set `verifiedOn` to today's UTC date (`YYYY-MM-DD`). Do **not** estimate unpublished numeric caps—leave `amount: null` and `published: false`.
3. Run `npm run check` (`typecheck` + `validate` + `build` + `test`) and include a link or screenshot of the vendor's pricing page in your PR description.

See [CONTRIBUTING.md](CONTRIBUTING.md) for full details.

---

## Used By

- [**planfit**](https://github.com/aetw-labs/planfit) — `npx planfit`: replays your local Claude Code and Codex logs against every plan in `coding-plans`.

---

Made by AI Eating The World (https://www.aieatingtheworld.com)
