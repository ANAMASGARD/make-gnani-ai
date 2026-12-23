<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/gnani-wordmark-white.png">
  <img src="assets/gnani-wordmark-black.png" width="150" alt="Gnani AI">
</picture>

# Gnani AI for Make.com

Use Gnani AI to transcribe recordings, translate text and generate speech in Make scenarios. This is an independent community integration.

**Status** — The native Make sections build locally and the five models have passed direct API checks. Hosted Make execution and marketplace review are pending. There is no public installation link yet.

| Module                   | Models            | What you can map                                                    |
| ------------------------ | ----------------- | ------------------------------------------------------------------- |
| Transcribe audio         | Prisma v3.0, v2.5 | Transcript, detected language when available, timing and truncation |
| Generate speech          | Timbre v3.0, v2.5 | File name, binary audio and MIME type                               |
| Create a chat completion | Evon v3.5         | Assistant text, parsed JSON, finish reason and token counts         |
| Make an API call         | Gnani REST API    | Body, response headers and HTTP status                              |

## Try the voice pipeline

With a private installation, select **Gnani AI** in the scenario builder and connect [your own API key](docs/authentication.md). Start with a short Hindi sample.

1. **Generate speech** with Timbre v3.0, Shivani and WAV.
2. **Transcribe audio** with Prisma v3.0. Choose the previous module's file and leave language hints empty for automatic detection.
3. **Create a chat completion** with Evon v3.5. Map the transcript to **User message** and request an English translation in **System instructions**.
4. **Generate speech** with Timbre v2.5 and Kaveri. Map **Assistant text** to **Text** and select English (India).

The speech models cover Bengali, English (India), Gujarati, Hindi, Kannada, Malayalam, Marathi, Punjabi, Tamil and Telugu. Transcription accepts up to 30 seconds per clip. Speech generation accepts up to 2,048 characters per request. See [module settings and limits](docs/modules.md) and [scenario tests](docs/testing.md).

## Develop and install privately

Use Node.js 26 and pnpm 12.30.1.

```sh
pnpm install --frozen-lockfile
pnpm run validate
pnpm run make:plan
```

The build writes editor-ready sections and the app icon to `dist/app/`. Follow the [private deployment guide](docs/deployment.md) for the browser editor or TypeScript SDK. Your Make organization needs access to custom app development.

The offline checks need no keys. To run the optional, billable provider test, see [live testing](docs/testing.md). For a 401 or 403, [check your credentials and scopes](docs/authentication.md). For a 429, check the provider quota and slow down requests.

## Contribute

Read [the development guide](docs/development.md), keep each PR focused on one component and include a regression test. Keep credentials, generated audio, private account identifiers and execution links out of Git.

[Gnani API documentation](https://docs.gnani.ai/api/introduction/introduction) · [Make Custom Apps](https://developers.make.com/custom-apps-documentation) · [Brand assets](assets/README.md)
