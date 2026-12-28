import { deepStrictEqual, strictEqual } from 'node:assert';
import {
  type ComposerResponse,
  createPromptlyClient,
} from '@promptlycms/prompts';

const ticket = 'Order 4821 was due yesterday.';
const published: ComposerResponse = {
  composerId: 'delayed-delivery',
  composerName: 'Delayed delivery email',
  version: '1.0.0',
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
    inputData: null,
    inputDataRootName: null,
  },
  segments: [
    { type: 'html_block', html: '<h2>Your delivery</h2>' },
    {
      type: 'prompt',
      promptId: 'ack',
      promptName: 'Delivery acknowledgement',
      version: '1.0.0',
      systemMessage:
        'Acknowledge the delay in one sentence. Do not promise a date.',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: Promptly template syntax
      userMessage: 'Ticket: ${ticket}',
      config: { model: 'example', temperature: 0 },
    },
    {
      type: 'prompt',
      promptId: 'next',
      promptName: 'Delivery next step',
      version: '1.0.0',
      systemMessage:
        'Write one next step. Ask for an order number only if missing.',
      // biome-ignore lint/suspicious/noTemplateCurlyInString: Promptly template syntax
      userMessage: 'Ticket: ${ticket}',
      config: { model: 'example', temperature: 0 },
    },
    { type: 'html_block', html: '<p>Thanks, the support team</p>' },
  ],
};

// Stand in for the published composer API. Nothing leaves this machine.
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  routes: {
    '/composers/delayed-delivery': { GET: () => Response.json(published) },
  },
});

try {
  const client = createPromptlyClient({
    apiKey: 'local-example',
    baseUrl: server.url.href,
    model: (id) => id,
  });
  const email = await client.getComposer('delayed-delivery', {
    input: { ticket },
  });
  deepStrictEqual(
    email.prompts.map(({ promptName, prompt }) => [promptName, prompt]),
    [
      ['Delivery acknowledgement', `Ticket: ${ticket}`],
      ['Delivery next step', `Ticket: ${ticket}`],
    ],
  );

  // Adjacent references have no separator. Include a line break in the first reply.
  const html = email.formatComposer({
    deliveryAcknowledgement: { text: 'Sorry your delivery is late.\n' },
    deliveryNextStep: { text: 'We can check the tracking for order 4821.' },
  });
  strictEqual(
    html,
    '<h2>Your delivery</h2>Sorry your delivery is late.<br>We can check the tracking for order 4821.<p>Thanks, the support team</p>',
  );
  console.log(html);
} finally {
  server.stop(true);
}
