import { describe, expect, it } from 'vitest';
import { containers, generateSpeech, models } from '../app/modules/generateSpeech.js';

describe('Generate speech', () => {
  it.each([
    ['timbre-v3.0', 34, 'Shivani', 'Nalini'],
    ['timbre-v2.5', 42, 'Nalini', 'Shivani'],
  ] as const)('restricts %s to its own voices', (id, count, supported, invalid) => {
    const model = models.find(({ value }) => value === id)!;
    const voice = model.nested.find(({ name }) => name === 'voice')!;
    if (!('options' in voice)) throw new Error('Missing voice selector');
    const choices = new Set(voice.options.map(({ value }) => value));
    expect(choices.size).toBe(count);
    expect(choices.has(supported)).toBe(true);
    expect(choices.has(invalid)).toBe(false);
    expect(choices.has(voice.default)).toBe(true);
  });

  it('only offers bitrate for MP3 and fixes telephony to the provider rate', () => {
    for (const { value, nested } of containers) {
      const fields = nested?.map(({ name }) => name) ?? [];
      expect(fields.includes('bitrate')).toBe(value === 'mp3');
      expect(fields.includes('sample_rate')).toBe(!['alaw', 'mulaw'].includes(value));
    }
  });

  it('sends native settings and returns the binary response as a file', () => {
    const { api } = generateSpeech;
    expect(api.url).toBe('/api/v1/tts/inference');
    expect(api.body.audio_config).toBe('{{parameters.audio_config}}');
    expect(api.response.type).toEqual({ 200: 'binary', '*': 'automatic' });
    expect(api.response.output).toMatchObject({
      name: 'speech.{{parameters.audio_config.container}}',
      data: '{{body}}',
    });
    expect(Object.keys(api.response.output)).toEqual(generateSpeech.interface.map((f) => f.name));
  });
});
