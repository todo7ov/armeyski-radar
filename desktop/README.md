# Windows приложение

Изтегли downloads/ArmyRadar.exe. Приложението показва мача, данните за билети, дневен факт и галерия в собствени прозорци. Обновява се на всеки 15 минути. Връзката към източника на факт е по избор.

Изисква 64-битов Windows с .NET Framework 4.8 и интернет за актуалните данни. Файлът няма цифров подпис.

## Компилиране
```powershell
& 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe' /nologo /target:winexe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Net.Http.dll /reference:System.Web.Extensions.dll /out:ArmyRadar.exe Radar.cs
```
