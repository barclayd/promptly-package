import { presets } from './presets.js';

const icon = (path) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const symbols = {
  refresh: icon('M20 11a8 8 0 1 0-2 7m2-14v7h-7'),
  copy: icon('M9 9h11v12H9zm-4 7H3V3h11v2'),
  arrow: icon('M4 12h16m-6-6 6 6-6 6'),
  prompt: icon('M5 7l5 5-5 5m8 0h6'),
};

const line = (tag, content, cls = '') => {
  const el = document.createElement(tag);
  el.textContent = content;
  el.className = cls;
  return el;
};
const selected = () =>
  Object.hasOwn(presets, location.hash.slice(1))
    ? location.hash.slice(1)
    : null;
const renderMenu = () =>
  Object.entries(presets)
    .map(
      ([key, item]) =>
        `<button type="button" data-template="${key}">${icon(item.icon)}${item.name}</button>`,
    )
    .join('');
const liveControls = `<details id="live"><summary>Use a live prompt</summary><p>Each run sends the brief to Claude and may incur fees. Use your app access token, never a provider key.</p><label>App access token<input id="token" type="password" autocomplete="off" maxlength="256"/></label></details>`;

const mount = (host, root, signal) => {
  const deploy = host.hasAttribute('allow-live');
  const $ = (selector) => root.querySelector(selector);
  // Markup only contains trusted template definitions. Text and replies are DOM text.
  root.innerHTML = `
    <section aria-label="Template playground">
      <nav aria-label="Choose an app">${renderMenu()}</nav>
      <article>
        <header><div><span id="symbol"></span><strong id="title"></strong></div><small id="mode">Local demo</small></header>
        <div class="grid">
          <form>
            <div class="row"><label for="brief" id="source"></label><button id="reset" type="button" title="Reset example" aria-label="Reset example">${symbols.refresh}</button></div>
            <div id="cases" role="group" aria-label="Choose a sample"></div>
            <textarea rows="5" id="brief" maxlength="4000" required spellcheck="false"></textarea>
            ${deploy ? liveControls : ''}
            <div class="row actions"><small id="size"></small><button id="run" type="submit"><span></span>${symbols.arrow}</button></div>
          </form>
          <div class="result">
            <div class="row"><strong id="result"></strong><button type="button" id="copy" title="Copy draft" aria-label="Copy draft">${symbols.copy}</button></div>
            <div id="output" tabindex="0"></div>
            <div class="row verdict"><span id="tip"></span><button type="button" id="apply" hidden>Apply edit</button></div>
          </div>
        </div>
        <footer>
          <details id="recipe"><summary>${symbols.prompt} Starter prompt</summary><p id="system"></p></details>
          <span role="status" id="status" aria-live="polite"></span>
        </footer>
      </article>
    </section>`;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = host.dataset.css || './app.css';
  root.prepend(stylesheet);
  const input = $('#brief');
  const run = $('#run');
  const output = $('#output');
  const live = $('#live');
  const token = $('#token');
  const status = $('#status');
  const apply = $('#apply');
  const copy = $('#copy');
  let current, preset, scenario, lastDraft, undo, pending;
  const clearToken = () => {
    if (live) {
      live.open = false;
      token.value = '';
      token.required = false;
    }
  };
  const size = () => {
    $('#size').textContent =
      `${input.value.length.toLocaleString('en-GB')} / 4,000`;
  };
  const busy = (value) => {
    for (const el of root.querySelectorAll('button, textarea, input')) {
      el.disabled = value;
    }
    run.setAttribute('aria-busy', String(value));
    run.querySelector('span').textContent = value ? 'Drafting…' : preset.action;
  };
  const display = (brief, draft, version) => {
    lastDraft = draft;
    undo = null;
    apply.hidden = current !== 'editor' || draft === input.value;
    apply.textContent = 'Apply edit';
    output.replaceChildren();
    output.scrollTop = 0;
    output.className = current;
    if (['agency', 'support'].includes(current)) {
      output.append(
        line('p', brief, 'question'),
        line(
          'strong',
          current === 'support' ? 'Support team' : preset.options[scenario],
          'speaker',
        ),
        line('p', draft, 'answer'),
      );
    } else if (current === 'product') {
      const [name, ...description] = draft.split('\n');
      const art = line('div', '', 'art');
      art.innerHTML =
        scenario === 0
          ? icon(
              'M4 6h12v9a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zm12 2h2a3 3 0 0 1 0 6h-2M8 1v2m4-2v2',
            )
          : icon('M5 7h14l1 14H4zm4 2V5a3 3 0 0 1 6 0v4');
      output.append(
        art,
        line('strong', name),
        line('p', description.join('\n')),
      );
    } else if (current === 'summary') {
      const [decision, ...actions] = draft.split('\n').filter(Boolean);
      output.append(line('strong', decision));
      for (const task of actions) {
        output.append(line('p', task, 'task'));
      }
    } else {
      output.append(line('p', draft));
    }
    $('#mode').textContent = version ? `Published · ${version}` : 'Local demo';
    status.textContent = version
      ? 'Live draft ready'
      : 'Local example · no model calls';
    $('#tip').textContent = preset.check;
    copy.disabled = false;
  };
  const sample = (index) => {
    scenario = index;
    clearToken();
    for (const [i, b] of [...$('#cases').children].entries()) {
      b.setAttribute('aria-pressed', String(i === index));
    }
    input.value = preset.samples[index];
    size();
    display(input.value, preset.draft(input.value, scenario));
    const extras =
      current === 'agency'
        ? [
            ' The studio is open on Saturday from 10 am to 4 pm and closed on Sunday.',
            ' The shop opens Sundays from noon to 5 pm. Customers need their collection receipt.',
          ][scenario]
        : '';
    $('#system').textContent = preset.prompt + extras;
  };
  const select = (key) => {
    pending?.abort();
    pending = null;
    current = key;
    preset = presets[key];
    busy(false);
    for (const button of root.querySelectorAll('[data-template]')) {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.template === key),
      );
    }
    $('article').dataset.app = key;
    $('#symbol').innerHTML = icon(preset.icon);
    $('#title').textContent = preset.title;
    $('#source').textContent = preset.source;
    $('#result').textContent = preset.result;
    $('#cases').replaceChildren(
      ...preset.options.map((text, i) => {
        const button = line('button', text);
        button.type = 'button';
        button.onclick = () => sample(i);
        return button;
      }),
    );
    sample(0);
  };
  for (const button of root.querySelectorAll('[data-template]')) {
    button.onclick = () => {
      const key = button.dataset.template;
      if (current === key) {
        return;
      }
      select(key);
      history.replaceState(history.state, '', `#${key}`);
    };
  }
  window.addEventListener(
    'hashchange',
    () => {
      const key = selected();
      if (key && key !== current) {
        select(key);
      }
    },
    { signal },
  );
  input.oninput = () => {
    size();
    apply.hidden = true;
    status.textContent = 'Edited · run again to update';
    copy.disabled = true;
  };
  $('#reset').onclick = () => sample(scenario);
  apply.onclick = () => {
    if (undo !== null) {
      input.value = undo;
      undo = null;
      apply.textContent = 'Apply edit';
      status.textContent = 'Original restored';
    } else {
      undo = input.value;
      input.value = lastDraft;
      apply.textContent = 'Undo edit';
      status.textContent = 'Applied to this tab';
    }
    size();
  };
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(lastDraft);
      status.textContent = 'Draft copied';
    } catch {
      status.textContent = 'Copy unavailable. Select the text manually.';
      output.focus();
    }
  };
  if (live) {
    live.ontoggle = () => {
      token.required = live.open;
      if (!live.open) {
        token.value = '';
      }
      if (!pending) {
        status.textContent = live.open
          ? 'Live mode · provider fees apply'
          : 'Local demo selected';
      }
    };
  }
  $('form').onsubmit = async (event) => {
    event.preventDefault();
    const brief = input.value.trim();
    if (!brief || brief.length > 4000) {
      status.textContent = 'Enter a brief of 1–4,000 characters.';
      input.focus();
      return;
    }
    if (!live?.open) {
      display(brief, preset.draft(brief, scenario));
      status.textContent = 'Draft updated locally';
      return;
    }
    if (!token.value || pending) {
      status.textContent = 'Enter the app access token.';
      token.focus();
      return;
    }
    const controller = new AbortController();
    pending = controller;
    // If a request fails, do not offer the previous sample for approval.
    copy.disabled = true;
    apply.hidden = true;
    busy(true);
    let received = false;
    status.textContent = 'Requesting a draft…';
    try {
      const template =
        current === 'agency' ? ['fieldday', 'cedar'][scenario] : current;
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token.value}`,
        },
        body: JSON.stringify({ brief, template }),
        signal: controller.signal,
        redirect: 'error',
      });
      const result = await response.json();
      if (controller.signal.aborted) {
        return;
      }
      if (!response.ok) {
        status.textContent = result.error || 'No draft returned.';
        return;
      }
      display(brief, result.draft, result.version);
      received = true;
    } catch {
      if (!controller.signal.aborted) {
        status.textContent = 'Unable to reach the draft service.';
      }
    } finally {
      if (pending === controller) {
        busy(false);
        copy.disabled = !received;
        pending = null;
      }
    }
  };
  signal.addEventListener('abort', () => pending?.abort(), { once: true });
  select(selected() ?? 'support');
};

class Templates extends HTMLElement {
  connectedCallback() {
    this.controller = new AbortController();
    mount(
      this,
      this.shadowRoot || this.attachShadow({ mode: 'open' }),
      this.controller.signal,
    );
  }
  disconnectedCallback() {
    this.controller.abort();
  }
}
if (!customElements.get('promptly-templates')) {
  customElements.define('promptly-templates', Templates);
}
