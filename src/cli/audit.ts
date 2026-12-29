import { lstat, readdir, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import ignore from 'ignore';
import ts from 'typescript';

type Location = { path: string; line: number; column: number };
type Finding = Location & {
  estimatedTokens: number;
  variableCount: number;
  hasExpressions: boolean;
  duplicateOf?: Location;
  differentInputsFrom?: Location;
};

const excluded = new Set([
  'node_modules',
  'dist',
  'vendor',
  'build',
  'coverage',
  'out',
  'target',
]);
const sourceFile = /\.[cm]?[jt]sx?$/i;
const generatedFile = /\.(?:d|generated|min)\.[cm]?[jt]sx?$/i;
const maxBytes = 1024 * 1024;

type Skip = (path: string) => boolean;

// Read ignore rules directly so the scan also works outside a Git checkout.
const scanDirectory = async (
  root: string,
  directory: string,
  visit: (file: string, source: string) => void,
  skip: Skip = () => false,
): Promise<number> => {
  const entries = await readdir(join(root, directory), { withFileTypes: true });
  const rules = ignore();
  if (entries.some((entry) => entry.name === '.gitignore' && entry.isFile())) {
    rules.add(await readFile(join(root, directory, '.gitignore'), 'utf8'));
  }
  const ignored: Skip = (path) => {
    const match = rules.test(path.slice(directory.length));
    return match.ignored || (!match.unignored && skip(path));
  };

  let skipped = 0;
  for (const entry of entries.sort((a, b) =>
    a.name.localeCompare(b.name, 'en'),
  )) {
    const { name } = entry;
    if (name.startsWith('.') || entry.isSymbolicLink() || excluded.has(name)) {
      continue;
    }
    const path = directory + name + (entry.isDirectory() ? '/' : '');
    if (ignored(path)) {
      continue;
    }
    if (entry.isDirectory()) {
      skipped += await scanDirectory(root, path, visit, ignored);
      continue;
    }
    if (!entry.isFile() || !sourceFile.test(name) || generatedFile.test(name)) {
      continue;
    }
    const file = join(root, path);
    const stat = await lstat(file);
    if (!stat.isFile() || stat.size > maxBytes) {
      skipped++;
      continue;
    }
    const text = await readFile(file, 'utf8');
    if (text.includes('\u0000')) {
      skipped++;
      continue;
    }
    visit(path, text);
  }
  return skipped;
};

const keyOf = (name: ts.Node) =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : '';

const isChatMessage = (object: ts.Node) =>
  ts.isObjectLiteralExpression(object) &&
  object.properties.some(
    (prop) =>
      ts.isPropertyAssignment(prop) &&
      keyOf(prop.name) === 'role' &&
      ts.isStringLiteral(prop.initializer) &&
      ['system', 'developer', 'user', 'assistant'].includes(
        prop.initializer.text,
      ),
  );

const promptKey =
  /(?:prompt|prompt[_-]?template|system[_-]?message|user[_-]?message)$|^(?:system|instructions)$/i;
const variable = /\$\{([^{}]+)\}|\{\{\s*([\w.]+)\s*\}\}/g;

const literal = (value: ts.Expression): string | undefined => {
  if (ts.isStringLiteralLike(value)) {
    return value.text;
  }
  if (ts.isTemplateExpression(value)) {
    return value.getText().slice(1, -1);
  }
  if (
    ts.isParenthesizedExpression(value) ||
    ts.isAsExpression(value) ||
    ts.isSatisfiesExpression(value)
  ) {
    return literal(value.expression);
  }
  return undefined;
};

export const audit = async (directory: string) => {
  const root = resolve(directory);
  const stat = await lstat(root).catch(() => undefined);
  if (!stat?.isDirectory()) {
    throw new Error(
      'Choose an existing project directory. Symbolic links are skipped.',
    );
  }

  const findings: Finding[] = [];
  const models = new Set<string>();
  const seen = new Map<string, Location>();
  const shapes = new Map<string, { location: Location; signature: string }>();
  let scanned = 0;

  const inspect = (path: string, source: string) => {
    scanned++;
    // Parse one file at a time. Never load the project's config, imports or plugins.
    const file = ts.createSourceFile(
      path,
      source,
      ts.ScriptTarget.Latest,
      true,
    );
    const record = (node: ts.Node, text: string) => {
      const position = file.getLineAndCharacterOfPosition(node.getStart(file));
      const location = {
        path,
        line: position.line + 1,
        column: position.character + 1,
      };
      const inputs: string[] = [];
      const shape = text.replace(variable, (_, js, braces) => {
        inputs.push((js ?? braces).trim());
        return '\u0000';
      });
      const signature = JSON.stringify(inputs);
      const variables = new Set(inputs);
      const first = shapes.get(shape);
      findings.push({
        ...location,
        estimatedTokens: Math.ceil(text.length / 4),
        variableCount: variables.size,
        hasExpressions: [...variables].some((key) => !/^\w+$/.test(key)),
        duplicateOf: seen.get(text),
        differentInputsFrom:
          first && first.signature !== signature ? first.location : undefined,
      });
      if (!seen.has(text)) {
        seen.set(text, location);
      }
      if (!first) {
        shapes.set(shape, { location, signature });
      }
    };

    const inspectValue = (
      node: ts.VariableDeclaration | ts.PropertyAssignment,
    ) => {
      const key = keyOf(node.name);
      const value = node.initializer;
      if (!value) {
        return;
      }
      if (key === 'model') {
        const id = ts.isCallExpression(value) ? value.arguments[0] : value;
        if (id && ts.isStringLiteralLike(id)) {
          models.add(id.text);
        }
        return;
      }
      if (
        !promptKey.test(key) &&
        !(key === 'content' && isChatMessage(node.parent))
      ) {
        return;
      }
      const text = literal(value);
      if (text?.trim()) {
        record(value, text);
      }
    };
    const visit = (node: ts.Node): void => {
      if (ts.isPropertyAssignment(node) || ts.isVariableDeclaration(node)) {
        inspectValue(node);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  };
  const skipped = await scanDirectory(root, '', inspect);
  return {
    filesScanned: scanned,
    filesSkipped: skipped,
    promptCount: findings.length,
    duplicateCount: findings.filter((item) => item.duplicateOf).length,
    variableConflictCount: findings.filter((item) => item.differentInputsFrom)
      .length,
    longPromptCount: findings.filter((item) => item.estimatedTokens > 2000)
      .length,
    modelCount: models.size,
    findings,
  };
};

const at = ({ path, line, column }: Location) =>
  `${JSON.stringify(path).slice(1, -1)}:${line}:${column}`;

const formatFinding = (item: Finding) => {
  const details = [
    `~${item.estimatedTokens} tokens`,
    `${item.variableCount} inputs`,
    item.duplicateOf && `duplicate of ${at(item.duplicateOf)}`,
    item.differentInputsFrom &&
      `check inputs against ${at(item.differentInputsFrom)}`,
    item.hasExpressions && 'review dynamic inputs',
  ];
  return `  ${at(item)}  ·  ${details.filter(Boolean).join('  ·  ')}`;
};

export const formatAudit = (report: Awaited<ReturnType<typeof audit>>) =>
  [
    'Promptly  /  Local prompt audit',
    '',
    `  ${report.filesScanned} files scanned  ·  ${report.filesSkipped} oversized or binary files skipped`,
    `  ${report.promptCount} prompt candidates  ·  ${report.modelCount} model IDs`,
    `  ${report.duplicateCount} duplicates  ·  ${report.variableConflictCount} input differences  ·  ${report.longPromptCount} over ~2,000 tokens`,
    '',
    ...report.findings.map(formatFinding),
    '',
    'Estimates use four characters per token before substitution.',
    'Migration guide  https://promptlycms.com/guides/move-prompts-out-of-code',
  ].join('\n');
