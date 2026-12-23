# Testing

## Offline

`pnpm run validate` checks the source, forms, file mappings, error configuration, provider response fixtures, security constraints, SDK workflow and generated editor sections. The SDK tests intercept HTTP. Editor schemas cannot run IML or prove that a form renders as intended.

## Live Gnani checks

Set only `GNANI_API_KEY` in the shell or ignored `.env.local`. Install FFmpeg and FFprobe and run `pnpm run test:live`. This consumes provider credits and tokens. Each run sends two Batch reads, two synthesis requests, two transcription requests and one chat request. It waits between requests and stops on failure.

The test checks a valid Batch page and an invalid page size, generates synthetic Hindi speech, detects and transcribes Hindi, translates the transcript into English, speaks the translation and transcribes the English audio. It checks usage, sample rate, duration, file signatures, decoding and key phrases. It writes `tmp/hi-IN.wav` and `tmp/en-IN.wav` locally. The script uses direct provider HTTP and never runs a Make scenario.

## Direct API verification on December 23, 2026

| Check                | Observation                                                              |
| -------------------- | ------------------------------------------------------------------------ |
| Batch read           | HTTP 200 with a valid key, 401 with an invalid key, 422 for a zero limit |
| Timbre v3.0, Shivani | Hindi WAV, 24 kHz, 2.96 seconds                                          |
| Prisma v3.0          | Detected Hindi and recognized the weather sentence                       |
| Evon v3.5            | Returned an English translation and 66 total tokens                      |
| Timbre v2.5, Kaveri  | English WAV, 24 kHz, 1.92 seconds                                        |
| Prisma v2.5          | Recognized the English weather reference                                 |

A separate request with history and a strict JSON schema returned a parseable word translation. Gnani MCP also transcribed a Hindi clip with Prisma v2.5. Both voice lists were compared with the official catalogs. The synthesis checks sampled two voices and two languages.

## Manual Make scenarios

After [private deployment](deployment.md), create an isolated test connection. Confirm that an invalid key fails and the valid key saves. Keep each scenario inactive and use **Run once**. Record links and sanitized observations privately.

1. **Gnani AI - Complete Voice Pipeline**. Generate `नमस्ते, आज मौसम बहुत अच्छा है।` with Shivani, Hindi and WAV. Map its file into Prisma v3.0. Map the transcript to Evon's user message with the instruction `Translate into English. Return only the translation.` Map assistant text into Timbre v2.5, Kaveri, English. Inspect the binary bundles, detected language, translation, usage and final playable WAV.
2. **Gnani AI - Universal API Call**. Use GET `/stt/v3/batch/jobs` with a query pair `limit` = `1`. Check HTTP 200 and pagination. Use a test account with no sensitive job data.
3. **Gnani AI - API Error Handling**. In a separate scenario set the same limit to `0`. Verify that the provider receives the request and returns 422. Check that the Make error is actionable and the key is masked.
4. **Gnani AI - Model Compatibility**. Map the English speech file into Prisma v2.5 with English selected. Switch models and check that voice, speed, language and context choices follow the model.

Refresh execution history before requesting review. Hosted scenarios and the public listing remain unverified.
