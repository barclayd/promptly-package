import { writeFileSync } from 'node:fs';

const drafts = {
  support: {
    title: 'Draft a support reply with an editable Promptly prompt',
    label: 'Support',
    brief: 'Order 4821 was due yesterday. Is it still on its way?',
    sample:
      'I’m sorry your delivery is late. I’ll check the tracking for order 4821 and get back to you.',
    check:
      'Check the order number. Remove any unverified promises before sending.',
  },
  email: {
    title: 'Personalise a follow-up email with a reusable Promptly prompt',
    label: 'Email',
    brief:
      'Write to Avery at Birch Studio. We discussed smaller sample orders on Monday. Ask whether a pack of six would work.',
    sample:
      'Hi Avery,\n\nThanks for sharing Birch Studio’s plans on Monday. Would a sample pack of six work better for your team?\n\nBest,\nNoor',
    check: 'Confirm the recipient, follow-up question and sign-off.',
  },
  client: {
    title: 'Let a client edit agent instructions in Promptly outside n8n',
    label: 'Client',
    brief:
      'Customer question for Fieldday Studio. Can I collect my order on Sunday?',
    sample:
      'We’re closed on Sunday. You can collect from our workshop on Saturday between 10 am and 4 pm.',
    check:
      'Check the selected client, opening hours and current published version.',
  },
};

const prepare = [
  `const briefSlot = '\${brief}';`,
  'const { promptId, version, systemMessage, userMessage, config } = $input.first().json;',
  "const settings = $('Example settings').first().json;",
  "if (promptId !== settings.promptId || !version || !systemMessage?.trim() || !userMessage?.includes(briefSlot) || userMessage.replaceAll(briefSlot, '').includes('${')) throw new Error('Publish the documented brief template and verify the prompt ID.');",
  "if (config?.model !== 'claude-sonnet-4.6' && config?.model !== 'claude-sonnet-4-6') throw new Error('Select Claude Sonnet 4.6 in Promptly.');",
  "if (!settings.brief.trim() || settings.brief.length > 4000) throw new Error('Enter a brief of 1–4000 characters.');",
  'const content = userMessage.replaceAll(briefSlot, () => settings.brief);',
  "return [{ json: { model: 'claude-sonnet-4-6', max_tokens: 500, system: systemMessage, messages: [{ role: 'user', content }] } }];",
].join('\n');

const collect = [
  'const response = $input.first().json;',
  "if (response.stop_reason !== 'end_turn') throw new Error('Review stopped. Claude did not return a complete draft.');",
  "const text = response.content.filter(block => block.type === 'text').map(block => block.text).join('\\n').trim();",
  "if (!text) throw new Error('Empty response.');",
  "return [{ json: { draft: text, version: $('Fetch published prompt').first().json.version, mode: 'live' } }];",
].join('\n');

