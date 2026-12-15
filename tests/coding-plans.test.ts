import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDataDir, validateToolObject } from "../scripts/validate.ts";
import { buildPackage } from "../scripts/build.ts";
import { hasToolChanged, mapSanityTool } from "../scripts/sync-from-aetw.ts";

const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
const dataDir = join(rootDir, "data");

describe("coding-plans dataset validation", () => {
  it("validates all bundled vendor JSON files with zero errors", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const result = validateDataDir(dataDir, now);
    assert.deepEqual(result.errors, []);
    assert.ok(result.tools.length >= 11);
  });

  it("fails validation when verifiedOn is older than 90 days", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const staleTool = {
      toolId: "test-tool",
      name: "Test Tool",
      vendor: "Test Vendor",
      sourceUrl: "https://example.com/pricing",
      verifiedOn: "2026-08-01",
      plans: [
        {
          id: "test-tool-pro",
          plan: "Pro",
          priceMonthlyUSD: 20,
          priceMonthlyAnnualUSD: null,
          includedModels: ["claude"],
          extraCostModels: [],
          access: "CLI",
          limits: {
            text: "Weekly cap",
            windows: [{ kind: "weekly", unit: "unknown", amount: null }],
            published: false,
          },
          sources: ["https://example.com/pricing"],
        },
      ],
    };
    const res = validateToolObject(staleTool, "test-tool.json", now);
    assert.equal(res.errors.length, 1);
    assert.match(res.errors[0], /max 90 days/);
  });

  it("warns when verifiedOn is between 46 and 90 days old", () => {
    const now = new Date("2026-12-06T12:00:00Z");
    const agingTool = {
      toolId: "test-tool",
      name: "Test Tool",
      vendor: "Test Vendor",
      sourceUrl: "https://example.com/pricing",
      verifiedOn: "2026-10-10",
      plans: [
        {
          id: "test-tool-pro",
          plan: "Pro",
          priceMonthlyUSD: 20,
          priceMonthlyAnnualUSD: null,
          includedModels: ["claude"],
          extraCostModels: [],
          access: "CLI",
          limits: {
            text: "Weekly cap",
            windows: [{ kind: "weekly", unit: "unknown", amount: null }],
            published: false,
          },
          sources: ["https://example.com/pricing"],
        },
      ],
    };
    const res = validateToolObject(agingTool, "test-tool.json", now);
    assert.deepEqual(res.errors, []);
    assert.equal(res.warnings.length, 1);
  });

  it("rejects missing sources, forbidden internal fields, and affiliate links", () => {
    const badTool = {
      toolId: "bad-tool",
      name: "Bad Tool",
      vendor: "Bad Vendor",
      sourceUrl: "https://example.com/pricing?utm_source=aff",
      verifiedOn: "2026-12-06",
      articlePath: "/articles/forbidden",
      plans: [
        {
          id: "bad-tool-pro",
          plan: "Pro",
          priceMonthlyUSD: 20,
          priceMonthlyAnnualUSD: null,
          includedModels: ["claude"],
          extraCostModels: [],
          access: "CLI",
          limits: {
            text: "Published mismatch",
            windows: [{ kind: "weekly", unit: "credits", amount: null }],
            published: true,
          },
          sources: [],
        },
      ],
    };
    const res = validateToolObject(
      badTool,
      "bad-tool.json",
      new Date("2026-12-06T12:00:00Z")
    );
    assert.ok(res.errors.some((e) => e.includes('forbidden internal field "articlePath"')));
    assert.ok(res.errors.some((e) => e.includes("affiliate parameters")));
    assert.ok(res.errors.some((e) => e.includes('"published" is true')));
    assert.ok(res.errors.some((e) => e.includes('"sources" must contain at least one URL')));
  });
});

