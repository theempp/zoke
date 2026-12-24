# Removes only the throwaway "Zoke Test" app that test/upgrade.cjs installs. Never touches Zoke itself.
Get-Process 'Zoke Test' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 1
$un = "$env:LOCALAPPDATA\Programs\zoke-test\Uninstall Zoke Test.exe"
if (Test-Path $un) { Start-Process $un -ArgumentList '/S','/currentuser' -Wait; Start-Sleep 4 }
foreach ($d in "$env:APPDATA\Zoke Test", "$env:LOCALAPPDATA\Zoke Test Installers", "$env:LOCALAPPDATA\zoke-test-updater", "$env:LOCALAPPDATA\Programs\zoke-test") { if (Test-Path $d) { Remove-Item $d -Recurse -Force } }
Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\* | Where-Object { $_.DisplayName -like 'Zoke Test*' } | ForEach-Object { Remove-Item $_.PSPath -Recurse }
"Zoke Test removed"
