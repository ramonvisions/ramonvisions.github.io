Unicode true
!define N "Panel ramonvisions"
!define V "1.0.0"
Name "${N}"
OutFile "dist/Panel-ramonvisions-1.0.0-instalador.exe"
InstallDir "$LOCALAPPDATA\Programs\${N}"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
BrandingText "ramonvisions"
!include MUI2.nsh
!include LogicLib.nsh
!define MUI_ICON "icono.ico"
!define MUI_UNICON "icono.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${N}.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Abrir ${N}"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Spanish"
VIProductVersion "1.0.0.0"
VIAddVersionKey /LANG=3082 "ProductName" "${N}"
VIAddVersionKey /LANG=3082 "FileDescription" "Instalador de ${N}"
VIAddVersionKey /LANG=3082 "FileVersion" "${V}"
VIAddVersionKey /LANG=3082 "LegalCopyright" "ramonvisions"

!macro Cierra
  ; si está abierta, se cierra antes de tocar archivos
  nsExec::Exec 'taskkill /IM "${N}.exe" /T /F'
  Pop $0
  Sleep 700
!macroend

Section
  !insertmacro Cierra
  RMDir /r "$INSTDIR"
  SetOutPath "$INSTDIR"
  File /r "dist/Panel ramonvisions-win32-x64/*.*"
  WriteUninstaller "$INSTDIR\Desinstalar.exe"
  CreateShortCut "$SMPROGRAMS\${N}.lnk" "$INSTDIR\${N}.exe"
  CreateShortCut "$DESKTOP\${N}.lnk" "$INSTDIR\${N}.exe"
  !define R "Software\Microsoft\Windows\CurrentVersion\Uninstall\PanelRamonvisions"
  WriteRegStr HKCU "${R}" "DisplayName" "${N}"
  WriteRegStr HKCU "${R}" "DisplayVersion" "${V}"
  WriteRegStr HKCU "${R}" "Publisher" "ramonvisions"
  WriteRegStr HKCU "${R}" "DisplayIcon" "$INSTDIR\${N}.exe"
  WriteRegStr HKCU "${R}" "UninstallString" '"$INSTDIR\Desinstalar.exe"'
  WriteRegDWORD HKCU "${R}" "NoModify" 1
  WriteRegDWORD HKCU "${R}" "NoRepair" 1
  WriteRegDWORD HKCU "${R}" "EstimatedSize" 470000
SectionEnd

Section "Uninstall"
  !insertmacro Cierra
  Delete "$DESKTOP\${N}.lnk"
  Delete "$SMPROGRAMS\${N}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\PanelRamonvisions"
  MessageBox MB_YESNO|MB_DEFBUTTON2 "¿Borrar también la copia local de la web y los cambios sin publicar?$\r$\nLa web publicada no se toca." /SD IDNO IDNO fin
  RMDir /r "$LOCALAPPDATA\${N}"
  fin:
SectionEnd
