# Windows planning bridge

Source checkpoint of the separate PC installation with neutral window titles. The running shortcut uses the local installation. Changing this copy does not deploy it. Never launch a second poller. Never put runtime settings, account details or encrypted files in the checkout.

Run the offline suite from the repository root with `node --test tools/telegram-pc/offline.test.mjs`. Windows and Node 24 were used. The launcher checks Codex CLI 0.179.0 and probes the tool list over loopback before activation. A clean checkout intentionally lacks the private binding required for startup.

The active design verifies pinned identities and group access without requiring admin rights. Unlike the earlier offline prototype it has no pairing wizard or continuous membership lock. Startup verification cannot guarantee membership stays unchanged. Do not substitute the prototype or assume its tests cover this version.
