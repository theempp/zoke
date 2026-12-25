# Simplified Zoke

Zoke is the open-source, minimal workspace where you run a small team of AI teammates on the model you choose for each message, and share what you build with other AI builders.

Simplicity comes first. Cut clutter rather than add it.

## MVP

- One-job bots, plus a Chief bot.
- A per-message model and effort picker, including local models through an OpenAI-compatible endpoint.
- A + button with four suggested bot cards based on recent work.
- Skills as `SKILL.md` packages, attachable globally, per team, or per agent.
- Group chats and 1:1 chats.
- A watchable browser per bot.
- Approvals before risky actions.
- A social layer that ships with Zoke to all users: profiles, posts of AI builds made with any tool, friend requests, mutual friends, and collaborator tags.

## Later

- A full cloud computer per bot.
- Video meetings.
- An ElevenLabs voice agent.
- Routines.

## Social

The owner has decided that social comes with Zoke for all clients. That supersedes the earlier line in `docs/Zoke-lanes.md` that kept social features out of the desktop tool. `docs/Zoke-lanes.md` is not on this branch.

## This branch

The first simplified slice on `codex/zoke-desktop` adds the per-message picker, local models, packaged skills, and the imported generic skills. The other MVP items stay on the later list until they are built.
