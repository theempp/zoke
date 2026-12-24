# Runs the upgrade, fault and rollback test through the signed folder, then through a local server.
$env:CHANNEL = 'local'; node "$PSScriptRoot\upgrade.cjs"; "folder route exit $LASTEXITCODE"
$env:CHANNEL = ''; node "$PSScriptRoot\upgrade.cjs"; "server route exit $LASTEXITCODE"
