# Zoke for Windows

## Install

Open `Zoke-Setup.exe`. It installs for your Windows account only, needs no admin rights, adds Zoke to the Start menu and offers a desktop shortcut. Windows 10 or 11, 64-bit. Until the installer has a Windows certificate, SmartScreen shows "Windows protected your PC"; choose **More info**, then **Run anyway**.

To start work, open **Settings → Providers** and add an Anthropic or OpenAI API key, or a local OpenAI-compatible address such as Ollama. Your provider bills you for use. Choose the model and effort for each message in the composer.

Your data is in `%APPDATA%\Zoke`: `zoke.sqlite`, `files` and `backups`. Uninstalling keeps it; delete the folder to remove everything.

## Develop

Needs Node 24. From this folder:

```powershell
npm ci
npm start
```

If npm holds back install scripts, run `node node_modules/esbuild/install.js` and `node node_modules/electron/install.js` once. Development copies keep their data in `%APPDATA%\Zoke Dev` and never look for updates.

| Command | Checks |
| --- | --- |
| `npm run typecheck`, `npm run lint` | Types; secrets, sandbox settings, notch and leftover sample copy |
| `npm test` | Storage, service layer, scheduling and update rules |
| `npm run test:app` | Whole flows in the real window |
| `node test/crawl.cjs` | Presses every kind of control on the workspace pages |
| `npm run test:visual` | 45 screens against the approved preview (needs `test/capture.cjs` output) |
| `npm run test:installed` | The newest installer from the release folder on this PC, installed and removed again |
| `node test/channel.cjs before`, ship a revision, then `… after` | A real update of the real app from that folder, with saved data compared |
| `node test/upgrade-build.cjs`, then `npm run test:upgrade` | Real update, faults and rollback from a server on this PC, or from a folder with `CHANNEL=local` set for both |

Run the last three in an ordinary terminal, one at a time: installing Zoke also closes the "Zoke Test" app. Tests use a stand-in provider on this PC and never reach a paid service.

## How it fits together

- `app/main.cjs`: window, local pages, file access. `app/preload.cjs`: the only bridge to the page.
- `app/core.cjs`: everything the interface can ask for. `app/store.cjs`: SQLite, migrations, backups.
- `app/zoki.cjs`: runs the repository's own `policy.cjs` and `identities.cjs`, copied in at build time, unchanged.
- `app/provider.cjs`: Claude and ChatGPT. `app/updater.cjs`: signed updates and rollback. `app/channel.cjs`: the release folder on this PC.
- `ui/`: the approved Refined interface on live data. Projects, Reviews, Team and Schedule run in a sandboxed frame with no network and no bridge.

To change stored data, raise `SCHEMA` in `store.cjs` and add the next numbered migration. Zoke backs up before migrating.
