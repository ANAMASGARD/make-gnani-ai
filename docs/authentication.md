# Connect Gnani AI

Create an API key in the [Gnani AI dashboard](https://app.gnani.ai/voice). Use a dedicated development key for testing. Grant access to the services you plan to use.

In a Gnani AI module, add a connection, enter the key in **API key** and save. Each user supplies their own key. To rotate it, edit the connection and enter the replacement.

Verification calls [List jobs](https://docs.gnani.ai/api/STTBatch/List_Jobs) with `limit=1`. This reads a page without starting a job or generating audio. **Batch read access is required**, even for an Evon-only or Timbre-only scenario. A successful connection check does not establish access to all five models.

The Base sends `X-API-Key-ID` to `https://api.vachana.ai`. Connection and module logs mask the header. Verification also masks the response body. Do not put the key in query strings, prompts, scenario notes, headers or test fixtures. Treat audio, transcripts and job data as private when sharing execution history.

| Symptom                 | What to check                                                                  |
| ----------------------- | ------------------------------------------------------------------------------ |
| 400, 415 or 422         | Required fields, model and voice pairing, language, file name and audio format |
| 401                     | Missing, invalid or revoked key                                                |
| 402 or 403              | Credits, Batch read permission and access to the selected service              |
| 413                     | Clip length or request size                                                    |
| 429                     | Per-second limits, concurrent requests and daily token quota                   |
| Timeout or server error | Check provider usage and execution history before repeating a billable request |

The app defines no automatic repeat loop. Make scenario error handlers and scheduling can cause additional calls. Check [provider error details](https://docs.gnani.ai/api/introduction/errors) and [limits and billing](https://docs.gnani.ai/resources/limits-and-billing) before enabling retries.
