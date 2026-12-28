# Follow a support prompt from draft to release

A customer asks, “My delivery was due yesterday. What should I do?” A writer edits the reply instructions so the support agent will ask for an order number. When will the app pick up the change?

Run [the example](./prompt-cms.ts) with [Bun](https://bun.sh/) from the root of this repository.

```sh
bun install --frozen-lockfile
bun docs/examples/prompt-cms.ts
```

The example uses the TypeScript SDK in this checkout. A local HTTP fixture simulates the published prompt API. It uses a fictional ticket and needs no account, API key or model call. The console prints the instructions and the interpolated user message that would go to a model.

| Step | ID | Version returned | Instructions |
| --- | --- | --- | --- |
| Before editing | `delivery-reply` | 1.0.0 | Apologise for the delay |
| After saving a draft | `delivery-reply` | 1.0.0 | Still just the apology |
| After publishing | `delivery-reply` | 1.1.0 | Also ask for an order number |
| Request pinned to 1.0.0 | `delivery-reply` | 1.0.0 | Original instructions |

Each read makes a fresh request. The fixture returns `Cache-Control: no-store`. If your app caches prompt responses, invalidate the entry or wait for it to expire before checking a new release.

## Draft a reply or assemble an email

[Run the Bun examples](./drafting/) with the published SDK. [Try the CMS draft button](https://docs.promptlycms.com/guides/embedded-cms-drafting/) in your browser or [preview the email composer](https://docs.promptlycms.com/guides/fetching-composers/#run-the-email-example) with two fixed replies.

## Try it with your team

Use the [support example](https://promptlycms.com/#example) to compare replies. In your own workspace, publish a prompt with the user template `${ticket}` and use its real ID in the [SDK quick start](https://docs.promptlycms.com/getting-started/quick-start/). Ask a teammate or [connected agent](https://docs.promptlycms.com/mcp/overview/) to edit the draft. Preview the same input before publishing.

For recovery, [pin the previous version](https://docs.promptlycms.com/guides/fetching-prompts/#version-pinning) in your app or [restore an earlier state](https://docs.promptlycms.com/mcp/tools/) into a draft, review it and publish a new version.
