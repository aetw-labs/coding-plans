# Changelog

All notable changes to this dataset and package will be documented in this file.
Versions use calendar versioning (`YYYY.M.D`).

## [Unreleased]

### Fixed
- Daily CMS sync no longer reverts community data changes: the copy with the newest `verifiedOn` wins (#13).

## [2026.12.15] - 2026-12-15

### Added
- Amazon Q Developer Free and Pro plans (`data/amazon-q.json`), by @suirindo (#10).
- `coding-plans list [--vendor <name>] [--json]` command, by @s1reyash (#7).

## [2026.12.6] - 2026-12-06

### Added
- Initial public release covering 11 AI coding tools and API baselines (`claude-code`, `codex`, `cursor`, `glm-coding-plan`, `github-copilot`, `google-antigravity`, `windsurf`, `openrouter`, `kimi-code`, `qwen-code`, `deepseek`).
- Typed ESM package exports (`plans`, `tools`, `dataset`, `getPlan`, `byTool`, `byVendor`, `DATA_VERSION`, `VERIFIED_ON`).
- JSON Schema (`dist/schema.json`), 45-day/90-day freshness validation (`scripts/validate.ts`), and daily Sanity sync script (`scripts/sync-from-aetw.ts`).
