export const MODEL_FAMILIES = [
  "claude",
  "gpt",
  "gemini",
  "grok",
  "glm",
  "kimi",
  "qwen",
  "deepseek",
  "swe",
  "multi",
] as const;

export const WINDOW_KINDS = [
  "rolling",
  "daily",
  "weekly",
  "monthly",
  "pay-as-you-go",
] as const;

export const LIMIT_UNITS = [
  "messages",
  "tokens",
  "credits",
  "requests",
  "usd",
  "hours-of-model-use",
  "unknown",
] as const;

export const FORBIDDEN_AETW_FIELDS = [
  "articlePath",
  "summary",
  "order",
  "fit",
] as const;

export const VENDOR_TOOL_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://aetw-labs.github.io/coding-plans/schema.json",
  title: "CodingPlansDataset",
  description:
    "Open dataset of AI coding subscriptions, prices, included models, and usage limits.",
  type: "object",
  additionalProperties: false,
  required: ["version", "verifiedOn", "tools", "plans"],
  properties: {
    version: { type: "string", minLength: 1 },
    verifiedOn: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    tools: {
      type: "array",
      minItems: 1,
      items: { $ref: "#/$defs/vendorTool" },
    },
    plans: {
      type: "array",
      minItems: 1,
      items: { $ref: "#/$defs/flattenedPlan" },
    },
  },
  $defs: {
    limitWindow: {
      type: "object",
      additionalProperties: false,
      required: ["kind", "unit", "amount"],
      properties: {
        kind: { type: "string", enum: [...WINDOW_KINDS] },
        hours: { type: "integer", minimum: 1 },
        unit: { type: "string", enum: [...LIMIT_UNITS] },
        amount: { type: ["number", "null"], minimum: 0 },
        minAmount: { type: ["number", "null"], minimum: 0 },
        maxAmount: { type: ["number", "null"], minimum: 0 },
        creditValueUSD: { type: ["number", "null"], minimum: 0 },
        notes: { type: "string" },
      },
    },
    planLimits: {
      type: "object",
      additionalProperties: false,
      required: ["text", "windows", "published"],
      properties: {
        text: { type: "string", minLength: 1 },
        windows: {
          type: "array",
          items: { $ref: "#/$defs/limitWindow" },
        },
        published: { type: "boolean" },
      },
    },
    codingPlan: {
      type: "object",
      additionalProperties: false,
      required: [
        "id",
        "plan",
        "priceMonthlyUSD",
        "priceMonthlyAnnualUSD",
        "includedModels",
        "extraCostModels",
        "access",
        "limits",
        "sources",
      ],
      properties: {
        id: { type: "string", pattern: "^[a-z0-9-]+$" },
        plan: { type: "string", minLength: 1 },
        priceMonthlyUSD: { type: "number", minimum: 0 },
        priceMonthlyAnnualUSD: { type: ["number", "null"], minimum: 0 },
        includedModels: {
          type: "array",
          minItems: 1,
          items: { type: "string", enum: [...MODEL_FAMILIES] },
        },
        extraCostModels: {
          type: "array",
          items: { type: "string", enum: [...MODEL_FAMILIES] },
        },
        access: { type: "string", minLength: 1 },
        limits: { $ref: "#/$defs/planLimits" },
        sources: {
          type: "array",
          minItems: 1,
          items: { type: "string", pattern: "^https://" },
        },
      },
    },
    vendorTool: {
      type: "object",
      additionalProperties: false,
      required: ["toolId", "name", "vendor", "sourceUrl", "verifiedOn", "plans"],
      properties: {
        toolId: { type: "string", pattern: "^[a-z0-9-]+$" },
        name: { type: "string", minLength: 1 },
        vendor: { type: "string", minLength: 1 },
        sourceUrl: { type: "string", pattern: "^https://" },
        verifiedOn: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
        plans: {
          type: "array",
          minItems: 1,
          items: { $ref: "#/$defs/codingPlan" },
        },
      },
    },
    flattenedPlan: {
      allOf: [
        { $ref: "#/$defs/codingPlan" },
        {
          type: "object",
          required: ["toolId", "toolName", "vendor", "toolSourceUrl", "verifiedOn"],
          properties: {
            toolId: { type: "string", pattern: "^[a-z0-9-]+$" },
            toolName: { type: "string", minLength: 1 },
            vendor: { type: "string", minLength: 1 },
            toolSourceUrl: { type: "string", pattern: "^https://" },
            verifiedOn: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
          },
        },
      ],
    },
  },
} as const;
