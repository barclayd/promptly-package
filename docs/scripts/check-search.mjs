// bun docs/scripts/check-search.mjs [previous-report.json] > current-report.json
// Only fetch public, canonical HTML, never the signed-in app.
// This checks what the sites serve. Google indexing and rankings come from Search Console.
const marketing = 'https://promptlycms.com';
const docs = 'https://docs.promptlycms.com';
const collections = 'https://app.promptlycms.com';
const previous = Bun.argv[2] ? await Bun.file(Bun.argv[2]).json() : null;
const inventory = new Set();
const issues = [];
const titles = new Map();
const descriptions = new Map();

const read = async (url) => {
  const response = await fetch(url, {
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  if (response.status !== 200) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response;
};

const sitemap = async (origin, path, index = false) => {
  const url = origin + path;
  try {
    const xml = await (await read(url)).text();
    const locations = [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)];
    if (
      !locations.length ||
      !xml.includes(index ? '<sitemapindex' : '<urlset')
    ) {
      throw new Error('Missing or empty sitemap');
    }
    for (const [, location] of locations) {
      const entry = new URL(location.replaceAll('&amp;', '&'));
      if (
        entry.origin !== origin ||
        (origin === collections &&
          !/^\/collections(?:\/[\w-]+)?$/.test(entry.pathname)) ||
        entry.username ||
        entry.password ||
        entry.hash ||
        entry.search
      ) {
        issues.push(`${url} has an unexpected location: ${location}`);
        continue;
      }
      if (index) {
        await sitemap(origin, entry.pathname);
      } else {
        if (inventory.has(entry.href)) {
          issues.push(`${entry.href} — duplicate sitemap entry`);
        }
        inventory.add(entry.href);
      }
    }
  } catch (error) {
    issues.push(`${url} — ${error.message}`);
  }
};

const inspectMarkdown = async (url) => {
  const file =
    url === docs + '/' ? docs + '/index.md' : url.slice(0, -1) + '.md';
  const response = await fetch(file, {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(15000),
  });
  if (
    response.status !== 200 ||
    !response.headers.get('content-type')?.includes('text/markdown') ||
    !response.headers.get('link')?.includes('<' + url + '>; rel="canonical"')
  ) {
    issues.push(file + ' — check Markdown availability and canonical header');
  }
};

const inspect = async (url) => {
  try {
    const response = await read(url);
    if (!response.headers.get('content-type')?.includes('text/html')) {
      throw new Error('Expected HTML');
    }
    const robots = [response.headers.get('x-robots-tag')];
    const canonicals = [];
    let title = '';
    let headings = 0;
    let description = '';
    let image = '';
    const html = new HTMLRewriter()
      .on('meta[property="og:image"]', {
        element: (el) => {
          image = el.getAttribute('content') || '';
        },
      })
      .on('title', {
        text: (chunk) => {
          title += chunk.text;
        },
      })
      .on('h1', {
        element: () => {
          headings++;
        },
      })
      .on('link[rel="canonical"]', {
        element: (el) => {
          canonicals.push(el.getAttribute('href'));
        },
      })
      .on('meta[name]', {
        element: (el) => {
          const name = el.getAttribute('name').toLowerCase();
          const content = el.getAttribute('content') || '';
          if (name === 'description') {
            description = content.trim();
          }
          if (name === 'robots' || name === 'googlebot') {
            robots.push(content);
          }
        },
      });
    await html.transform(response).text();
    if (canonicals.length !== 1 || canonicals[0] !== url) {
      issues.push(`${url} — canonical: ${canonicals.join(', ') || 'missing'}`);
    }
    if (/\b(noindex|none)\b/i.test(robots.join(' '))) {
      issues.push(`${url} — check robots directives`);
    }
    if (headings !== 1 || !title.trim() || !description) {
      issues.push(
        `${url} — ${headings} H1s, title: ${!!title.trim()}, description: ${!!description}`,
      );
    }
    if (titles.has(title)) {
      issues.push(`${url} — same title as ${titles.get(title)}`);
    }
    titles.set(title, url);
    if (descriptions.has(description)) {
      issues.push(
        url + ' — same description as ' + descriptions.get(description),
      );
    }
    descriptions.set(description, url);
    if (
      !image.startsWith('https://') ||
      !robots.some((value) => value?.includes('max-image-preview:large'))
    ) {
      issues.push(url + ' — check preview image and robots metadata');
    }
    if (url.startsWith(docs + '/')) {
      await inspectMarkdown(url);
    }
  } catch (error) {
    issues.push(`${url} — ${error.message}`);
  }
};

await sitemap(marketing, '/sitemap.xml');
await sitemap(docs, '/sitemap-index.xml', true);
await sitemap(collections, '/collections/sitemap.xml');
const completeInventory = issues.length === 0;
const required = [
  `${marketing}/`,
  `${marketing}/guides`,
  `${docs}/`,
  `${docs}/mcp/overview/`,
  `${marketing}/tools`,
  `${marketing}/challenge`,
  `${marketing}/templates`,
  `${marketing}/research`,
  `${marketing}/compare`,
  `${collections}/collections`,
  `${docs}/guides/application-templates/`,
  `${docs}/guides/n8n-workflows/`,
  `${docs}/guides/audit-hardcoded-prompts/`,
];
for (const url of required) {
  if (completeInventory && !inventory.has(url)) {
    issues.push(`${url} — absent from sitemap`);
  }
}

const urls = [...new Set([...inventory, ...required])].sort();
for (let i = 0; i < urls.length; i += 4) {
  await Promise.all(urls.slice(i, i + 4).map(inspect));
}

// Only compare against a complete inventory. A failed sitemap fetch is not a removal.
const sitemapUrls = [...inventory].sort();
const previousUrls = new Set(previous?.sitemapUrls);
const changes =
  previous && completeInventory
    ? {
        added: sitemapUrls.filter((url) => !previousUrls.has(url)),
        removed: [...previousUrls].filter((url) => !inventory.has(url)),
      }
    : null;
console.log(
  JSON.stringify(
    { checkedAt: new Date(), sitemapUrls, changes, issues },
    null,
    2,
  ),
);
if (issues.length) {
  process.exitCode = 1;
}
