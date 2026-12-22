# Windows приложение

Изтегли downloads/ArmyRadarSetup.exe и избери „Инсталирай“. От менюто Старт отвори „Армейски джаджи“. Можеш да отвориш няколко прозореца и да избереш мач, дневен факт или снимка. Позициите и режимите се запазват. Това са самостоятелни прозорци на работния плот. Преносимата версия е downloads/ArmyRadar.exe.

Изисква Windows с .NET Framework 4.8 и интернет за актуалните данни. Файловете нямат цифров подпис.

## Компилиране
```powershell
& 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe' /nologo /target:winexe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Net.Http.dll /reference:System.Web.Extensions.dll /out:ArmyRadar.exe Radar.cs Widgets.cs
& 'C:\\Windows\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe' /nologo /target:winexe /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:Microsoft.CSharp.dll /resource:ArmyRadar.exe,ArmyRadar.exe /out:ArmyRadarSetup.exe Setup.cs
```
