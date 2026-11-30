# Generates scripts\site.ico (brass crosshair on dark olive) used by the desktop shortcut.
Add-Type -AssemblyName System.Drawing
$size = 256
$bmp = New-Object System.Drawing.Bitmap $size, $size
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = "AntiAlias"
$g.Clear([System.Drawing.Color]::Transparent)
$bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 22, 28, 21))
$g.FillEllipse($bg, 8, 8, 240, 240)
$brass = [System.Drawing.Color]::FromArgb(255, 226, 184, 104)
$pen = New-Object System.Drawing.Pen $brass, 14
$g.DrawEllipse($pen, 60, 60, 136, 136)
$g.DrawLine($pen, 128, 30, 128, 92); $g.DrawLine($pen, 128, 164, 128, 226)
$g.DrawLine($pen, 30, 128, 92, 128); $g.DrawLine($pen, 164, 128, 226, 128)
$g.FillEllipse((New-Object System.Drawing.SolidBrush $brass), 116, 116, 24, 24)
$g.Dispose()
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()
$out = New-Object System.IO.MemoryStream
$w = New-Object System.IO.BinaryWriter $out
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]1)          # ICONDIR
$w.Write([Byte]0); $w.Write([Byte]0); $w.Write([Byte]0); $w.Write([Byte]0) # 256x256, no palette
$w.Write([UInt16]1); $w.Write([UInt16]32); $w.Write([UInt32]$png.Length); $w.Write([UInt32]22)
$w.Write($png); $w.Flush()
[System.IO.File]::WriteAllBytes((Join-Path $PSScriptRoot "site.ico"), $out.ToArray())
