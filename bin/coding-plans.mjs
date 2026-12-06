#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const plansPath = join(__dirname, '..', 'dist', 'plans.json');

function printHelp() {
  console.log(`Usage: coding-plans list [--vendor <name>] [--json]

Commands:
  list    List bundled AI coding plans

Options:
  --vendor <name>  Filter by vendor, tool name, or toolId (case-insensitive)
  --json           Output raw JSON
  -h, --help       Show this help message`);
}

function main(argv) {
  if (argv.includes('-h') || argv.includes('--help') || argv.length === 0) {
    printHelp();
    return 0;
  }

  const [cmd, ...rest] = argv;
  if (cmd !== 'list') {
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    return 1;
  }

  let vendor = null;
  let asJson = false;
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--json') {
      asJson = true;
    } else if (arg === '--vendor') {
      vendor = rest[i + 1] ?? '';
      i += 1;
    } else if (arg.startsWith('--vendor=')) {
      vendor = arg.slice('--vendor='.length);
    } else {
      console.error(`Unknown option: ${arg}`);
      return 1;
    }
  }

  const dataset = JSON.parse(readFileSync(plansPath, 'utf8'));
  let tools = dataset.tools ?? [];
  if (vendor) {
    const needle = vendor.toLowerCase();
    tools = tools.filter(
      (t) =>
        t.vendor.toLowerCase().includes(needle) ||
        t.name.toLowerCase().includes(needle) ||
        t.toolId.toLowerCase().includes(needle),
    );
  }

  if (asJson) {
    console.log(JSON.stringify(tools, null, 2));
    return 0;
  }

  const rows = [];
  for (const tool of tools) {
    for (const plan of tool.plans) {
      rows.push({
        vendor: tool.vendor,
        tool: tool.name,
        plan: plan.plan,
        monthly: plan.priceMonthlyUSD != null ? `$${plan.priceMonthlyUSD}` : '-',
        annual: plan.priceMonthlyAnnualUSD != null ? `$${plan.priceMonthlyAnnualUSD}` : '-',
        id: plan.id,
      });
    }
  }

  if (rows.length === 0) {
    console.log('No matching plans found.');
    return 0;
  }

  const headers = { vendor: 'Vendor', tool: 'Tool', plan: 'Plan', monthly: 'Monthly', annual: 'Annual/mo', id: 'ID' };
  const cols = Object.keys(headers);
  const widths = Object.fromEntries(
    cols.map((c) => [c, Math.max(headers[c].length, ...rows.map((r) => String(r[c]).length))]),
  );
  const fmt = (obj) => cols.map((c) => String(obj[c]).padEnd(widths[c])).join('  ');
  console.log(fmt(headers));
  console.log(cols.map((c) => '-'.repeat(widths[c])).join('  '));
  for (const row of rows) {
    console.log(fmt(row));
  }
  return 0;
}

process.exitCode = main(process.argv.slice(2));
