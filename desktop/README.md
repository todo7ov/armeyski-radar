# Windows приложение

`downloads/ArmyRadar.exe` е настолно приложение за 64-битов Windows с .NET Framework 4.8. Показва мача и статуса от публикувания `data.json`, обновява на минута и отваря сайта с бутон.

Изходният код е в `desktop/Radar.cs`. За компилация използвай C# компилатора от .NET Framework с препратки към System.Windows.Forms, System.Drawing и System.Runtime.Serialization.

Приложението няма цифров подпис. Windows може да покаже предупреждение при стартиране.
