import { expect, test } from 'bun:test';
import { startEditor } from './cms-draft';
import { tickets } from './samples';

const request = async (
  body: string,
  origin?: string,
  type = 'application/json',
) => {
  const server = startEditor();
  try {
    const response = await fetch(new URL('/api/draft', server.url), {
      method: 'POST',
      headers: { Origin: origin ?? server.url.origin, 'Content-Type': type },
      body,
    });
    return {
      status: response.status,
      cache: response.headers.get('Cache-Control'),
      text: await response.text(),
    };
  } finally {
    server.stop(true);
  }
};

for (const { ticket, reply } of tickets) {
  test(`draft route returns a preview for "${ticket}"`, async () => {
    const result = await request(JSON.stringify({ ticket }));
    expect(result.status).toBe(200);
    expect(result.cache).toBe('no-store');
    expect(JSON.parse(result.text)).toEqual({ draft: reply, version: '1.1.0' });
  });
}

test('draft route rejects unknown tickets and malformed JSON', async () => {
  for (const body of ['{', 'null', '{}', '{"ticket":"Unknown"}']) {
    expect((await request(body)).status).toBe(400);
  }
});

test('draft route rejects other origins and non-JSON posts', async () => {
  const body = JSON.stringify({ ticket: tickets[0].ticket });
  expect((await request(body, 'https://example.com')).status).toBe(403);
  expect((await request(body, undefined, 'text/plain')).status).toBe(415);
});
