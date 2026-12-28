# Draft a delivery reply

Run either example with [Bun](https://bun.sh/) in this directory.

```sh
bun install --frozen-lockfile
bun run composer
bun run editor
```

The examples use the published Promptly SDK with simulated API responses on `127.0.0.1`. No credentials, external model calls or workspace changes are needed.

## Check a composer

[Fetch a composer in TypeScript](https://docs.promptlycms.com/guides/fetching-composers/#run-the-email-example) walks through `composer.ts`. Both prompts get the same ticket. The script checks the messages and final HTML, prints the email and exits.

## Try the draft button

Open the URL printed by `bun run editor`. Generate a reply to order 4821, discard it, then switch to the ticket without an order number. The suggestion should ask for one. Use the draft and undo to get your original text back. Reloading loses all edits. Stop the server with Ctrl+C.

- `index.html` and `browser.ts` connect the editor to a local POST route.
- `editor.ts` keeps the suggestion separate until you choose **Use draft**.
- `cms-draft.ts` only accepts the two sample tickets. It serves the prompt fixture and calls `draftReply` in `draft.ts`.
- `samples.ts` supplies fixed model replies. Change one to check a different tone.

Run `bun test` to check both tickets and the local route’s input handling. The separate `suggest-reply.ts` helper is for a live integration only. Neither example imports it.

Keep the example server local. Follow [the integration tutorial](https://docs.promptlycms.com/guides/embedded-cms-drafting/) to connect `draftReply` to an authenticated CMS route and a paid model.
