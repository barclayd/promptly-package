import { mountEditor } from './editor';

const editor = document.getElementById('editor');
if (editor) {
  mountEditor(editor, async (ticket, signal) => {
    const response = await fetch('/api/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket }),
      signal,
    });
    if (!response.ok) {
      throw new Error('Draft request failed.');
    }
    return response.json();
  });
}
