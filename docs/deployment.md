# Private Make deployment

Check [Custom Apps in EU1](https://eu1.make.com/apps?tab=myapps) first. Confirm that the organization allows app development and look for an existing Gnani AI app. An editor lock also blocks this deployment workflow. The SDK requires a Make token and authorized access to the same organization.

## Browser editor

1. Run `pnpm run make:plan`. This local command builds `dist/app/`, validates the sections and prints the intended target. It makes no API requests.
2. For a new app, use **Create app manually** with the name, label, description and theme in `metadata.json`. Choose English and Global, upload `icon.png` and keep the app private. For an existing app, confirm its owner and version and save a backup of every section before editing.
3. Paste `base.json` into Base. Create an API key connection labelled **Gnani AI**. Use `connections/gnani/parameters.json` for Parameters and `api.json` for Communication.
4. Create each entry in `modules/` with the folder name as the identifier. Use its metadata for the label, description and module type. Choose blank initialization and bind the Gnani AI connection. Leave static parameters empty.
5. Copy each module's `expect.json` into Mappable parameters, `api.json` into Communication and `interface.json` into Interface. Save, reload and compare each section against the build. Metadata files are instructions for editor fields, not source sections.
6. Refresh the scenario builder. Create a dedicated testing connection and run the [manual scenarios](testing.md). Keep scheduling off.

## TypeScript SDK

For a new private app only, set `MAKE_ZONE=eu1.make.com` and `MAKE_API_KEY` in ignored `.env.local`. The token must allow user identity and current authorization checks and have `sdk-apps:read` and `sdk-apps:write` permissions. This command uses the Make token only. No Gnani key is uploaded.

```sh
pnpm run make:plan
pnpm run make:create
pnpm run make:verify
```

`make:create` creates one private app, checks its visibility, sets the icon and Base, creates a connection definition and binds four blank modules to it. It reads each section back. It stops when it sees an existing app name or label. `make:verify` performs read-only checks against a single matching private version, including module bindings and exact section source. Changes to whitespace can trigger a mismatch. Inspect the rendered icon in the dashboard separately.

The local record `tmp/make-upload.json` prevents a second creation attempt if the first response was lost. If a write fails, inspect the app, connection and module inventory and reconcile missing sections in the editor. Keep the version private. Do not blindly rerun creation or delete existing components. For a manual update, restore saved sections if validation fails.

The deployment commands never enable schedules, publish the app or request review. [Make's review process](https://developers.make.com/custom-apps-documentation/app-review/request-app-review) is a separate step after scenario acceptance and owner approval.

## References

- [Make TypeScript SDK](https://developers.make.com/make-sdk/make-typescript-sdk)
- [Connection creation types](https://developers.make.com/api-documentation/api-reference/sdk-apps/connections)
- [Module types and sections](https://developers.make.com/api-documentation/api-reference/sdk-apps/modules)
