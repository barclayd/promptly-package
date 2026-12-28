import {
  createPromptlyClient,
  type PromptResponse,
} from '@promptlycms/prompts';
import { draftReply } from './draft';
import editor from './index.html';
import { sampleReply, tickets } from './samples';

const published: PromptResponse = {
  promptId: 'delivery-reply',
  promptName: 'Delivery reply',
  version: '1.1.0',
  systemMessage:
    'Apologise for the delay. Ask for an order number only if missing. Do not promise a date. Reply in plain text.',
  // biome-ignore lint/suspicious/noTemplateCurlyInString: Promptly template syntax
  userMessage: 'Ticket: ${ticket}',
  config: {
    schema: [
      {
        id: 'ticket',
        name: 'ticket',
        type: 'string',
        params: {},
        validations: [],
      },
    ],
    model: 'example',
    temperature: 0,
    inputData: null,
    inputDataRootName: null,
  },
};

// Local demonstration only. The only accepted inputs are the two fictional tickets.
export const startEditor = () =>
  Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    maxRequestBodySize: 2048,
    development: false,
    routes: {
      '/': editor,
      '/prompts/delivery-reply': { GET: () => Response.json(published) },
      '/api/draft': {
        POST: async (request, host) => {
          if (request.headers.get('Origin') !== host.url.origin) {
            return new Response(null, { status: 403 });
          }
          if (request.headers.get('Content-Type') !== 'application/json') {
            return new Response(null, { status: 415 });
          }
          const body = await request.json().catch(() => null);
          const sample = tickets.find(({ ticket }) => ticket === body?.ticket);
          if (!sample) {
            return new Response(null, { status: 400 });
          }

          const client = createPromptlyClient({
            apiKey: 'local-example',
            baseUrl: host.url.href,
            model: (id) => id,
          });
          try {
            const result = await draftReply(
              client,
              published.promptId,
              sample.ticket,
              async ({ prompt }) => ({ text: sampleReply(prompt) }),
            );
            return Response.json(result, {
              headers: { 'Cache-Control': 'no-store' },
            });
          } catch {
            return new Response(null, { status: 502 });
          }
        },
      },
    },
  });

if (import.meta.main) {
  const server = startEditor();
  console.log(
    `Open ${server.url.href} to try the editor. Press Ctrl+C to stop.`,
  );
}
