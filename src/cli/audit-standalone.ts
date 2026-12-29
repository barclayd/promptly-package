import { runMain } from 'citty';
import { auditCommand } from './audit-command.ts';

runMain({
  ...auditCommand,
  meta: { ...auditCommand.meta, name: 'promptly-audit' },
});
