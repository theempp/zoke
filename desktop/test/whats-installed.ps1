# Read-only: shows whether Zoke is installed on this PC and which of its folders exist. Run it from a normal terminal.
Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* | Where-Object { $_.DisplayName -like 'Zoke*' } | ForEach-Object { "installed: $($_.DisplayName) $($_.DisplayVersion)" }
foreach ($d in "$env:APPDATA\Zoke", "$env:APPDATA\Zoke Test", "$env:APPDATA\Zoke Dev", "$env:LOCALAPPDATA\Programs\zoke", "$env:LOCALAPPDATA\Programs\zoke-test", "$env:LOCALAPPDATA\Zoke Installers", "$env:LOCALAPPDATA\zoke-updater", "$env:USERPROFILE\.zoke") { "$(if (Test-Path $d) { 'exists ' } else { 'absent ' }) $d" }
"running: $(@(Get-Process Zoke, 'Zoke Test' -ErrorAction SilentlyContinue).Count)"
