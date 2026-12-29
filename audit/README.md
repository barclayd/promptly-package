# Promptly audit

Find prompt candidates in a JavaScript or TypeScript project before deciding which ones to move to a CMS. The audit reads the selected directory locally. It needs no account, model or API key.

## Run from source

From the [Promptly SDK repository](https://github.com/barclayd/promptly-package), install dependencies once. Replace the last argument with your project path.

```sh
bun install --frozen-lockfile --ignore-scripts
bun src/cli/audit-standalone.ts /path/to/app
```

For the standalone archive, run `bun run build` from the SDK root, then `cd audit && bun pm pack`. Install the resulting archive in a separate tools directory. The installed command is `promptly-audit [directory] [--json]`. With a compatible SDK release, use `promptly audit [directory] [--json]`. Both commands default to the current directory.

## Interpret a report

- Each candidate points to a relative file, line and column. The scanner recognises literal fields such as `system`, `prompt`, `systemMessage`, `userMessage`, `instructions`, names ending in `Prompt` or `PromptTemplate`, and chat messages with a literal role.
- `duplicateOf` points to the first matching text. `differentInputsFrom` marks similar templates with different placeholder names or order. Inspect expressions such as `${ticket.id}` before extracting a flat input. Literal strings in `model` fields and simple model factory calls contribute to the distinct model count.
- Lengths use four characters per token before interpolation. The long prompt count uses the 2,000-token estimate. Use a model-specific tokenizer and real input sizes for billing estimates.
- Results omit raw prompt text, variable names and model IDs. File paths can still disclose project names. Review the report before sharing it.

The TypeScript parser reads JS, JSX, TS and TSX, including CommonJS and ESM variants. The scan respects `.gitignore` rules inside the selected tree, skips symbolic links, hidden files, common build and dependency folders, declarations, generated and minified suffixes, binary files and files larger than 1 MiB. The skipped count covers oversize and binary candidates. It never executes the project or loads its configuration. Dynamic construction, imports and unusual key names may be missed. Inspect tests and sample data before deciding a result belongs to a production path.

[Plan a migration](https://promptlycms.com/guides/move-prompts-out-of-code) or use the [migration skill](https://github.com/barclayd/promptly-package/tree/main/skills/promptly-migrate).

## License

The [MIT license](LICENSE) here applies to the standalone audit tool, including its source files `src/cli/audit.ts`, `src/cli/audit-command.ts` and `src/cli/audit-standalone.ts` in the parent repository. The SDK and examples retain their own terms.
