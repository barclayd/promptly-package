import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

export const onRequest = defineRouteMiddleware(({ locals, site }) => {
  const { head, entry } = locals.starlightRoute;
  const url = head.find(({ attrs }) => attrs?.rel === 'canonical')?.attrs?.href;
  if (!site || !url || entry.id === '404') {
    return;
  }

  const name = 'Promptly Docs';
  const schema =
    url === site.href
      ? {
          '@type': 'WebSite',
          name,
          alternateName: 'Promptly documentation',
          url,
        }
      : {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name, item: site.href },
            {
              '@type': 'ListItem',
              position: 2,
              name: entry.data.title,
              item: url,
            },
          ],
        };
  head.push({
    tag: 'script',
    attrs: { type: 'application/ld+json' },
    content: JSON.stringify({
      '@context': 'https://schema.org',
      ...schema,
    }).replaceAll('<', '\\u003c'),
  });
});
