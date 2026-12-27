Unicode True
Name "SkillQuest 4.0"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\SkillQuest 4"
!ifdef SQ_TEST
  OutFile "..\test-output\Setup-test.exe"
!else
  OutFile "..\release-v4\SkillQuest-4.0-Setup.exe"
!endif
Icon "..\public\skillquest.ico"
UninstallIcon "..\public\skillquest.ico"
VIProductVersion "4.0.0.0"
VIAddVersionKey "ProductName" "SkillQuest"
VIAddVersionKey "FileVersion" "4.0.0"
VIAddVersionKey "FileDescription" "SkillQuest 4.0 Setup"
VIAddVersionKey "LegalCopyright" "SkillQuest"
!ifdef SQ_TEST
SetCompress off
!else
SetCompressor zlib
!endif
Page components
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles
ComponentText "Close SkillQuest before installing. Setup installs for your account and keeps your learning history."
Section "SkillQuest 4.0 and Start menu shortcut"
 SectionIn RO
 SetOutPath "$INSTDIR"
 File /r "..\release-v4\SkillQuest-win32-x64\*.*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 !ifndef SQ_TEST
 CreateShortcut "$SMPROGRAMS\SkillQuest 4.lnk" "$INSTDIR\SkillQuest.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SkillQuest4" "DisplayName" "SkillQuest 4.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SkillQuest4" "DisplayVersion" "4.0.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SkillQuest4" "DisplayIcon" "$INSTDIR\SkillQuest.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SkillQuest4" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 !endif
SectionEnd
Section /o "Desktop shortcut"
 !ifndef SQ_TEST
 CreateShortcut "$DESKTOP\SkillQuest 4.lnk" "$INSTDIR\SkillQuest.exe"
 !endif
SectionEnd
Section "Uninstall"
 IfFileExists "$INSTDIR\resources\app.asar" +2
 Abort
 IfFileExists "$INSTDIR\SkillQuest.exe" +2
 Abort
 !include "remove4.nsh"
 !ifndef SQ_TEST
 Delete "$SMPROGRAMS\SkillQuest 4.lnk"
 Delete "$DESKTOP\SkillQuest 4.lnk"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SkillQuest4"
 !endif
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
