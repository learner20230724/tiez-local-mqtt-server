Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")

scriptPath = WScript.ScriptFullName
currentDir = fso.GetParentFolderName(scriptPath)
WshShell.CurrentDirectory = currentDir

If Not fso.FolderExists(currentDir & "\node_modules") Then
    result = MsgBox("Dependencies not found. Install now?" & vbCrLf & vbCrLf & _
            "Click Yes to install (a window will show progress)." & vbCrLf & _
            "Click No to exit.", vbYesNo + vbQuestion, "TieZ MQTT Server")
    If result = vbNo Then
        WScript.Quit
    End If
    ' Show window for npm install so user can see progress
    WshShell.Run "cmd /c npm install", 1, True
    If Not fso.FolderExists(currentDir & "\node_modules") Then
        MsgBox "Install failed. Please run start.bat manually.", vbCritical, "TieZ MQTT Server"
        WScript.Quit
    End If
End If

' Run server in hidden window
WshShell.Run "node index.js", 0, False