describe("coding-plans build and ESM exports", () => {
  it("builds dist/ artifacts and exports working lookup functions", async () => {
    const { version: expectedVersion } = JSON.parse(
      readFileSync(join(rootDir, "package.json"), "utf8")
    ) as { version: string };
    const ds = buildPackage(rootDir);
    assert.equal(ds.version, expectedVersion);
    assert.ok(ds.plans.length >= 25);

    const distIndexPath = join(rootDir, "dist", "index.js");
    const pkg = await import(distIndexPath);
    assert.equal(pkg.DATA_VERSION, expectedVersion);
    assert.ok(Array.isArray(pkg.plans));
    assert.equal(pkg.getPlan("claude-code-pro")?.priceMonthlyUSD, 20);
    assert.equal(pkg.getPlan("github-copilot-pro")?.limits.published, true);
    assert.ok(pkg.byVendor("Anthropic").length >= 3);
    assert.ok(pkg.byTool("codex").length >= 5);
  });

  it("treats semantically identical Sanity sync data as unchanged", () => {
    const existing = JSON.parse(
      readFileSync(join(dataDir, "claude-code.json"), "utf8")
    );
    const sanityDoc = {
      toolId: existing.toolId,
      name: existing.name,
      vendor: existing.vendor,
      sourceUrl: existing.sourceUrl,
      verifiedOn: existing.verifiedOn,
      plans: existing.plans.map((p: {
        plan: string;
        priceMonthlyUSD: number;
        priceMonthlyAnnualUSD: number | null;
        includedModels: string[];
        extraCostModels: string[];
        access: string;
        limits: { text: string };
      }) => ({
        plan: p.plan,
        priceMonthly: p.priceMonthlyUSD,
        priceMonthlyAnnual: p.priceMonthlyAnnualUSD,
        includedModels: p.includedModels,
        extraCostModels: p.extraCostModels,
        access: p.access,
        limits: p.limits.text,
      })),
    };

    const mapped = mapSanityTool(sanityDoc, existing);
    assert.equal(hasToolChanged(existing, mapped), false);

    const modified = {
      ...mapped,
      plans: mapped.plans.map((p, i) =>
        i === 0 ? { ...p, priceMonthlyUSD: p.priceMonthlyUSD + 5 } : p
      ),
    };
    assert.equal(hasToolChanged(existing, modified), true);
    assert.equal(hasToolChanged(undefined, mapped), true);
  });

  it("keeps a repo entry that was verified more recently than the CMS copy", () => {
    const existing = JSON.parse(
      readFileSync(join(dataDir, "claude-code.json"), "utf8")
    );
    const contributed = {
      ...existing,
      verifiedOn: "2099-01-01",
      plans: existing.plans.map((p: { priceMonthlyUSD: number }, i: number) =>
        i === 0 ? { ...p, priceMonthlyUSD: p.priceMonthlyUSD + 1 } : p
      ),
    };
    const staleSanityDoc = {
      toolId: existing.toolId,
      name: existing.name,
      vendor: existing.vendor,
      sourceUrl: existing.sourceUrl,
      verifiedOn: existing.verifiedOn,
      plans: existing.plans.map((p: {
        plan: string;
        priceMonthlyUSD: number;
        priceMonthlyAnnualUSD: number | null;
        includedModels: string[];
        extraCostModels: string[];
        access: string;
        limits: { text: string };
      }) => ({
        plan: p.plan,
        priceMonthly: p.priceMonthlyUSD,
        priceMonthlyAnnual: p.priceMonthlyAnnualUSD,
        includedModels: p.includedModels,
        extraCostModels: p.extraCostModels,
        access: p.access,
        limits: p.limits.text,
      })),
    };

    const mapped = mapSanityTool(staleSanityDoc, contributed);
    assert.equal(hasToolChanged(contributed, mapped), false);

    const newerSanityDoc = { ...staleSanityDoc, verifiedOn: "2099-02-01" };
    const remapped = mapSanityTool(newerSanityDoc, contributed);
    assert.equal(remapped.verifiedOn, "2099-02-01");
    assert.equal(remapped.plans[0].priceMonthlyUSD, existing.plans[0].priceMonthlyUSD);
  });

  it("runs the CLI list helper with --vendor and --json", async () => {
    const { execFileSync } = await import("node:child_process");
    const binPath = join(rootDir, "bin", "coding-plans.mjs");

    const jsonOut = execFileSync(process.execPath, [binPath, "list", "--vendor", "Anthropic", "--json"], {
      encoding: "utf8",
    });
    const parsed = JSON.parse(jsonOut);
    assert.ok(Array.isArray(parsed) && parsed.length >= 1);
    assert.ok(parsed.every((t: { vendor: string }) => t.vendor.toLowerCase().includes("anthropic")));

    const tableOut = execFileSync(process.execPath, [binPath, "list", "--vendor", "Anthropic"], {
      encoding: "utf8",
    });
    assert.ok(tableOut.includes("Claude Code"));
    assert.ok(tableOut.includes("Vendor"));
  });
});
