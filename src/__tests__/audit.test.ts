import { afterEach, expect, test } from 'bun:test';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { audit, formatAudit } from '../cli/audit.ts';

const scratch: string[] = [];
const project = async (files: Record<string, string>) => {
  const root = await mkdtemp(join(tmpdir(), 'promptly-audit-'));
  scratch.push(root);
  for (const [path, content] of Object.entries(files)) {
    const target = join(root, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  return root;
};

afterEach(async () => {
  for (const path of scratch.splice(0)) {
    await rm(path, { recursive: true, force: true });
  }
});

test('audit() compares templates across files without disclosing the source', async () => {
  const root = await project({
    'a.ts': [
      'const config = {',
      '  system: "Handle confidential policy",',
      `  prompt: \`Respond to \${privateName}\`,`,
      '  model: openai("private-model")',
      '};',
    ].join('\n'),
    'b.js': `const REPLY_PROMPT = \`Respond to \${privateName}\`;`,
    'c.tsx': 'const otherPrompt = "Respond to {{alternateName}}" as const;',
    'd.mjs': 'const settings = {model: "private-model", system: computed};',
    'e.cts': `const another = {model: "unreleased-model", userMessage: \`Hi \${customer.name}\`};`,
  });
  const report = await audit(root);
  expect(report).toMatchObject({
    filesScanned: 5,
    promptCount: 5,
    duplicateCount: 1,
    variableConflictCount: 1,
    modelCount: 2,
  });
  expect(report.findings[2]?.duplicateOf).toEqual({
    path: 'a.ts',
    line: 3,
    column: 11,
  });
  expect(report.findings[3]?.differentInputsFrom).toEqual(
    report.findings[2]?.duplicateOf,
  );
  expect(report.findings[4]).toMatchObject({
    variableCount: 1,
    hasExpressions: true,
  });
  for (const text of [formatAudit(report), JSON.stringify(report)]) {
    expect(text).not.toMatch(
      /confidential|privateName|alternateName|Respond to|customer\.name|private-model|unreleased-model/,
    );
    expect(text).not.toContain(root);
  }
});

test('audit() recognises role messages but ignores comments, other content and executable code', async () => {
  const root = await project({
    'message.js': [
      'throw new Error("Do not execute")',
      '// const prompt = "example";',
      'const string = "prompt: fake";',
      'const things = [{role:"developer", content: "Follow the brief."},',
      `{"role": "user", "content": \`My question: \${input}\`},`,
      '{content:"irrelevant string"}, {content: history, role: "user"}];',
      'const systemPrompt = getInstructions();',
      'const userPrompt = " ";',
      'const instructions = "Exact text";',
    ].join('\n'),
  });
  const report = await audit(root);
  expect(report.findings.map(({ line }) => line)).toEqual([4, 5, 9]);
});

test('audit() estimates lengths before substitution and catches swapped inputs', async () => {
  const root = await project({
    'app.js': `const system = "${'x'.repeat(8001)}"; const prompt = "${'a'.repeat(8000)}"`,
    'b.ts':
      'const messages = [{prompt: "From {{a}} to {{b}}"}, {prompt: "From {{b}} to {{a}}"}];',
  });
  const report = await audit(root);
  expect(report.longPromptCount).toBe(1);
  expect(report.findings[0]?.estimatedTokens).toBe(2001);
  expect(report.variableConflictCount).toBe(1);
});

test('audit() skips symlinks, binaries, large files, dependencies, hidden paths and nested ignore rules', async () => {
  const candidate = 'const prompt = "Answer clearly";';
  const root = await project({
    '.gitignore': 'private/\n*.conf.ts\n',
    'src/.gitignore': 'hidden.js\n!exception.conf.ts\n',
    'src/exception.conf.ts': candidate,
    'src/other.conf.ts': candidate,
    'src/hidden.js': candidate,
    'private/subdir/prompt.js': candidate,
    'src/.hidden/file.ts': candidate,
    'build/test.ts': candidate,
    'src/node_modules/prompt.ts': candidate,
    'src/prompt.generated.ts': candidate,
    'types.d.ts': candidate,
    '.env.ts': candidate,
    'prompt.bin.ts': `\0${candidate}`,
    'oversize.ts': `${candidate}${' '.repeat(1024 * 1024)}`,
  });
  await symlink(join(root, 'src'), join(root, 'alias'));
  await symlink(join(root, 'src/hidden.js'), join(root, 'alias.js'));
  const report = await audit(root);
  expect(report.filesScanned).toBe(1);
  expect(report.filesSkipped).toBe(2);
  expect(report.findings[0]?.path).toBe('src/exception.conf.ts');
  await expect(audit(join(root, 'alias'))).rejects.toThrow('directory');
  await expect(audit(join(root, 'unknown'))).rejects.toThrow('directory');
});

test('promptly audit prints one JSON object without keys or a network connection', async () => {
  const root = await project({
    'prompt.ts': 'const prompt = "Only for local use";',
  });
  for (const command of [
    ['src/cli/index.ts', 'audit'],
    ['src/cli/audit-standalone.ts'],
  ]) {
    const result = Bun.spawnSync(
      [process.execPath, ...command, root, '--json'],
      { env: { BUN_CONFIG_NO_INSTALL: '1' } },
    );
    expect(result.exitCode).toBe(0);
    expect(result.stderr.toString()).toBe('');
    expect(JSON.parse(result.stdout.toString())).toMatchObject({
      filesScanned: 1,
      promptCount: 1,
    });
  }
});

test('promptly audit rejects extra paths and unknown options instead of scanning the wrong directory', () => {
  for (const args of [['src', 'docs'], ['--unknown']]) {
    const result = Bun.spawnSync([
      process.execPath,
      'src/cli/index.ts',
      'audit',
      ...args,
    ]);
    expect(result.exitCode).not.toBe(0);
    expect(result.stdout.toString()).not.toContain('files scanned');
  }
});
