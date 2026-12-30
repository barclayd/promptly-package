# @promptlycms/prompts

## 0.7.1

### Patch Changes

- [#41](https://github.com/barclayd/promptly-package/pull/41) [`0cdb927`](https://github.com/barclayd/promptly-package/commit/0cdb92790fa4c5742ee74166e111a4521436242a) Thanks [@barclayd](https://github.com/barclayd)! - Clarify search results for SDK and API guides and link Markdown downloads to their HTML documentation.

- [#43](https://github.com/barclayd/promptly-package/pull/43) [`7e1dbc0`](https://github.com/barclayd/promptly-package/commit/7e1dbc0b7c7746cda3885c8434bdac09b066742e) Thanks [@barclayd](https://github.com/barclayd)! - Show the composer output up front, add a read-only MCP setup and connect the drafting guides to sample prompts.

## 0.7.0

### Minor Changes

- [#38](https://github.com/barclayd/promptly-package/pull/38) [`4e29430`](https://github.com/barclayd/promptly-package/commit/4e294303d3cdedafcf76d7cea5b0acf1e5e8f82b) Thanks [@barclayd](https://github.com/barclayd)! - Add `promptly audit` to find hardcoded prompts, duplicates and variable differences in TypeScript and JavaScript projects. The command runs locally and can emit a JSON report without prompt text.

### Patch Changes

- [#37](https://github.com/barclayd/promptly-package/pull/37) [`0d437ca`](https://github.com/barclayd/promptly-package/commit/0d437ca7d032aa72b6a545107b7aa6f8fb944985) Thanks [@barclayd](https://github.com/barclayd)! - Add a CMS drafting tutorial and runnable examples for previewing a delivery reply and assembling a two-prompt email.

- [#35](https://github.com/barclayd/promptly-package/pull/35) [`db9d01b`](https://github.com/barclayd/promptly-package/commit/db9d01b6490b370699e1be9b6a42eac903374878) Thanks [@barclayd](https://github.com/barclayd)! - Document how to connect a team to Promptly over MCP, compare prompt versions and fetch a published email composer with the SDK.

- [#38](https://github.com/barclayd/promptly-package/pull/38) [`4e29430`](https://github.com/barclayd/promptly-package/commit/4e294303d3cdedafcf76d7cea5b0acf1e5e8f82b) Thanks [@barclayd](https://github.com/barclayd)! - Add six deployable AI application examples and three n8n workflows for teams using published prompts.

## 0.6.3

### Patch Changes

- [#30](https://github.com/barclayd/promptly-package/pull/30) [`72fff02`](https://github.com/barclayd/promptly-package/commit/72fff02f12d460c9fe198a967ed5149c4458893d) Thanks [@barclayd](https://github.com/barclayd)! - Support optional schema fields end to end.

  - **Codegen** now reflects schema field optionality in generated types. Fields declared with `.optional()`, `.nullish()`, or `.default()` are emitted as optional properties (`name?: type`), and `.nullable()`/`.nullish()` widen the value type to include `| null`. Previously all schema fields were emitted as required, forcing callers to pass optional variables. Applies to both prompt (`PromptVariableMap`) and composer (`ComposerVariableMap`) types.
  - **Runtime** `interpolate()` now renders a `[not provided]` placeholder (exported as `NOT_PROVIDED_PLACEHOLDER`) when a template variable is absent — a missing key, `undefined`, or `null`. Previously a missing variable left a raw `${var}` in the prompt and an explicit `undefined` rendered as the string `"undefined"`, neither of which signalled absence to the model. Interpolation is now a single pass, so injected values are no longer re-interpolated.

## 0.6.2

### Patch Changes

- [#28](https://github.com/barclayd/promptly-package/pull/28) [`8246366`](https://github.com/barclayd/promptly-package/commit/824636648b6f600e1b4d5e0b377dc72dd6819e62) Thanks [@barclayd](https://github.com/barclayd)! - Codegen now warns when composer fetch fails instead of silently dropping types from `promptly-env.d.ts`. The generated file always emits `ComposerVariableMap` and `ComposerPromptMap` interfaces (empty when no composers are returned) so its shape stays stable run-to-run.

## 0.6.1

### Patch Changes

- [#26](https://github.com/barclayd/promptly-package/pull/26) [`af507c4`](https://github.com/barclayd/promptly-package/commit/af507c4d0ccba4a264ace20b66cefbbd99f0fecc) Thanks [@barclayd](https://github.com/barclayd)! - Preserve visible paragraph spacing when text prompt output is inserted into a standalone composer paragraph.

## 0.6.0

### Minor Changes

- [#24](https://github.com/barclayd/promptly-package/pull/24) [`caa390f`](https://github.com/barclayd/promptly-package/commit/caa390f42792c47ef11640616342a9cf5c020764) Thanks [@barclayd](https://github.com/barclayd)! - Preserve composer line breaks by default when formatting prompt text and static rich-text segments.

## 0.5.0

### Minor Changes

- [#21](https://github.com/barclayd/promptly-package/pull/21) [`8df0df3`](https://github.com/barclayd/promptly-package/commit/8df0df3892edfcd66c45a5eff1232a760a5888e9) Thanks [@barclayd](https://github.com/barclayd)! - Add `html_block` segment type for raw-HTML blocks authored in the Promptly composer. Variable references inside HTML blocks are interpolated normally; embedded prompt references are passed through opaquely. Codegen extracts variable names from html_block content.

### Patch Changes

- [#22](https://github.com/barclayd/promptly-package/pull/22) [`4678918`](https://github.com/barclayd/promptly-package/commit/46789180b6df6cbb5d083879e0bd421e4356396f) Thanks [@barclayd](https://github.com/barclayd)! - Narrow generated composer APIs to known composer IDs and emit valid identifier composer keys without quotes.

## 0.4.1

### Patch Changes

- [#19](https://github.com/barclayd/promptly-package/pull/19) [`375b6a8`](https://github.com/barclayd/promptly-package/commit/375b6a8e4941383133d4cd964a37fac60807ea5c) Thanks [@barclayd](https://github.com/barclayd)! - Include static segment variables in composer codegen output

## 0.4.0

### Minor Changes

- [#17](https://github.com/barclayd/promptly-package/pull/17) [`54c97af`](https://github.com/barclayd/promptly-package/commit/54c97afb2ff629428fcaba75289bb7e25e980033) Thanks [@barclayd](https://github.com/barclayd)! - Generate accurate TypeScript types from schema fields in codegen output. Variables with non-string types (e.g. `number`, `boolean`, `string[]`) are now correctly typed in `promptly-env.d.ts` instead of always being `string`. Also widens the `typescript` peer dependency to support both v5 and v6.

## 0.3.0

### Minor Changes

- [#15](https://github.com/barclayd/promptly-package/pull/15) [`187a947`](https://github.com/barclayd/promptly-package/commit/187a94727d7f97c46fd5953baca47655d518e67e) Thanks [@barclayd](https://github.com/barclayd)! - Add composer support: `getComposer()`, `getComposers()`, and `formatComposer()` for fetching and assembling multi-segment composer documents. Codegen now generates `ComposerVariableMap` and `ComposerPromptMap` types.

## 0.2.0

### Minor Changes

- [#13](https://github.com/barclayd/promptly-package/pull/13) [`7e61c6b`](https://github.com/barclayd/promptly-package/commit/7e61c6b67671dd1bf1176befa0b1c8af843d82a6) Thanks [@barclayd](https://github.com/barclayd)! - Add Claude Sonnet 4.6 model support to CMS display name mapping

## 0.1.2

### Patch Changes

- [#6](https://github.com/barclayd/promptly-package/pull/6) [`5aa8d33`](https://github.com/barclayd/promptly-package/commit/5aa8d33f842391c804532ac9a20707700f3fe4d0) Thanks [@barclayd](https://github.com/barclayd)! - Add documentation site built with Astro Starlight

## 0.1.1

### Patch Changes

- [#4](https://github.com/barclayd/promptly-package/pull/4) [`170e69e`](https://github.com/barclayd/promptly-package/commit/170e69e90bb88b300e003fd9546754b1391e188a) Thanks [@barclayd](https://github.com/barclayd)! - Fix model resolution to map CMS model IDs to valid AI SDK model IDs

- [#4](https://github.com/barclayd/promptly-package/pull/4) [`170e69e`](https://github.com/barclayd/promptly-package/commit/170e69e90bb88b300e003fd9546754b1391e188a) Thanks [@barclayd](https://github.com/barclayd)! - Fix incorrect API names in README and add documentation for model auto-detection, custom model resolver, and schema subpath export
