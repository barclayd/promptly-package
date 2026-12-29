# Promptly workflows for n8n

[Follow the setup tutorial](https://docs.promptlycms.com/guides/n8n-workflows/). Three MIT-licensed templates with manual triggers and offline sample branches.

- [Support assistant](support.json) asks for an order number only when missing.
- [Personalised email](email.json) drafts a follow-up using a name, a conversation and a question.
- [Client instructions](client.json) keeps collection policies in the client’s Promptly workspace.

Import one JSON file from n8n’s workflow menu and execute it manually. **Review draft** contains the example text. Nothing is sent to customers. Keep the supplied brief unchanged for local sample mode.

For the optional live branch, follow the linked tutorial to publish a Claude Sonnet 4.6 prompt with a string variable named `brief`. Add separate Header Auth credentials in n8n for Promptly (Authorization with Bearer) and Anthropic (x-api-key). Set the prompt ID in **Example settings** before enabling live mode. Live runs send the brief to Claude and may incur provider charges. Review retained execution data before use. Never embed keys in a workflow export.

To edit the examples, update `generate.mjs` and run `bun examples/n8n/generate.mjs` from the repository root. Format the JSON with `bunx biome format --write examples/n8n`. Run `bun test examples/n8n` to check the committed files against the generator.
