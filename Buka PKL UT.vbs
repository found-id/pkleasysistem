' Menyalakan PKL UT di laptop lalu membukanya di browser. Aman diklik berkali-kali.
Dim fs, sh, akar, php, f
Set fs = CreateObject("Scripting.FileSystemObject") : Set sh = CreateObject("WScript.Shell")
akar = fs.GetParentFolderName(WScript.ScriptFullName) : php = "php"
f = fs.GetAbsolutePathName(akar & "\..\..\..\bin\php")
If fs.FolderExists(f) Then
  For Each d In fs.GetFolder(f).SubFolders
    If fs.FileExists(d.Path & "\php.exe") Then php = d.Path & "\php.exe"
  Next
End If
sh.CurrentDirectory = akar
sh.Run """" & php & """ -S localhost:8123 -t public public/index.php", 0, False
WScript.Sleep 700
sh.Run "http://localhost:8123/beranda"
