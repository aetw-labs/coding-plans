# Contributing to coding-plans

Thank you for helping keep AI coding subscription prices and usage limits accurate!

## Rules for Data Entries (`data/*.json`)

1. **Primary sources only:** Every plan must cite at least one official `https://` vendor pricing or documentation page in `sources`. Never include affiliate links, referral codes, or `utm_*` parameters.
2. **Never guess unpublished limits:**
   - Put the vendor's stated rule in `limits.text`.
   - Set `limits.windows[].amount` to a number **only** if the vendor publishes that exact number (`published: true`).
   - If the vendor does not publish a number (e.g., "5x Pro usage"), set `amount: null` and `published: false`.
3. **US list prices in USD:** Use standard US month-to-month pricing for `priceMonthlyUSD` and effective monthly annual pricing for `priceMonthlyAnnualUSD` (`null` if no annual discount exists).
4. **Freshness date:** Update `verifiedOn` (`YYYY-MM-DD`) whenever you verify a vendor's page. Entries older than 90 days fail CI.

## How your change survives the daily sync

A scheduled job also pulls plan data from the AI Eating The World CMS once a day. For each vendor file, the copy with the newest `verifiedOn` wins: if your PR sets `verifiedOn` to the day you checked the vendor's page, the sync leaves your entry alone until someone verifies it again more recently. So always bump `verifiedOn` when you change a price, tier or limit.

## Adding a new vendor

1. Copy an existing file in `data/` (for example `data/amazon-q.json`) to `data/<tool-id>.json`, where `<tool-id>` is lowercase and hyphenated.
2. Fill in every plan from the vendor's official pricing page, following the rules above.
3. Run `npm run check`. It validates the file, rebuilds `dist/`, regenerates the README vendor table and runs the tests. Commit the regenerated files too, because CI fails if they are out of date.

Issues labelled `good first issue` and `data` are vendors and tiers we know are missing.

## Local Workflow

```bash
npm install
npm run validate   # Validate all data/*.json files against schema and freshness rules
npm run build      # Rebuild dist/ and regenerate the README vendor table
npm test           # Run unit tests
```

## Submitting a Pull Request

In your PR description, include:
- The live URL to the vendor's pricing/limits page
- A screenshot or quote of the relevant pricing tier(s) as seen from a US IP/locale
