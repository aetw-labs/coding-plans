import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  FORBIDDEN_AETW_FIELDS,
  LIMIT_UNITS,
  MODEL_FAMILIES,
  WINDOW_KINDS,
} from "./schema.ts";
import type { VendorTool } from "../src/types.ts";

export interface ValidationResult {
  errors: string[];
  warnings: string[];
  tools: VendorTool[];
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG_RE = /^[a-z0-9-]+$/;
const AFFILIATE_PATTERNS = [
  /impact\.com/i,
  /pxf\.io/i,
  /sjv\.io/i,
  /7eer\.net/i,
  /partnerstack/i,
  /utm_source=/i,
  /ref=/i,
  /aff=/i,
  /subId1=/i,
];

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value.startsWith("https://")) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function hasAffiliateTracking(url: string): boolean {
  return AFFILIATE_PATTERNS.some((pattern) => pattern.test(url));
}

export function validateToolObject(
  raw: unknown,
  fileLabel: string,
  now: Date = new Date()
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    errors.push(`${fileLabel}: root must be a JSON object`);
    return { errors, warnings };
  }

  const obj = raw as Record<string, unknown>;
  for (const forbidden of FORBIDDEN_AETW_FIELDS) {
    if (forbidden in obj) {
      errors.push(`${fileLabel}: forbidden internal field "${forbidden}" present`);
    }
  }

  const allowedRootKeys = new Set([
    "toolId",
    "name",
    "vendor",
    "sourceUrl",
    "verifiedOn",
    "plans",
  ]);
  for (const key of Object.keys(obj)) {
    if (!allowedRootKeys.has(key)) {
      errors.push(`${fileLabel}: unexpected root property "${key}"`);
    }
  }

  if (typeof obj.toolId !== "string" || !SLUG_RE.test(obj.toolId)) {
    errors.push(`${fileLabel}: "toolId" must match /^[a-z0-9-]+$/`);
  }
  if (typeof obj.name !== "string" || obj.name.trim().length === 0) {
    errors.push(`${fileLabel}: "name" must be a non-empty string`);
  }
  if (typeof obj.vendor !== "string" || obj.vendor.trim().length === 0) {
    errors.push(`${fileLabel}: "vendor" must be a non-empty string`);
  }
  if (!isHttpsUrl(obj.sourceUrl)) {
    errors.push(`${fileLabel}: "sourceUrl" must be a valid https:// URL`);
  } else if (hasAffiliateTracking(obj.sourceUrl)) {
    errors.push(`${fileLabel}: "sourceUrl" must not contain affiliate parameters`);
  }

  if (typeof obj.verifiedOn !== "string" || !DATE_RE.test(obj.verifiedOn)) {
    errors.push(`${fileLabel}: "verifiedOn" must be YYYY-MM-DD`);
  } else {
    const verifiedTime = Date.parse(`${obj.verifiedOn}T00:00:00Z`);
    if (Number.isNaN(verifiedTime)) {
      errors.push(`${fileLabel}: "verifiedOn" is not a valid calendar date`);
    } else {
      const ageDays = Math.floor(
        (now.getTime() - verifiedTime) / (1000 * 60 * 60 * 24)
      );
      if (ageDays > 90) {
        errors.push(
          `${fileLabel}: "verifiedOn" (${obj.verifiedOn}) is ${ageDays} days old (max 90 days)`
        );
      } else if (ageDays > 45) {
        warnings.push(
          `${fileLabel}: "verifiedOn" (${obj.verifiedOn}) is ${ageDays} days old (warn > 45 days)`
        );
      }
    }
  }

  if (!Array.isArray(obj.plans) || obj.plans.length === 0) {
    errors.push(`${fileLabel}: "plans" must be a non-empty array`);
    return { errors, warnings };
  }

  const allowedPlanKeys = new Set([
    "id",
    "plan",
    "priceMonthlyUSD",
    "priceMonthlyAnnualUSD",
    "includedModels",
    "extraCostModels",
    "access",
    "limits",
    "sources",
  ]);
  const modelSet = new Set<string>(MODEL_FAMILIES);
  const kindSet = new Set<string>(WINDOW_KINDS);
  const unitSet = new Set<string>(LIMIT_UNITS);

  obj.plans.forEach((planRaw, idx) => {
    const pLabel = `${fileLabel} -> plans[${idx}]`;
    if (!planRaw || typeof planRaw !== "object" || Array.isArray(planRaw)) {
      errors.push(`${pLabel}: must be an object`);
      return;
    }
    const p = planRaw as Record<string, unknown>;

    for (const forbidden of FORBIDDEN_AETW_FIELDS) {
      if (forbidden in p) {
        errors.push(`${pLabel}: forbidden internal field "${forbidden}" present`);
      }
    }
    for (const key of Object.keys(p)) {
      if (!allowedPlanKeys.has(key)) {
        errors.push(`${pLabel}: unexpected property "${key}"`);
      }
    }

    if (typeof p.id !== "string" || !SLUG_RE.test(p.id)) {
      errors.push(`${pLabel}: "id" must match /^[a-z0-9-]+$/`);
    }
    if (typeof p.plan !== "string" || p.plan.trim().length === 0) {
      errors.push(`${pLabel}: "plan" must be a non-empty string`);
    }
    if (typeof p.priceMonthlyUSD !== "number" || p.priceMonthlyUSD < 0) {
      errors.push(`${pLabel}: "priceMonthlyUSD" must be a non-negative number`);
    }
    if (
      p.priceMonthlyAnnualUSD !== null &&
      (typeof p.priceMonthlyAnnualUSD !== "number" || p.priceMonthlyAnnualUSD < 0)
    ) {
      errors.push(
        `${pLabel}: "priceMonthlyAnnualUSD" must be a non-negative number or null`
      );
    }

    if (!Array.isArray(p.includedModels) || p.includedModels.length === 0) {
      errors.push(`${pLabel}: "includedModels" must be a non-empty array`);
    } else {
      for (const m of p.includedModels) {
        if (typeof m !== "string" || !modelSet.has(m)) {
          errors.push(`${pLabel}: invalid includedModels entry "${String(m)}"`);
        }
      }
    }

    if (!Array.isArray(p.extraCostModels)) {
      errors.push(`${pLabel}: "extraCostModels" must be an array`);
    } else {
      for (const m of p.extraCostModels) {
        if (typeof m !== "string" || !modelSet.has(m)) {
          errors.push(`${pLabel}: invalid extraCostModels entry "${String(m)}"`);
        }
      }
    }

    if (typeof p.access !== "string" || p.access.trim().length === 0) {
      errors.push(`${pLabel}: "access" must be a non-empty string`);
    }

    if (!p.limits || typeof p.limits !== "object" || Array.isArray(p.limits)) {
      errors.push(`${pLabel}: "limits" must be an object`);
    } else {
      const limits = p.limits as Record<string, unknown>;
      if (typeof limits.text !== "string" || limits.text.trim().length === 0) {
        errors.push(`${pLabel}.limits: "text" must be a non-empty string`);
      }
      if (typeof limits.published !== "boolean") {
        errors.push(`${pLabel}.limits: "published" must be a boolean`);
      }
      if (!Array.isArray(limits.windows)) {
        errors.push(`${pLabel}.limits: "windows" must be an array`);
      } else {
        let hasNumericAmount = false;
        limits.windows.forEach((winRaw, wIdx) => {
          const wLabel = `${pLabel}.limits.windows[${wIdx}]`;
          if (!winRaw || typeof winRaw !== "object" || Array.isArray(winRaw)) {
            errors.push(`${wLabel}: must be an object`);
            return;
          }
          const w = winRaw as Record<string, unknown>;
          if (typeof w.kind !== "string" || !kindSet.has(w.kind)) {
            errors.push(`${wLabel}: invalid kind "${String(w.kind)}"`);
          }
          if (
            w.kind === "rolling" &&
            (typeof w.hours !== "number" || !Number.isInteger(w.hours) || w.hours <= 0)
          ) {
            errors.push(`${wLabel}: rolling window requires positive integer "hours"`);
          }
          if (typeof w.unit !== "string" || !unitSet.has(w.unit)) {
            errors.push(`${wLabel}: invalid unit "${String(w.unit)}"`);
          }
          if (w.amount !== null && (typeof w.amount !== "number" || w.amount < 0)) {
            errors.push(`${wLabel}: "amount" must be a non-negative number or null`);
          }
          if (typeof w.amount === "number") {
            hasNumericAmount = true;
          }
        });

        if (limits.published === true && !hasNumericAmount) {
          errors.push(
            `${pLabel}.limits: "published" is true, so at least one window must have a numeric "amount"`
          );
        }
        if (limits.published === false && hasNumericAmount) {
          errors.push(
            `${pLabel}.limits: "published" is false, so all window "amount" values must be null`
          );
        }
      }
    }

    if (!Array.isArray(p.sources) || p.sources.length === 0) {
      errors.push(`${pLabel}: "sources" must contain at least one URL`);
    } else {
      for (const src of p.sources) {
        if (!isHttpsUrl(src)) {
          errors.push(`${pLabel}: invalid https:// source URL "${String(src)}"`);
        } else if (hasAffiliateTracking(src)) {
          errors.push(`${pLabel}: source URL must not contain affiliate parameters`);
        }
      }
    }
  });

  return { errors, warnings };
}

