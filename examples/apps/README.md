# Promptly AI app templates

[Try all six examples](https://docs.promptlycms.com/guides/application-templates/) · [Download the source](https://docs.promptlycms.com/examples/apps.zip)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbarclayd%2Fpromptly-package%2Ftree%2Fmain%2Fexamples%2Fapps)

A single deployment includes six interactive starters. Each has two sample cases, an editable brief, a local text transformation and a system prompt to publish in Promptly. Samples work offline after loading and never send messages. They illustrate the workflow using rules, without model inference.

| Open | Starter | Try it |
| --- | --- | --- |
| [#support](https://docs.promptlycms.com/guides/application-templates/#support) | Customer support assistant | Delete the order number and draft again. |
| [#email](https://docs.promptlycms.com/guides/application-templates/#email) | Personalised follow-up | Change the name, topic and question. |
| [#editor](https://docs.promptlycms.com/guides/application-templates/#editor) | Content editor | Apply an edit and undo it. |
| [#summary](https://docs.promptlycms.com/guides/application-templates/#summary) | Document summariser | Highlight decisions and action owners. |
| [#product](https://docs.promptlycms.com/guides/application-templates/#product) | Product description writer | Edit the listed features. |
| [#agency](https://docs.promptlycms.com/guides/application-templates/#agency) | Multi-client chatbot | Ask two businesses the same question. Each turn is independent. |

## Run locally

With [Bun](https://bun.sh/) installed, run `bun test` and `bun run dev` from this folder. Open http://127.0.0.1:3030/ and choose a template. The server only binds to loopback. To deploy the gallery as-is, use the Vercel button or select this folder as the root directory, the Other framework preset and `public` output. No keys are needed to run sample mode. Set the start page by changing the default selection in `public/app.js`. Edit cases and local transformations in `public/presets.js`.

## Try live drafts

1. Open **Starter prompt** and paste it into a new Promptly system message. Set Claude Sonnet 4.6 and a required string variable named `brief`. Put `${brief}` in the user message. Test, publish and copy the prompt ID.
2. In your private server environment, set `ANTHROPIC_API_KEY`. For the first five templates, set `PROMPTLY_API_KEY`, an independent random `APP_ACCESS_TOKEN` of at least 24 characters, and the relevant `SUPPORT_PROMPT_ID`, `EMAIL_PROMPT_ID`, `EDITOR_PROMPT_ID`, `SUMMARY_PROMPT_ID` or `PRODUCT_PROMPT_ID`. Unconfigured templates cannot make live calls.
3. For client chat, publish each client’s prompt in its own workspace. Set distinct `FIELDDAY_ACCESS_TOKEN`, `FIELDDAY_PROMPTLY_API_KEY` and `FIELDDAY_PROMPT_ID` values, and their `CEDAR_` equivalents. Never reuse access tokens across clients or with the rest of the app.
4. Restart or redeploy, expand **Use a live prompt** and enter only the applicable app access token. Provider credentials and Promptly keys stay on the server. Confirm the displayed version against [Promptly](https://app.promptlycms.com/prompts). Live runs send the brief to Claude and may cost money. The server uses the published instructions, a 500-token limit and provider temperature defaults.

Use fictional inputs for trials, protect private deployments and set provider spend limits. Before providing customer access, replace shared tokens with user authentication, enforce workspace membership and rate limits, and review retention and logging. Never commit credentials. For detailed instructions, see [the setup guide](https://docs.promptlycms.com/guides/application-templates/#connect-a-published-prompt).

The app code is MIT licensed. The included Inter typeface is distributed under its [SIL Open Font License](public/OFL.txt).
