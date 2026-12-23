import { describe, expect, it } from 'vitest';
import { generateSpeech } from '../app/modules/generateSpeech.js';
import { models, transcribeAudio } from '../app/modules/transcribeAudio.js';

const { api, expect: inputs } = transcribeAudio;

describe('Transcribe audio', () => {
  it('maps the original file name and binary data without converting the buffer', () => {
    expect(api.type).toBe('multipart/form-data');
    expect(api.body.audio_file).toEqual({
      value: '{{parameters.data}}',
      options: { filename: '{{parameters.name}}' },
    });
    for (const output of generateSpeech.interface.filter((field) => field.semantic)) {
      expect(inputs).toContainEqual(
        expect.objectContaining({ name: output.name, semantic: output.semantic, required: true }),
      );
    }
  });

  it('checks the decoder extension, including mixed case', () => {
    const field = inputs.find((f) => f.name === 'name')!;
    const pattern = new RegExp(field.validate!.pattern!);
    for (const extension of ['WaV', 'aac', 'MP3', 'flac', 'm4a', 'ogg']) {
      expect(pattern.test('speech.' + extension)).toBe(true);
    }
    expect(pattern.test('speech.wav.zip')).toBe(false);
    expect(pattern.test('speech.pcm')).toBe(false);
  });

  it('separates language detection and hints from the single-language model', () => {
    const current = models.find((m) => m.value === 'prisma-v3.0')!.nested;
    const legacy = models.find((m) => m.value === 'prisma-v2.5')!.nested;
    expect(current.find((f) => f.name === 'hints')).toMatchObject({
      multiple: true,
      validate: { maxItems: 4 },
    });
    expect(legacy.find((f) => f.name === 'language')).toMatchObject({ required: true });
    expect(current.some((f) => f.name === 'bias_list')).toBe(false);
    expect(legacy.some((f) => f.name === 'keyterms')).toBe(false);
    expect(api.body.language_code).toContain("'indic-auto'");
  });

  it('keeps silent clips and exposes timing and truncation in the original bundle', () => {
    expect(api.response.output).toBe('{{body}}');
    expect(api.response.valid.condition).toContain('body.transcript != undefined');
    expect(api.response.valid.condition).not.toContain('length(body.transcript)');
    expect(transcribeAudio.interface.map((f) => f.name)).toEqual(
      expect.arrayContaining([
        'transcript',
        'detected_language_code',
        'truncated',
        'end_to_end_latency',
        'processing_time',
      ]),
    );
  });
});
