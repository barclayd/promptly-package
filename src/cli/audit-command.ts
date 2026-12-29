import { defineCommand } from 'citty';

export const auditCommand = defineCommand({
  meta: {
    name: 'audit',
    description: 'Find hardcoded prompts in JavaScript and TypeScript locally',
  },
  args: {
    directory: {
      type: 'positional',
      description: 'Project directory to scan',
      default: '.',
    },
    json: { type: 'boolean', description: 'Print machine-readable JSON' },
  },
  run: async ({ args, rawArgs }) => {
    if (rawArgs.some((arg) => arg.startsWith('-') && arg !== '--json')) {
      throw new Error('Use a directory path and optionally --json.');
    }
    if (args._.length > 1) {
      throw new Error('Choose one project directory to audit.');
    }
    const { audit, formatAudit } = await import('./audit.ts');
    const report = await audit(args.directory);
    console.log(
      args.json ? JSON.stringify(report, null, 2) : formatAudit(report),
    );
  },
});