export function validateDataDir(
  dataDir: string,
  now: Date = new Date()
): ValidationResult {
  const files = readdirSync(dataDir)
    .filter((f) => f.endsWith(".json"))
    .sort();

  const errors: string[] = [];
  const warnings: string[] = [];
  const tools: VendorTool[] = [];
  const seenToolIds = new Set<string>();
  const seenPlanIds = new Set<string>();

  if (files.length === 0) {
    errors.push(`No JSON files found in ${dataDir}`);
    return { errors, warnings, tools };
  }

  for (const file of files) {
    const fullPath = join(dataDir, file);
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(fullPath, "utf8"));
    } catch (err) {
      errors.push(`${file}: invalid JSON (${(err as Error).message})`);
      continue;
    }

    const res = validateToolObject(parsed, file, now);
    errors.push(...res.errors);
    warnings.push(...res.warnings);

    if (res.errors.length === 0) {
      const tool = parsed as VendorTool;
      const expectedFile = `${tool.toolId}.json`;
      if (file !== expectedFile) {
        errors.push(
          `${file}: filename must match toolId ("${expectedFile}")`
        );
      }
      if (seenToolIds.has(tool.toolId)) {
        errors.push(`${file}: duplicate toolId "${tool.toolId}"`);
      }
      seenToolIds.add(tool.toolId);

      for (const plan of tool.plans) {
        if (seenPlanIds.has(plan.id)) {
          errors.push(`${file}: duplicate plan id "${plan.id}"`);
        }
        seenPlanIds.add(plan.id);
      }

      tools.push(tool);
    }
  }

  return { errors, warnings, tools };
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const rootDir = resolve(fileURLToPath(new URL("..", import.meta.url)));
  const dataDir = join(rootDir, "data");
  const { errors, warnings, tools } = validateDataDir(dataDir);

  for (const warning of warnings) {
    console.warn(`WARN: ${warning}`);
  }
  if (errors.length > 0) {
    for (const error of errors) {
      console.error(`ERROR: ${error}`);
    }
    process.exit(1);
  }

  const totalPlans = tools.reduce((sum, t) => sum + t.plans.length, 0);
  console.log(
    `Validated ${tools.length} vendors and ${totalPlans} plans (${warnings.length} warnings, 0 errors).`
  );
}
