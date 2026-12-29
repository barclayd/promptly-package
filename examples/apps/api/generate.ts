import { createHandler } from '../handler.js';

export const POST = createHandler(process.env, fetch);
