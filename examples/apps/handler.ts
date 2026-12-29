import { timingSafeEqual } from 'node:crypto';

const briefSlot = `\${brief}`;
type Send = (url: string, init: RequestInit) => Promise<Response>;

const object = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const templates = [
  'support',
  'email',
  'editor',
  'summary',
  'product',
  'fieldday',
  'cedar',
];

const json = (status: number, body: object) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });

const authenticate = (sent: string, expected?: string) => {
  if (!expected || expected.length < 24) {
    return false;
  }
  const key = Buffer.from(`Bearer ${expected}`);
  const given = Buffer.from(sent);
  return key.length === given.length && timingSafeEqual(key, given);
};

// Dependency injection keeps tests offline and the route deliberately small.
export const createHandler =
  (env: Record<string, string | undefined>, send: Send) =>
  async (request: Request) => {
    if (request.method !== 'POST') {
      return json(405, { error: 'Use POST.' });
    }
    if (
      request.headers.get('content-type')?.split(';')[0] !==
        'application/json' ||
      Number(request.headers.get('content-length')) > 32000
    ) {
      return json(400, { error: 'Expected a small JSON body.' });
    }
    const input = await request.json().catch(() => null);
    if (
      !object(input) ||
      typeof input.template !== 'string' ||
      !templates.includes(input.template) ||
      typeof input.brief !== 'string' ||
      !input.brief.trim() ||
      input.brief.length > 4000
    ) {
      return json(400, {
        error: 'Choose a template and enter 1–4000 characters.',
      });
    }
    const { brief } = input;
    const name = input.template.toUpperCase();
    const client = ['FIELDDAY', 'CEDAR'].includes(name);
    const token = env[client ? `${name}_ACCESS_TOKEN` : 'APP_ACCESS_TOKEN'];
    if (!authenticate(request.headers.get('authorization') ?? '', token)) {
      return json(401, {
        error: 'Enter the access token configured for this template.',
      });
    }
    const id = env[`${name}_PROMPT_ID`];
    const apiKey =
      env[client ? `${name}_PROMPTLY_API_KEY` : 'PROMPTLY_API_KEY'];
    if (
      !apiKey ||
      !env.ANTHROPIC_API_KEY ||
      !id ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(id)
    ) {
      return json(503, {
        error:
          'Configure the server keys and published prompt ID for this template.',
      });
    }
    const signal = AbortSignal.timeout(30000);
    try {
      const source = await send(`https://api.promptlycms.com/prompts/${id}`, {
        headers: { Authorization: `Bearer ${apiKey}` },
        redirect: 'error',
        cache: 'no-store',
        signal,
      });
      if (!source.ok) {
        throw new Error();
      }
      const published = await source.json();
      if (!object(published)) {
        throw new Error();
      }
      const { systemMessage, userMessage, config, promptId, version } =
        published;
      if (
        promptId !== id ||
        typeof version !== 'string' ||
        !object(config) ||
        typeof config.model !== 'string' ||
        !['claude-sonnet-4.6', 'claude-sonnet-4-6'].includes(config.model) ||
        typeof systemMessage !== 'string' ||
        typeof userMessage !== 'string' ||
        !systemMessage?.trim() ||
        !userMessage?.includes(briefSlot) ||
        userMessage.replaceAll(briefSlot, '').includes('${')
      ) {
        return json(422, {
          error:
            'Check the published prompt instructions, brief variable and Claude Sonnet 4.6 model.',
        });
      }
      const content = userMessage.replaceAll(briefSlot, () => brief);
      const generated = await send('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        redirect: 'error',
        signal,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 500,
          system: systemMessage,
          messages: [{ role: 'user', content }],
        }),
      });
      if (!generated.ok) {
        throw new Error();
      }
      const reply = await generated.json();
      if (
        !object(reply) ||
        reply.stop_reason !== 'end_turn' ||
        !Array.isArray(reply.content)
      ) {
        throw new Error();
      }
      const draft = reply.content
        .filter(
          (v: unknown) =>
            object(v) && v.type === 'text' && typeof v.text === 'string',
        )
        .map((v) => v.text)
        .join('\n')
        .trim();
      if (!draft) {
        throw new Error();
      }
      return json(200, { draft, version });
    } catch {
      return json(502, {
        error:
          'No complete draft returned. Check the service credentials and provider availability.',
      });
    }
  };
