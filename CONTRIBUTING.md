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
