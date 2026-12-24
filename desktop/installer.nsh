; Keeps a copy of each installer, so a version that won't start can be undone without the internet.
!macro customInstall
  CreateDirectory "$LOCALAPPDATA\${PRODUCT_NAME} Installers"
  CopyFiles /SILENT "$EXEPATH" "$LOCALAPPDATA\${PRODUCT_NAME} Installers\Zoke-Setup-${VERSION}.exe"
  ${ifNot} ${isUpdated}
    MessageBox MB_YESNO|MB_ICONQUESTION "Add a ${PRODUCT_NAME} shortcut to the desktop?" /SD IDNO IDNO noShortcut
      CreateShortCut "$DESKTOP\${PRODUCT_NAME}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
      WinShell::SetLnkAUMI "$DESKTOP\${PRODUCT_NAME}.lnk" "${APP_ID}"
    noShortcut:
  ${endIf}
!macroend
!macro customUnInstall
  ${ifNot} ${isUpdated}
    Delete "$DESKTOP\${PRODUCT_NAME}.lnk"
    RMDir /r "$LOCALAPPDATA\${PRODUCT_NAME} Installers"
  ${endIf}
!macroend
