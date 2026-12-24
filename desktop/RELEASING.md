# Shipping an update

There are two separate routes. They share the update key, and neither can publish to the other.

| Route | Who gets it | Command |
| --- | --- | --- |
| This PC | Copies installed on this Windows account | `npm run ship` |
| Hosted | People who download Zoke, once hosting is set up | GitHub Actions, below |

## This PC

From this folder:

```powershell
npm run ship -- "What changed"
```

It raises the version, adds the changelog note, runs the checks, builds, signs and adds the release to `%USERPROFILE%\.zoke\releases\Zoke`. Use `minor`, `major` or an exact version before the note to choose the number. Installed copies pick it up the next time they start, or sooner in the background. Nothing is uploaded and nothing keeps running.

If anything fails, the version and changelog go back and installed copies see nothing. First install: `%USERPROFILE%\.zoke\releases\Zoke\Zoke-Setup.exe`, which is always the newest.

Each release takes about 120 MB and none are deleted automatically. You can delete old version folders, but keep the newest. Copies from this route only look in that folder, so moving them to hosted updates later takes one install of a hosted build.

## Hosted, every time

1. Ask for the change in Claude Code.
2. Ask Claude to "prepare a release". It adds the notes to `CHANGELOG.md`, raises the version and runs the checks.
3. Merge to `main`, open **GitHub → Actions → Desktop → Run workflow**, tick **Publish**, and approve it when asked.

Nothing else reaches installed copies: ordinary commits only run checks. Open copies download the update in the background. Closed or restarted copies install it before the workspace opens, then reopen by themselves.

## Once, before the first public release

- **Update key.** Back up `%USERPROFILE%\.zoke\update-signing-key.pem` somewhere private. If it's lost, installed copies can never be updated. Add its text to GitHub as the secret `ZOKE_UPDATE_KEY` in the `desktop-release` environment. `update-key.pub` is the public half and is safe to commit.
- **Hosting.** Choose a public place for downloads that doesn't expose the source, such as a separate public GitHub repository used only for releases. Set the variables `ZOKE_RELEASE_REPO` (`owner/name`) and `ZOKE_FEED` (`https://github.com/owner/name/releases/latest/download/`), and the secret `ZOKE_RELEASE_TOKEN` with write access to that repository only.
- **Approval.** Create the GitHub environment `desktop-release` and add yourself as required reviewer.
- **Windows certificate.** Optional, but without it Windows warns people. Add `WINDOWS_CERTIFICATE` and `WINDOWS_CERTIFICATE_PASSWORD`. This is separate from the update key.

A build made without `ZOKE_FEED` has updates switched off. Give people their first copy only after hosting is set, or they will have to install once more by hand.

## Building a hosted release on your PC

```powershell
npm run dist
```

`npm run dist -- patch` raises the version first. Files go to `release\<version>\`. Nothing is published.

## If a release is bad

A version that can't open undoes itself after three tries, restores the data from before the update and isn't offered again. For any other fault, ship a higher version with the fix: copies never move to a lower one.
