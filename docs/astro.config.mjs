import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightPageActions from 'starlight-page-actions';

/** Replace purple keyword colors with blue in Night Owl themes */
const replacePurpleTokens = (theme) => {
  const replacements =
    theme.type === 'dark'
      ? { '#C792EA': '#7DCFFF', '#c792ea': '#7dcfff' }
      : { '#994CC3': '#4338CA', '#994cc3': '#4338ca' };
  for (const setting of theme.settings) {
    const fg = setting.settings?.foreground;
    if (fg && replacements[fg]) {
      setting.settings.foreground = replacements[fg];
    }
  }
  return theme;
};

export default defineConfig({
  site: 'https://docs.promptlycms.com',
  devToolbar: { enabled: false },
  integrations: [
    starlight({
      plugins: [
        starlightPageActions({
          baseUrl: 'https://docs.promptlycms.com',
          actions: { cursor: true },
        }),
      ],
      expressiveCode: {
        customizeTheme: replacePurpleTokens,
      },
      title: 'Promptly',
      logo: {
        src: './src/assets/logo.webp',
        alt: '',
      },
      favicon: '/favicon.ico',
      description:
        'Connect your AI agent to Promptly over MCP and fetch published prompts with the TypeScript SDK or REST API.',
      social: [
        {
          icon: 'github',
          label: 'GitHub',
          href: 'https://github.com/barclayd/promptly-package',
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/barclayd/promptly-package/edit/main/docs/',
      },
      customCss: ['./src/styles/custom.css'],
      routeMiddleware: './src/search.mjs',
      head: [
        {
          tag: 'meta',
          attrs: {
            property: 'og:image',
            content: 'https://promptlycms.com/social/promptly-cms.png',
          },
        },
        {
          tag: 'meta',
          attrs: { name: 'robots', content: 'max-image-preview:large' },
        },
      ],
      sidebar: [
        {
          label: 'MCP Server',
          items: [
            { label: 'Overview', slug: 'mcp/overview' },
            { label: 'Connect your agent', slug: 'mcp/connect' },
            { label: 'Team setup', slug: 'mcp/team-setup' },
            {
              label: 'Compare prompt versions',
              slug: 'mcp/compare-prompt-versions',
            },
            { label: 'Build an email composer', slug: 'mcp/build-a-composer' },
            { label: 'Tools', slug: 'mcp/tools' },
          ],
        },
        {
          label: 'TypeScript SDK',
          items: [
            { label: 'Installation', slug: 'getting-started/installation' },
            { label: 'Quick Start', slug: 'getting-started/quick-start' },
            {
              label: 'Type Generation',
              slug: 'getting-started/type-generation',
            },
          ],
        },
        {
          label: 'SDK Guides',
          items: [
            {
              label: 'Prompts',
              items: [
                {
                  label: 'Fetching Prompts',
                  slug: 'guides/fetching-prompts',
                },
                {
                  label: 'AI SDK Integration',
                  slug: 'guides/ai-sdk-integration',
                },
                {
                  label: 'Drafts in your CMS',
                  slug: 'guides/embedded-cms-drafting',
                },
              ],
            },
            {
              label: 'Composers',
              items: [
                {
                  label: 'Fetching Composers',
                  slug: 'guides/fetching-composers',
                },
                {
                  label: 'Advanced Composer Patterns',
                  slug: 'guides/advanced-composer-patterns',
                },
              ],
            },
            {
              label: 'Audit hardcoded prompts',
              slug: 'guides/audit-hardcoded-prompts',
            },
            { label: 'AI app templates', slug: 'guides/application-templates' },
            { label: 'n8n workflows', slug: 'guides/n8n-workflows' },
            { label: 'Model Resolution', slug: 'guides/model-resolution' },
            {
              label: 'Structured Output',
              slug: 'guides/structured-output',
            },
            { label: 'Error Handling', slug: 'guides/error-handling' },
          ],
        },
        {
          label: 'SDK Reference',
          items: [
            { label: 'Client API', slug: 'reference/client-api' },
            { label: 'Schema API', slug: 'reference/schema-api' },
            { label: 'CLI', slug: 'reference/cli' },
            { label: 'Types', slug: 'reference/types' },
          ],
        },
        {
          label: 'REST API',
          items: [
            { label: 'Overview', slug: 'api/overview' },
            { label: 'Endpoints', slug: 'api/endpoints' },
            { label: 'Rate Limits', slug: 'api/rate-limits' },
            { label: 'Errors', slug: 'api/errors' },
          ],
        },
      ],
    }),
  ],
});
