import { expect, test } from 'bun:test';
import { createHandler } from './handler';

const token = 'test-only-long-token-12345';
const env = {
  APP_ACCESS_TOKEN: token,
  SUPPORT_PROMPT_ID: 'support-demo',
  PROMPTLY_API_KEY: 'promptly-test',
  ANTHROPIC_API_KEY: 'anthropic-test',
  FIELDDAY_PROMPT_ID: 'fieldday-demo',
  FIELDDAY_ACCESS_TOKEN: 'fieldday-test-only-long-token',
  FIELDDAY_PROMPTLY_API_KEY: 'fieldday-test',
  CEDAR_PROMPT_ID: 'cedar-demo',
  CEDAR_ACCESS_TOKEN: 'cedar-test-only-long-token',
  CEDAR_PROMPTLY_API_KEY: 'cedar-test',
};

const input = (
  template = 'support',
  secret = token,
  brief = 'Check order 4821.',
) =>
  new Request('https://example.com/api/generate', {
    method: 'POST',
    body: JSON.stringify({ template, brief }),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${secret}`,
    },
  });

const source = {
  promptId: 'support-demo',
  version: '1.0.0',
  systemMessage: 'Draft a reply.',
  userMessage: `Ticket: \${brief}`,
  config: { model: 'claude-sonnet-4.6' },
};

const response = {
  content: [{ type: 'text', text: 'Hello' }],
  stop_reason: 'end_turn',
};

test('server sends the brief only to Claude and never returns keys', async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const handler = createHandler(env, async (url, init) => {
    calls.push({ url, init });
    return Response.json(calls.length === 1 ? source : response);
  });
  const result = await handler(input('support', token, 'Order $&'));
  expect(result.status).toBe(200);
  expect(result.headers.get('cache-control')).toBe('no-store');
  expect(await result.json()).toEqual({ draft: 'Hello', version: '1.0.0' });
  expect(calls.map((c) => c.url)).toEqual([
    'https://api.promptlycms.com/prompts/support-demo',
    'https://api.anthropic.com/v1/messages',
  ]);
  expect(calls[0]?.init.body).toBeUndefined();
  expect(calls[0]?.init.headers).toEqual({
    Authorization: 'Bearer promptly-test',
  });
  expect(JSON.parse(String(calls[1]?.init.body))).toEqual({
    model: 'claude-sonnet-4-6',
    max_tokens: 500,
    system: source.systemMessage,
    messages: [{ role: 'user', content: 'Ticket: Order $&' }],
  });
});

test('client prompts use separate server-controlled workspaces and tokens', async () => {
  const requests: string[] = [];
  const handler = createHandler(env, async (url, init) => {
    requests.push(`${url} ${new Headers(init.headers).get('Authorization')}`);
    return Response.json(
      requests.length === 1 ? { ...source, promptId: 'cedar-demo' } : response,
    );
  });
  expect(
    (await handler(input('cedar', env.FIELDDAY_ACCESS_TOKEN))).status,
  ).toBe(401);
  expect((await handler(input('fieldday', token))).status).toBe(401);
  expect((await handler(input('support', env.CEDAR_ACCESS_TOKEN))).status).toBe(
    401,
  );
  expect(requests).toHaveLength(0);
  expect((await handler(input('cedar', env.CEDAR_ACCESS_TOKEN))).status).toBe(
    200,
  );
  expect(requests[0]).toBe(
    'https://api.promptlycms.com/prompts/cedar-demo Bearer cedar-test',
  );
});

test('sample deployments fail closed and malformed inputs never reach providers', async () => {
  let calls = 0;
  const handler = createHandler({}, async () => {
    calls += 1;
    return Response.json({});
  });
  expect((await handler(input())).status).toBe(401);
  expect((await handler(input('https://example.com/'))).status).toBe(400);
  expect((await handler(input('email', token, ' '.repeat(5)))).status).toBe(
    400,
  );
  expect((await handler(input('email', token, 'A'.repeat(4001)))).status).toBe(
    400,
  );
  expect((await handler(new Request('https://example.com/'))).status).toBe(405);
  expect(calls).toBe(0);
});

test('wrong IDs, unresolved fields and unexpected models stop before generation', async () => {
  for (const changes of [
    { promptId: 'another' },
    { config: { model: 'different' } },
    { userMessage: 'Missing field' },
    { userMessage: `\${brief} \${another}` },
  ]) {
    let calls = 0;
    const handler = createHandler(env, async () => {
      calls += 1;
      return Response.json({ ...source, ...changes });
    });
    expect((await handler(input())).status).toBe(422);
    expect(calls).toBe(1);
  }
});

test('partial results and provider errors never leak internal details', async () => {
  for (const failure of [
    Response.json({ ...response, stop_reason: 'max_tokens' }),
    new Response('private diagnostics', { status: 500 }),
  ]) {
    const handler = createHandler(env, async (url) =>
      url.includes('promptlycms') ? Response.json(source) : failure,
    );
    const result = await handler(input());
    expect(result.status).toBe(502);
    expect(await result.text()).not.toContain('private diagnostics');
  }
});

test('the live route handles all six templates with local provider doubles', async () => {
  for (const template of [
    'support',
    'email',
    'editor',
    'summary',
    'product',
    'fieldday',
    'cedar',
  ]) {
    const id = `${template}-demo`;
    const handler = createHandler(
      { ...env, [`${template.toUpperCase()}_PROMPT_ID`]: id },
      async (url) => {
        if (url === `https://api.promptlycms.com/prompts/${id}`) {
          return Response.json({ ...source, promptId: id });
        }
        if (url === 'https://api.anthropic.com/v1/messages') {
          return Response.json(response);
        }
        throw new Error('Unexpected URL');
      },
    );
    const access = new Map([
      ['fieldday', env.FIELDDAY_ACCESS_TOKEN],
      ['cedar', env.CEDAR_ACCESS_TOKEN],
    ]);
    const result = await handler(
      input(template, access.get(template) ?? token),
    );
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ draft: 'Hello', version: '1.0.0' });
  }
});
