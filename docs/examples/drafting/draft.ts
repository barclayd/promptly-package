import type { PromptlyClient } from '@promptlycms/prompts';
import type { LanguageModel } from 'ai';

type Generate = (input: {
  model: LanguageModel;
  system: string;
  prompt: string;
  temperature: number;
}) => Promise<{ text: string }>;

// This is the server-side part to reuse after your CMS authorises the editor.
export const draftReply = async (
  client: PromptlyClient,
  promptId: string,
  ticket: string,
  generate: Generate,
) => {
  const prompt = await client.getPrompt(promptId);
  const { text } = await generate({
    model: prompt.model,
    system: prompt.systemMessage,
    prompt: prompt.userMessage({ ticket }),
    temperature: prompt.temperature,
  });
  const draft = text.trim();
  if (!draft || draft.length > 1200) {
    throw new Error('Expected a short, non-empty reply.');
  }
  return { draft, version: prompt.version };
};
