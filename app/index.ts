import { makeApiCall } from './modules/makeApiCall.js';
import { createChatCompletion } from './modules/createChatCompletion.js';
import { transcribeAudio } from './modules/transcribeAudio.js';
import { generateSpeech } from './modules/generateSpeech.js';

export const metadata = {
  name: 'gnani-ai',
  theme: '#1e1e1e',
  label: 'Gnani AI',
  description: 'Transcribe audio, generate natural speech and create text responses with Gnani AI.',
  connection: { label: 'Gnani AI', type: 'apikey' },
};

export interface Module {
  label: string;
  description: string;
  type: 'action' | 'universal';
  api: Record<string, unknown>;
  expect: object[];
  interface: object[];
}

export const modules: Record<string, Module> = {
  generateSpeech,
  transcribeAudio,
  createChatCompletion,
  makeApiCall,
};
