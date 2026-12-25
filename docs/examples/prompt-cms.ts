import { deepStrictEqual, strictEqual } from 'node:assert';
import { createPromptlyClient, type PromptResponse } from '../../src/index.ts';

const ticket = 'My delivery was due yesterday. What should I do?';
const original: PromptResponse = {
  promptId: 'delivery-reply',
  promptName: 'Delivery reply',
  version: '1.0.0',
  systemMessage: 'Apologise briefly for the delay.',
  // biome-ignore lint/suspicious/noTemplateCurlyInString: CMS template variable syntax
  userMessage: '${ticket}',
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

// Simulate the published API on loopback. Drafts never enter this endpoint.
let published = original;
const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 0,
  fetch: (request) => {
    const { pathname, searchParams } = new URL(request.url);
    const version = searchParams.get('version');
    const prompt = version === original.version ? original : published;
    if (
      pathname !== `/prompts/${prompt.promptId}` ||
      (version && version !== prompt.version)
    ) {
      return new Response(null, { status: 404 });
    }
    return Response.json(prompt, { headers: { 'Cache-Control': 'no-store' } });
  },
});

try {
  const client = createPromptlyClient({
    baseUrl: server.url.href,
    apiKey: 'local-example',
    model: (modelId) => modelId,
  });

  const read = async (stage: string, version?: string) => {
    const prompt = await client.getPrompt('delivery-reply', { version });
    const message = prompt.userMessage({ ticket });
    strictEqual(message, ticket);
    strictEqual(prompt.promptId, 'delivery-reply');
    console.log(
      `${stage} · ${prompt.promptId} · ${prompt.version}\n${prompt.systemMessage}\n${message}\n`,
    );
    return { version: prompt.version, instructions: prompt.systemMessage };
  };

  const baseline = await read('Before editing');
  strictEqual(baseline.version, '1.0.0');

  const draft = {
    ...original,
    version: '1.1.0',
    systemMessage: `${original.systemMessage} Ask for the order number so support can check the tracking.`,
  };
  deepStrictEqual(await read('Draft saved'), baseline);

  // In Promptly, a person or an authorised agent publishes the reviewed draft.
  published = draft;
  deepStrictEqual(await read('After publishing'), {
    version: '1.1.0',
    instructions: draft.systemMessage,
  });
  deepStrictEqual(await read('Pinned to the original', '1.0.0'), baseline);
} finally {
  server.stop(true);
}
