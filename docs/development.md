# Development

Use Node.js 26 and the pinned pnpm version. Start with `pnpm install --frozen-lockfile`. The project is private in package.json and is not distributed through a package registry.

| Source                             | Purpose                                                  |
| ---------------------------------- | -------------------------------------------------------- |
| `src/constants.ts`                 | API origin, authentication header, model IDs and routes  |
| `app/connection.ts`                | Base and native connection                               |
| `app/modules/`                     | Make forms, communication and outputs                    |
| `app/fields.ts`, `app/voices.json` | Shared choices and model-specific voice names            |
| `app/index.ts`                     | App metadata and module registry                         |
| `scripts/`                         | Editor export, private deployment and opt-in live checks |
| `tests/`                           | Offline Vitest tests and intercepted SDK requests        |

The TypeScript objects produce Make JSON and IML directly. Edit source files and run `pnpm run build` to regenerate the ignored `dist/app/` directory. Make executes the IML. No backend is required.

Use the repository's [Make custom apps skill](../.agents/skills/make-custom-apps/SKILL.md). Check the exact Gnani wire contract before changing a parameter. For voice updates, compare the [published voice list](https://docs.gnani.ai/api/TTS/available-voices) with both Gnani MCP catalogs and retain the exact case of every identifier.

Run `pnpm run validate` before a signed-off commit. It runs TypeScript, offline Vitest tests, Prettier, the section build and the bundled editor schema validator. The schema validator skips metadata. Check names, labels, types, bindings and visibility separately. Use `pnpm run format` to format changes. CI runs the same offline validation and never deploys.

Preserve module and field identifiers used by existing scenarios. Explain any changed wire behavior, test coverage and remaining hosted checks in the PR. Use [Make's review prerequisites](https://developers.make.com/custom-apps-documentation/app-review/prerequisites) for the release audit.
