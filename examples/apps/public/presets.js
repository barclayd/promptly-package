// Deterministic local transformations. No model calls or keys in sample mode.
const sentences = (text) =>
  text
    .split(/\n+|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
const first = (text) => sentences(text)[0] || text;

export const presets = {
  support: {
    name: 'Support',
    title: 'Customer support assistant',
    action: 'Draft reply',
    source: 'Customer message',
    result: 'Suggested reply',
    options: ['Order included', 'Missing order'],
    samples: [
      'My delivery was due yesterday. Can you check order 4821 for me?',
      'My delivery was due yesterday and nobody has called. Can you help?',
    ],
    prompt:
      'Write a short support reply. Acknowledge the delay, ask for the order number only if missing and never invent a delivery date.',
    draft: (text) => {
      const order = text.match(/\b\d{4,10}\b/)?.[0];
      const start = /late|yesterday|delay|due/i.test(text)
        ? 'I’m sorry your delivery is late.'
        : 'Thanks for getting in touch.';
      return order
        ? `${start} I’ll check the tracking for order ${order} and let you know what I find.`
        : `${start} Could you share your order number so I can check the tracking?`;
    },
    check: 'Check the order number before replying.',
    icon: 'M3 14V11a9 9 0 0 1 18 0v3m-18-1a2 2 0 0 1 2-2h2v7H5a2 2 0 0 1-2-2zm18 0a2 2 0 0 0-2-2h-2v7h2a2 2 0 0 0 2-2zm0 2v2c0 3-2 4-6 4h-2',
  },
  email: {
    name: 'Email',
    title: 'Personalised email writer',
    action: 'Write email',
    source: 'Name, topic and question',
    result: 'Follow-up email',
    options: ['After a call', 'After a trial'],
    samples: [
      'Avery\nBirch Studio’s sample order\nWould a pack of six fit on the shelf?',
      'Luis\nyour team’s first week with the editor\nIs there anything we could make easier?',
    ],
    prompt:
      'Write a friendly follow-up email using the three lines for the recipient’s name, conversation topic and next question. Sign off as Noor.',
    draft: (text) => {
      const [name, topic, question] = text.split('\n').map((s) => s.trim());
      return `Hi ${name || 'there'},\n\nThanks for taking the time to discuss ${topic || 'the project'}. ${question || 'What would be a useful next step?'}\n\nBest,\nNoor`;
    },
    check: 'Confirm names and commitments before sending.',
    icon: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm-2 2 9 6 9-6',
  },
  editor: {
    name: 'Editor',
    title: 'AI content editor',
    action: 'Simplify copy',
    source: 'Original copy',
    result: 'Plain language',
    options: ['Checkout', 'Onboarding'],
    samples: [
      'In order to complete your purchase, please ensure that you utilise the same email address you used to create your account.',
      'Prior to inviting your team, please ensure that you have selected a name for your workspace. You can modify it at a later date.',
    ],
    prompt:
      'Rewrite this paragraph in plain English, removing filler and preserving meaning. Return only the revised paragraph.',
    draft: (text) =>
      text
        .replace(/in order to /gi, 'to ')
        .replace(/please ensure that you /gi, '')
        .replace(/utilise/gi, 'use')
        .replace(/prior to /gi, 'before ')
        .replace(/have selected/gi, 'choose')
        .replace(/modify/gi, 'change')
        .replace(/at a later date/gi, 'later')
        .replace(/^(\w)/, (c) => c.toUpperCase()),
    check: 'Apply a suggestion to this editor or undo it.',
    icon: 'M4 19h4L20 7a2.83 2.83 0 0 0-4-4L4 15zm10-14 4 4m-6 10h9',
  },
  summary: {
    name: 'Summary',
    title: 'Document summariser',
    action: 'Summarise',
    source: 'Meeting notes',
    result: 'Decisions and next steps',
    options: ['Design review', 'Team planning'],
    samples: [
      'Keep the original checkout layout. We looked at three versions of the address form and discussed where to show the order number.\nMara will test the shorter form on Friday.\nLeo will share results on Monday.',
      'Approve the autumn collection. We compared five colours and shortlisted two.\nIvy will order the fabric by Tuesday.\nKai will confirm the photography dates.',
    ],
    prompt:
      'Summarise these meeting notes. Put the main decision first, followed by one line per action with owner and deadline where supplied. Never infer missing owners or dates.',
    draft: (text) =>
      [
        first(text),
        ...sentences(text)
          .slice(1)
          .filter((s) => /\b(will|must|by|needs? to)\b/i.test(s))
          .slice(0, 4),
      ].join('\n'),
    check: 'Verify each owner and deadline against the notes.',
    icon: 'M5 3h9l5 5v13H5zM14 3v5h5M9 12h6m-6 4h4',
  },
  product: {
    name: 'Product',
    title: 'Product description writer',
    action: 'Write description',
    source: 'Product name and features',
    result: 'Product listing',
    options: ['Stoneware cup', 'Market tote'],
    samples: [
      'Studio cup\nspeckled stoneware\nsatin glaze\n300 ml capacity',
      'Market tote\nheavy cotton canvas\nwide shoulder straps\ninside pocket',
    ],
    prompt:
      'The first line is the product name, followed by its features. Write a compact product listing. Put the name on its own line and use only the supplied facts.',
    draft: (text) => {
      const [name, ...features] = text
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      return features.length
        ? `${name}\nThe ${name} combines ${new Intl.ListFormat('en-GB').format(features)}.`
        : name;
    },
    check: 'Check every claim against the product specification.',
    icon: 'M3 7l9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M7 5l9 5',
  },
  agency: {
    name: 'Client chat',
    title: 'Multi-client chatbot',
    action: 'Ask a question',
    source: 'Customer question',
    result: 'Client conversation',
    options: ['Fieldday Studio', 'Cedar Press'],
    samples: [
      'Can I collect my order on Sunday?',
      'Can I collect my order on Sunday?',
    ],
    prompt:
      'Answer customer questions using only this client’s collection hours. Ask the customer to contact the team about anything else.',
    draft: (text, index) => {
      if (!/collect|open|weekend|sunday/i.test(text)) {
        return 'Please contact our team so we can check that for you.';
      }
      return index === 0
        ? 'Our studio is closed on Sundays. You can collect your order on Saturday between 10 am and 4 pm.'
        : 'Yes. The print shop is open on Sundays from noon until 5 pm. Bring your collection receipt.';
    },
    check:
      'Switch clients to test the same question against a different policy.',
    icon: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4 1-4a2 2 0 0 1-2-2zm5 5h.01M12 10h.01M16 10h.01',
  },
};
