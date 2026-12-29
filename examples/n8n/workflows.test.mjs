import { expect, test } from 'bun:test';
import { workflows } from './generate.mjs';

for (const [slug, expected] of workflows) {
  test(`${slug} matches the generator, defaults to a fixed sample and contains no credentials`, async () => {
    const data = await Bun.file(
      new URL(`./${slug}.json`, import.meta.url),
    ).json();
    expect(data).toEqual(expected);
    expect(data.active).toBeFalse();
    expect(data.nodes.some((n) => n.credentials)).toBeFalse();
    const settings = data.nodes.find((n) => n.name === 'Example settings')
      .parameters.assignments.assignments;
    expect(settings.find((f) => f.name === 'live').value).toBeFalse();
    expect(settings.find((f) => f.name === 'promptId').value).toBe('');
    const paths = data.connections['Use live prompt?'].main;
    expect(paths[0][0].node).toBe('Check prompt ID');
    expect(paths[1][0].node).toBe('Preview fixed example');
    expect(data.connections['Preview fixed example'].main[0][0].node).toBe(
      'Review draft',
    );
    expect(data.connections['Review draft']).toBeUndefined();
    const requests = data.nodes.filter(
      (n) => n.type === 'n8n-nodes-base.httpRequest',
    );
    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.parameters.genericAuthType).toBe('httpHeaderAuth');
      expect(
        request.parameters.options.redirect.redirect.followRedirects,
      ).toBeFalse();
    }
  });
}
