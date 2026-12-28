import { tickets } from './samples';

type RequestDraft = (
  ticket: string,
  signal: AbortSignal,
) => Promise<{
  draft: string;
  version: string;
}>;

export const mountEditor = (host: HTMLElement, requestDraft: RequestDraft) => {
  // Isolate this example from the host CMS styles. Only static markup goes here.
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <style>
      :host {
        display: block;
        --ink: light-dark(#172033, #fafafa);
        --muted: light-dark(#526075, #b2b2b2);
        --line: light-dark(#d6deea, #414141);
        --paper: light-dark(#fff, #131313);
        --panel: light-dark(#f6f8fb, #1c1c1c);
        --blue: light-dark(#2651ae, #a7c3ff);
        color: var(--ink);
        font: 400 1rem/1.5 system-ui, sans-serif;
        container-type: inline-size;
      }
      * { box-sizing: border-box; }
      section {
        padding: clamp(14px, 4cqi, 24px);
        background: var(--paper);
        border: 1px solid var(--line);
        border-radius: 14px;
      }
      label, strong { display: block; font-size: .9rem; font-weight: 600; }
      .controls, .actions { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
      .controls { margin-top: 7px; }
      .columns { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 22px 0 12px; }
      .columns > div { min-width: 0; }
      select, textarea, button, #suggestion {
        background: var(--paper); color: inherit; font: inherit; padding: 10px 12px;
        border: 1px solid var(--line); border-radius: 8px; max-width: 100%;
      }
      select { flex: 1 1 16rem; min-width: 0; min-height: 44px; }
      textarea, #suggestion { display: block; width: 100%; margin: 7px 0 0; min-height: 9rem; overflow-wrap: anywhere; }
      textarea { resize: vertical; }
      #suggestion { background: var(--panel); white-space: pre-wrap; }
      #suggestion:empty::before { content: 'Generate a draft to compare it with your reply.'; color: var(--muted); }
      button { cursor: pointer; font-size: .9rem; font-weight: 600; min-height: 44px; }
      button.primary { color: var(--paper); background: var(--ink); border-color: var(--ink); }
      button:enabled:hover { border-color: var(--blue); color: var(--blue); background: var(--panel); }
      button:disabled { cursor: wait; opacity: .65; }
      :focus-visible { outline: 3px solid var(--blue); outline-offset: 2px; }
      [role=status] { font-size: .875rem; margin: 0; color: var(--muted); }
      .actions { margin-top: 12px; }
      .actions[hidden] { display: none; }
      @container (width < 34rem) {
        .columns { grid-template-columns: 1fr; }
        .controls button { width: 100%; }
        textarea, #suggestion { min-height: 7rem; }
      }
    </style>
    <section aria-label="Try a delivery reply">
      <label for="ticket">Sample ticket</label>
      <div class="controls">
        <select id="ticket"></select>
        <button type="button" class="primary" id="generate">Generate draft</button>
      </div>
      <div class="columns">
        <div>
          <label for="reply">Your reply</label>
          <textarea id="reply" rows="3"></textarea>
        </div>
        <div>
          <strong>Suggested draft</strong>
          <p id="suggestion" aria-live="polite"></p>
        </div>
      </div>
      <p role="status"></p>
      <div class="actions" hidden>
        <button type="button" class="primary" id="insert">Use draft</button>
        <button type="button" id="discard">Discard</button>
        <button type="button" id="undo">Undo</button>
      </div>
    </section>
  `;

  const find = <T extends HTMLElement>(selector: string) => {
    const element = root.querySelector<T>(selector);
    if (!element) {
      throw new Error(`Missing editor element ${selector}`);
    }
    return element;
  };
  const ticket = find<HTMLSelectElement>('select');
  const reply = find<HTMLTextAreaElement>('textarea');
  const suggestion = find('#suggestion');
  const status = find('[role=status]');
  const actions = find('.actions');
  const generate = find<HTMLButtonElement>('#generate');
  const insert = find<HTMLButtonElement>('#insert');
  const discard = find<HTMLButtonElement>('#discard');
  const undo = find<HTMLButtonElement>('#undo');
  const replies = new Map<string, string>();
  const original = 'Thanks for getting in touch about your delivery.';
  let pending: AbortController | undefined;
  let previous: string | undefined;

  for (const sample of tickets) {
    ticket.add(new Option(sample.ticket));
  }
  reply.value = original;

  const reset = (message: string) => {
    pending?.abort();
    pending = undefined;
    previous = undefined;
    generate.disabled = false;
    actions.hidden = true;
    suggestion.textContent = '';
    status.textContent = message;
  };
  reset('Sample replies only. Nothing is saved or sent.');

  ticket.onchange = () => {
    reset('Ticket changed. Generate a fresh draft.');
    reply.value = replies.get(ticket.value) ?? original;
  };
  reply.oninput = () => {
    replies.set(ticket.value, reply.value);
    reset('Your edits are in this tab only.');
  };

  generate.onclick = async () => {
    reset('Preparing a draft…');
    generate.disabled = true;
    const controller = new AbortController();
    pending = controller;
    const timeout = setTimeout(() => {
      if (pending === controller) {
        reset('The draft timed out. Try again.');
      }
    }, 15000);

    try {
      const { draft, version } = await requestDraft(
        ticket.value,
        controller.signal,
      );
      if (pending !== controller) {
        return;
      }
      if (
        typeof draft !== 'string' ||
        !draft.trim() ||
        draft.length > 1200 ||
        typeof version !== 'string' ||
        !version.trim()
      ) {
        throw new Error('Invalid draft');
      }
      suggestion.textContent = draft;
      status.textContent = `Prompt v${version} · Review the draft before replacing your reply.`;
      insert.hidden = false;
      discard.hidden = false;
      undo.hidden = true;
      actions.hidden = false;
    } catch {
      if (pending === controller) {
        reset(
          'Could not generate a draft. Your reply is unchanged. Try again.',
        );
      }
    } finally {
      clearTimeout(timeout);
      if (pending === controller) {
        pending = undefined;
        generate.disabled = false;
      }
    }
  };

  discard.onclick = () => {
    reset('Draft discarded. Your reply is unchanged.');
    generate.focus();
  };
  insert.onclick = () => {
    previous = reply.value;
    reply.value = suggestion.textContent ?? '';
    replies.set(ticket.value, reply.value);
    suggestion.textContent = '';
    status.textContent =
      'Draft inserted. Undo before typing to restore your reply.';
    insert.hidden = true;
    discard.hidden = true;
    undo.hidden = false;
    undo.focus();
  };
  undo.onclick = () => {
    if (previous === undefined) {
      return;
    }
    reply.value = previous;
    replies.set(ticket.value, reply.value);
    reset('Your previous reply is back.');
    reply.focus();
  };
};
