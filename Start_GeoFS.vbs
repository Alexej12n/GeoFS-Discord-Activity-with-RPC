Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
pyScript = scriptDir & "\geofs_discord.py"

WshShell.Run "cmd /c uv run --with pypresence python """ & pyScript & """", 0, False

appShortcut = WshShell.ExpandEnvironmentStrings("%APPDATA%") & "\Microsoft\Windows\Start Menu\Programs\Chrome-Apps\GeoFS.lnk"
If fso.FileExists(appShortcut) Then
    WshShell.Run """" & appShortcut & """", 1, False
Else
    WshShell.Run "https://geo-fs.com", 1, False
End If
