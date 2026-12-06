export type ModelFamily =
  | "claude"
  | "gpt"
  | "gemini"
  | "grok"
  | "glm"
  | "kimi"
  | "qwen"
  | "deepseek"
  | "swe"
  | "multi";

export type LimitWindowKind =
  | "rolling"
  | "daily"
  | "weekly"
  | "monthly"
  | "pay-as-you-go";

export type LimitUnit =
  | "messages"
  | "tokens"
  | "credits"
  | "requests"
  | "usd"
  | "hours-of-model-use"
  | "unknown";

export interface LimitWindow {
  kind: LimitWindowKind;
  /** Required when kind === "rolling" (e.g. 5 for a 5-hour rolling window). */
  hours?: number;
  unit: LimitUnit;
  /** Published numeric cap, or null when the vendor does not publish one. */
  amount: number | null;
  /** Optional range bounds when the vendor publishes a range (e.g. 17-180 messages). */
  minAmount?: number | null;
  maxAmount?: number | null;
  /** Optional USD value per credit when officially published by the vendor (e.g. $0.01/credit). */
  creditValueUSD?: number | null;
  notes?: string;
}

export interface PlanLimits {
  /** The vendor's stated limit wording. */
  text: string;
  windows: LimitWindow[];
  /** True only when at least one numeric window cap is published by the vendor. */
  published: boolean;
}

export interface CodingPlanEntry {
  /** Globally unique plan identifier, e.g. "claude-code-pro". */
  id: string;
  /** Display plan tier name, e.g. "Pro". */
  plan: string;
  priceMonthlyUSD: number;
  priceMonthlyAnnualUSD: number | null;
  includedModels: ModelFamily[];
  extraCostModels: ModelFamily[];
  access: string;
  limits: PlanLimits;
  sources: string[];
}

export interface VendorTool {
  toolId: string;
  name: string;
  vendor: string;
  sourceUrl: string;
  /** ISO YYYY-MM-DD date when prices and limits were last verified on the vendor's page. */
  verifiedOn: string;
  plans: CodingPlanEntry[];
}

export interface FlattenedCodingPlan extends CodingPlanEntry {
  toolId: string;
  toolName: string;
  vendor: string;
  toolSourceUrl: string;
  verifiedOn: string;
}

export interface CodingPlansDataset {
  version: string;
  verifiedOn: string;
  tools: VendorTool[];
  plans: FlattenedCodingPlan[];
}
