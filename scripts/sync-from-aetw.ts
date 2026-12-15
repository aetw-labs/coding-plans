import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import type {
  CodingPlanEntry,
  ModelFamily,
  PlanLimits,
  VendorTool,
} from "../src/types.ts";

const SANITY_PROJECT_ID = "xagfvf3t";
const SANITY_DATASET = "production";
const SANITY_API_VERSION = "v2025-02-19";

interface SanityPlan {
  plan: string;
  priceMonthly: number;
  priceMonthlyAnnual?: number | null;
  includedModels: ModelFamily[];
  extraCostModels?: ModelFamily[] | null;
  access: string;
  limits: string;
}

interface SanityCodingTool {
  toolId: string;
  name: string;
  vendor: string;
  sourceUrl: string;
  verifiedOn: string;
  plans: SanityPlan[];
}

function slugifyPlanId(toolId: string, planName: string): string {
  const clean = planName
    .toLowerCase()
    .replace(/\+/g, "-plus")
    .replace(/\$/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${toolId}-${clean}`;
}

function inferDefaultLimits(limitsText: string): PlanLimits {
  const windows: PlanLimits["windows"] = [];
  if (/5[- ]hour|five[- ]hour/i.test(limitsText) && !/no five-hour limit/i.test(limitsText)) {
    windows.push({ kind: "rolling", hours: 5, unit: "unknown", amount: null });
  }
  if (/week/i.test(limitsText)) {
    windows.push({ kind: "weekly", unit: "unknown", amount: null });
  }
  return {
    text: limitsText,
    windows,
    published: false,
  };
}

export function mapSanityTool(
  doc: SanityCodingTool,
  existing?: VendorTool
): VendorTool {
  // The repository is the source of truth for anything verified more recently
  // than the CMS copy. Without this, a merged community PR (a price fix, a new
  // tier, published numeric limits) would be silently reverted by the next
  // daily sync whenever the CMS still holds the older verification.
  if (existing && existing.verifiedOn > doc.verifiedOn) {
    return existing;
  }

  const existingPlansByName = new Map<string, CodingPlanEntry>();
  if (existing) {
    for (const p of existing.plans) {
      existingPlansByName.set(p.plan.toLowerCase(), p);
    }
  }

  const verifiedOn =
    existing && existing.verifiedOn > doc.verifiedOn &&
    JSON.stringify(existing.plans.map((p) => ({ plan: p.plan, price: p.priceMonthlyUSD, limits: p.limits.text }))) ===
      JSON.stringify(doc.plans.map((p) => ({ plan: p.plan, price: p.priceMonthly, limits: p.limits })))
      ? existing.verifiedOn
      : doc.verifiedOn;

  const plans: CodingPlanEntry[] = doc.plans.map((sp) => {
    const prev = existingPlansByName.get(sp.plan.toLowerCase());
    const id = prev?.id ?? slugifyPlanId(doc.toolId, sp.plan);
    const limits: PlanLimits =
      prev && prev.limits.text === sp.limits
        ? prev.limits
        : inferDefaultLimits(sp.limits);
    const sources =
      prev && prev.sources.length > 0 ? prev.sources : [doc.sourceUrl];

    return {
      id,
      plan: sp.plan,
      priceMonthlyUSD: sp.priceMonthly,
      priceMonthlyAnnualUSD: sp.priceMonthlyAnnual ?? null,
      includedModels: sp.includedModels,
      extraCostModels: sp.extraCostModels ?? [],
      access: sp.access,
      limits,
      sources,
    };
  });

  return {
    toolId: doc.toolId,
    name: doc.name,
    vendor: doc.vendor,
    sourceUrl: doc.sourceUrl,
    verifiedOn,
    plans,
  };
}

export function hasToolChanged(
  existing: VendorTool | undefined,
  next: VendorTool
): boolean {
  return !isDeepStrictEqual(existing, next);
}

async function main(): Promise<void> {
  const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const dataDir = join(rootDir, "data");

  const groq = `*[_type == "codingTool" && defined(toolId)] | order(order asc, name asc) {
    toolId, name, vendor, sourceUrl, verifiedOn,
    "plans": plans[]{ plan, priceMonthly, priceMonthlyAnnual, includedModels, extraCostModels, access, limits }
  }`;
  const url = `https://${SANITY_PROJECT_ID}.apicdn.sanity.io/${SANITY_API_VERSION}/data/query/${SANITY_DATASET}?query=${encodeURIComponent(groq)}`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Sanity fetch failed with HTTP ${res.status}`);
  }
  const body = (await res.json()) as { result?: SanityCodingTool[] };
  const docs = body.result ?? [];
  if (docs.length === 0) {
    throw new Error("No codingTool documents returned from Sanity.");
  }

  let updatedCount = 0;
  for (const doc of docs) {
    const targetPath = join(dataDir, `${doc.toolId}.json`);
    const existing: VendorTool | undefined = existsSync(targetPath)
      ? (JSON.parse(readFileSync(targetPath, "utf8")) as VendorTool)
      : undefined;

    const mapped = mapSanityTool(doc, existing);

    if (hasToolChanged(existing, mapped)) {
      const nextJson = `${JSON.stringify(mapped, null, 2)}\n`;
      writeFileSync(targetPath, nextJson, "utf8");
      updatedCount += 1;
      console.log(`Updated data/${doc.toolId}.json`);
    }
  }

  console.log(
    `Synced ${docs.length} Sanity tools (${updatedCount} changed).`
  );
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
