; Ensure ALL Desktop and Start Menu shortcuts ALWAYS use our unified red Adobe Theme Studio icon
!macro customInstall
  CreateShortCut "$DESKTOP\Adobe Theme Studio.lnk" "$INSTDIR\Adobe Theme Studio.exe" "" "$INSTDIR\resources\assets\icons\app.ico" 0
  CreateShortCut "$SMPROGRAMS\Adobe Theme Studio.lnk" "$INSTDIR\Adobe Theme Studio.exe" "" "$INSTDIR\resources\assets\icons\app.ico" 0
  CreateDirectory "$SMPROGRAMS\Adobe Theme Studio"
  CreateShortCut "$SMPROGRAMS\Adobe Theme Studio\Adobe Theme Studio.lnk" "$INSTDIR\Adobe Theme Studio.exe" "" "$INSTDIR\resources\assets\icons\app.ico" 0
  ExecWait 'ie4uinit.exe -show'
!macroend

!macro customUnInstall
  Delete "$DESKTOP\Adobe Theme Studio.lnk"
  Delete "$SMPROGRAMS\Adobe Theme Studio.lnk"
  Delete "$SMPROGRAMS\Adobe Theme Studio\Adobe Theme Studio.lnk"
  RMDir "$SMPROGRAMS\Adobe Theme Studio"
!macroend