const workflow = (name, { title, label, brief, sample, check }) => {
  const nodes = [];
  const add = (nodeName, kind, version, x, y, parameters) => {
    const id = `promptly-${name}-${nodes.length}`;
    nodes.push({
      id,
      name: nodeName,
      type: `n8n-nodes-base.${kind}`,
      typeVersion: version,
      position: [x, y],
      parameters,
    });
    return nodeName;
  };
  const begin = add('Run manually', 'manualTrigger', 1, 0, 240, {});
  const settings = add('Example settings', 'set', 3.4, 224, 240, {
    assignments: {
      assignments: Object.entries({ live: false, promptId: '', brief }).map(
        ([key, value]) => ({
          id: `field-${key}`,
          name: key,
          value,
          type: typeof value,
        }),
      ),
    },
    options: {},
  });
  const branch = add('Use live prompt?', 'if', 2.2, 448, 240, {
    conditions: {
      options: {
        caseSensitive: true,
        leftValue: '',
        typeValidation: 'strict',
        version: 2,
      },
      conditions: [
        {
          id: 'live-mode',
          leftValue: '={{ $json.live }}',
          rightValue: '',
          operator: { type: 'boolean', operation: 'true', singleValue: true },
        },
      ],
      combinator: 'and',
    },
    options: {},
  });
  const auth = {
    authentication: 'genericCredentialType',
    genericAuthType: 'httpHeaderAuth',
    options: {
      timeout: 30000,
      redirect: { redirect: { followRedirects: false } },
    },
  };
  const verify = add('Check prompt ID', 'code', 2, 644, 112, {
    jsCode:
      "if (!/^[a-zA-Z0-9_-]{1,128}$/.test($input.first().json.promptId)) throw new Error('Add a published Promptly ID to Example settings.');\nreturn $input.all();",
  });
  const get = add('Fetch published prompt', 'httpRequest', 4.2, 828, 112, {
    ...auth,
    url: '=https://api.promptlycms.com/prompts/{{ encodeURIComponent($json.promptId) }}',
  });
  const data = add('Prepare messages', 'code', 2, 1012, 112, {
    jsCode: prepare,
  });
  const llm = add('Draft with Claude', 'httpRequest', 4.2, 1196, 112, {
    ...auth,
    method: 'POST',
    url: 'https://api.anthropic.com/v1/messages',
    sendHeaders: true,
    headerParameters: {
      parameters: [{ name: 'anthropic-version', value: '2023-06-01' }],
    },
    sendBody: true,
    specifyBody: 'json',
    jsonBody: '={{ $json }}',
  });
  const read = add('Read draft', 'code', 2, 1380, 112, { jsCode: collect });
  const offline = add('Preview fixed example', 'code', 2, 896, 384, {
    jsCode: `if ($input.first().json.brief !== ${JSON.stringify(brief)}) throw new Error('The offline example uses its original brief. Restore the sample or configure live mode.');\nreturn [{ json: {draft: ${JSON.stringify(sample)}, version:'sample', mode:'offline'} }];`,
  });
  const review = add('Review draft', 'code', 2, 1568, 240, {
    jsCode: `return [{ json: { ...$input.first().json, review: ${JSON.stringify(check)}, sent: false } }];`,
  });
  add('How to run', 'stickyNote', 1, -32, -112, {
    content: `## ${label} · Preview first\nExecute manually. The offline branch uses a fixed example. Review the result at the last node. Nothing is sent to customers.\n\n[Setup and prompt instructions](https://docs.promptlycms.com/guides/n8n-workflows/#${name})`,
    height: 245,
    width: 580,
    color: 5,
  });
  add('Live setup', 'stickyNote', 1, 628, -112, {
    content:
      '## Live branch · model fees apply\nChoose a separate Header Auth credential in each HTTP node. Use Authorization with Bearer and your Promptly key for the first and x-api-key with your Anthropic key for the second. Publish a Claude Sonnet 4.6 prompt with the brief variable. Enter its ID in Example settings and switch live to true.',
    height: 175,
    width: 867,
    color: 4,
  });
  const connections = {};
  const link = (from, ...targets) => {
    connections[from] = {
      main: targets.map((node) => [{ node, type: 'main', index: 0 }]),
    };
  };
  link(begin, settings);
  link(settings, branch);
  link(branch, verify, offline);
  link(verify, get);
  link(get, data);
  link(data, llm);
  link(llm, read);
  link(read, review);
  link(offline, review);
  return {
    name: title,
    active: false,
    nodes,
    connections,
    settings: {
      executionOrder: 'v1',
      saveDataSuccessExecution: 'none',
      saveDataErrorExecution: 'none',
      saveManualExecutions: false,
    },
  };
};

export const workflows = Object.entries(drafts).map(([name, spec]) => [
  name,
  workflow(name, spec),
]);
if (import.meta.main) {
  for (const [name, spec] of workflows) {
    writeFileSync(
      new URL(`./${name}.json`, import.meta.url),
      `${JSON.stringify(spec, null, 2)}\n`,
    );
  }
}
