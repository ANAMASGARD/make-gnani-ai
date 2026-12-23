# Module reference

## Transcribe audio

[Prisma REST transcription](https://docs.gnani.ai/api/STT/speech-to-text) accepts WAV, MP3, OGG, FLAC, AAC and M4A files up to 30 seconds. Map a Make file or provide its name with the real extension and binary data. The module sends multipart form data. Never paste a base64 string into the buffer. Split recordings before uploading. The provider checks duration.

| Setting          | Prisma v3.0                                                                    | Prisma v2.5                                                 |
| ---------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| Language         | Leave empty for `indic-auto` or select up to four hints                        | Select one language                                         |
| Format           | Verbatim, formatted numbers, mixed scripts or Latin transliteration            | Verbatim or formatted numbers with optional native numerals |
| Context          | Up to 200 key terms, a topic, previous transcript and up to four speaker names | Up to 100 individual words and a boost strength             |
| Find and replace | Up to ten rules                                                                | Up to ten rules                                             |

Map **Transcript** directly into a chat message. Empty text can mean silence. Check **Truncated** before treating a transcript as complete. Detected language can be absent for silence and transliteration. Processing time and total latency are in seconds. These are request timings, not word timestamps.

## Generate speech

[Timbre REST synthesis](https://docs.gnani.ai/api/TTS/tts-inference) returns binary audio. Pick a model before choosing the voice. The [catalog](https://docs.gnani.ai/api/TTS/available-voices) contains 34 voices for v3.0 and 42 for v2.5. Each can speak all ten supported languages. For v2.5 use the recommended language for the best quality. Automatic language selection and Hinglish are also available.

- v3.0 supports inline audio tags and speed values 0.8, 1 and 1.2.
- v2.5 supports numeric speeds from 0.85 to 1.15.
- Split text above 2,048 characters, including tags. The default WAV uses 24 kHz. Supported rates are 8, 16, 22.05, 24, 44.1 and 48 kHz.
- WAV, MP3 and OGG Opus can feed Transcribe audio. MP3 has a bitrate selector. Raw PCM and G.711 µ-law or A-law are headerless. Both G.711 options use 8 kHz.

Map **File name** and **Data** together. **MIME type** comes from the response header.

## Create a chat completion

[Evon v3.5](https://docs.gnani.ai/api/LLM/chat-completions) runs without streaming. Add a user message and optional system instructions. Advanced history accepts earlier system, developer, user, assistant and tool messages in chronological order. Pair a tool result with its earlier call ID. The action does not execute external tools.

Reasoning defaults to **none** in this module. When enabled, thinking counts toward the token limit. A zero reasoning budget removes that budget. Use an effort of **none** to turn thinking off. For JSON responses, request JSON in the prompt. Schema mode takes a name and a JSON schema. The assistant text is retained and complete JSON replies also expose **Parsed JSON**. Check the finish reason for cut-off replies. See [structured outputs](https://docs.gnani.ai/api/LLM/structured-outputs).

## Make an API call

Enter a relative path beginning with a single slash. Put query values in **Query string**. Paths with a host, escapes, traversal, query or fragment are rejected. Authentication comes from the connection. Only Accept, Content-Type and X-API-Request-ID can be customized. Both redirect options are disabled.

For a read-only check use GET `/stt/v3/batch/jobs` with `limit` set to `1`. The result includes the response body, headers and HTTP status. Use a dedicated test account without private jobs when sharing scenario logs. For POST, PUT, PATCH or DELETE, enter a text body as required by the endpoint. JSON is the default content type. Use the dedicated audio modules for multipart uploads and binary file outputs.

These actions cover synchronous REST requests. Streaming, long-running batch orchestration and voice cloning are outside this version.
