Option Explicit
Dim shell, files, root, command, argument, result
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
root = files.GetParentFolderName(WScript.ScriptFullName)
command = Chr(34) & shell.ExpandEnvironmentStrings("%SystemRoot%") & "\System32\WindowsPowerShell\v1.0\powershell.exe" & Chr(34) & _
  " -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File " & Chr(34) & files.BuildPath(root, "theme-panel.ps1") & Chr(34)
For Each argument In WScript.Arguments
  If argument = "-Settings" Then command = command & " -Settings"
Next
' WScript is a GUI host: no console is allocated for the desktop shortcut.
result = shell.Run(command, 0, True)
WScript.Quit result
