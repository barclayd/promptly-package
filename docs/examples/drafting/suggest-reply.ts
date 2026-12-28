import { createPromptlyClient } from '@promptlycms/prompts';
import { generateText } from 'ai';
import { draftReply } from './draft';

const client = createPromptlyClient();
const promptId = 'YOUR_PUBLISHED_PROMPT_ID';

export const suggestReply = async (ticket: string) => {
  const result = await draftReply(client, promptId, ticket, async (input) => {
    const { text, finishReason } = await generateText({
      ...input,
      maxOutputTokens: 250,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(12_000),
    });
    if (finishReason !== 'stop') {
      throw new Error('Incomplete reply');
    }
    return { text };
  });
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
};
