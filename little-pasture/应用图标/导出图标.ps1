param([string]$Folder=$PSScriptRoot)
# Build a shell icon, including a dedicated tiny notification-area drawing.
# It writes a transparent 32 bit ICO and a separate small application mark.
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$master=Join-Path $Folder '小牧场-图标原稿.png'
$source=[System.Drawing.Bitmap]::new($master)
$all=[ordered]@{}
# Native notification-area glyph drawn on its own 16-unit grid. The large
# app icon remains the transparent studio original. For very small system
# sizes the whites of the eyes and the nose need to occupy whole pixels.
function New-PastureTrayGlyph([int]$Side){
    $bitmap=[Drawing.Bitmap]::new(256,256,[Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g=[Drawing.Graphics]::FromImage($bitmap)
    $g.SmoothingMode=[Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.ScaleTransform(16,16)
    function Get-IconColour([string]$Hex){[Drawing.ColorTranslator]::FromHtml('#'+$Hex)}
    function Paint-IconOval([string]$Hex,[double]$X,[double]$Y,[double]$W,[double]$H,[double]$A=0){
        $brush=[Drawing.SolidBrush]::new((Get-IconColour $Hex))
        $transform=$g.Save()
        $g.TranslateTransform($X,$Y)
        $g.RotateTransform($A)
        $g.FillEllipse($brush,[single](-$W*.5),[single](-$H*.5),[single]$W,[single]$H)
        $g.Restore($transform)
        $brush.Dispose()
    }
    function Paint-IconCurve([string]$Hex,[double]$Width,[single[]]$Points){
        $pen=[Drawing.Pen]::new((Get-IconColour $Hex),$Width)
        $pen.StartCap=$pen.EndCap=[Drawing.Drawing2D.LineCap]::Round
        $g.DrawBezier($pen,$Points[0],$Points[1],$Points[2],$Points[3],$Points[4],$Points[5],$Points[6],$Points[7])
        $pen.Dispose()
    }
    try{
        $tile=[Drawing.Drawing2D.GraphicsPath]::new()
        $tile.AddBezier(8,.14,14.65,.14,15.86,1.35,15.86,8)
        $tile.AddBezier(15.86,8,15.86,14.65,14.65,15.86,8,15.86)
        $tile.AddBezier(8,15.86,1.35,15.86,.14,14.65,.14,8)
        $tile.AddBezier(.14,8,.14,1.35,1.35,.14,8,.14)
        $tile.CloseFigure()
        $fill=[Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Rectangle]::new(0,0,16,16),(Get-IconColour '35e7c9'),(Get-IconColour '007274'),67)
        $g.FillPath($fill,$tile)
        $fill.Dispose()
        $tile.Dispose()
        Paint-IconOval '047778' 8 10.2 13 10.9
        Paint-IconOval 'd7edeb' 8 9.8 12.96 10.8
        Paint-IconOval 'ffffff' 8 9.12 12.4 10.6
        foreach($sign in @(-1,1)){
            Paint-IconOval 'ffffff' (8+$sign*3.9) 7.63 5.25 5.75
            Paint-IconOval 'ffffff' (8+$sign*4.27) 10.13 5.8 5.2
            Paint-IconOval 'fffefa' (8+$sign*3.23) 12.24 5.22 4.3
            Paint-IconOval '333032' (8+$sign*4.25) 8.38 4.19 2.20 ($sign*38)
        }
        Paint-IconOval '292628' 8 10.27 7.86 6.91
        Paint-IconOval 'ffffff' 8 5.75 6.45 4.91
        Paint-IconOval 'ffffff' 6.18 6.38 3.62 2.94
        Paint-IconOval 'ffffff' 9.82 6.38 3.62 2.94
        Paint-IconCurve '63880e' .68 @(7.86,4.58,7.92,3.4,8.13,3.07,9.25,2.1)
        Paint-IconOval '64aa10' 9.84 2.06 3.74 1.94 -36
        Paint-IconOval 'bbed32' 9.7 1.76 3.46 1.45 -36
        Paint-IconOval '5da316' 6.94 2.4 3.14 1.70 35
        Paint-IconOval 'c4f440' 6.76 2.12 2.87 1.31 35
        foreach ($sign in @(-1,1)){
            $radius=if($Side -eq 16){1.36}elseif($Side -ge 24){1.96}else{1.53}
            $gap=if($Side -eq 20){1.98}elseif($Side -eq 24){1.67}elseif($Side -eq 32){1.78}else{1.5}
            $p=8+$sign*$gap
            Paint-IconOval 'ffffff' $p 10.37 $radius $radius
            if($Side -ge 24){Paint-IconOval '292628' $p 10.37 .89 .89}
        }
        Paint-IconOval 'ffb7ac' 8 11.86 1.30 .88
        if($Side -ge 24){Paint-IconCurve 'f7c9ba' .26 @(7.44,12.63,7.94,12.69,7.99,11.97,8.51,12.63)}
    }finally{$g.Dispose()}
    return $bitmap
}

$export=Join-Path (Split-Path -Parent $Folder) '桌面端/小牧场.ico'
try{
  foreach($n in @(1024,256,128,96,80,64,48,40,32,24,20,16)){
    $target=[System.Drawing.Bitmap]::new($n,$n,[System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $glyph=if($n -le 32){New-PastureTrayGlyph $n}else{$source}
    $g=[System.Drawing.Graphics]::FromImage($target)
    try{
      $g.PixelOffsetMode=[System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.CompositingQuality=[System.Drawing.Drawing2D.CompositingQuality]::HighQuality
      $g.InterpolationMode=[System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($glyph,[Drawing.Rectangle]::new(0,0,$n,$n),0,0,$glyph.Width,$glyph.Height,[Drawing.GraphicsUnit]::Pixel)
    }finally{$g.Dispose();if($n -le 32){$glyph.Dispose()}}
    $buf=[IO.MemoryStream]::new()
    $w=[IO.BinaryWriter]::new($buf)
    try{
      if ($n -in @(1024,256,128,64,32,24,20,16)) {
        $target.Save((Join-Path $Folder ('小牧场-'+$n+'.png')),[Drawing.Imaging.ImageFormat]::Png)
      }
      if ($n -ge 128) {
        $target.Save($buf,[Drawing.Imaging.ImageFormat]::Png)
      }else{
        # BGRA DIB and padded 1-bit compatibility mask, rows bottom up.
        $w.Write([int]40);$w.Write([int]$n);$w.Write([int](2*$n));$w.Write([uint16]1);$w.Write([uint16]32)
        $w.Write([int]0);$w.Write([int](4*$n*$n));$w.Write([long]0);$w.Write([long]0)
        $stride=[int]([math]::Ceiling($n/32)*4)
        $mask=[byte[]]::new($stride*$n)
        for($i=0;$i -lt $n;$i++){
          for($x=0;$x -lt $n;$x++){
            $c=$target.GetPixel($x,$n-1-$i)
            $w.Write([int]$c.ToArgb())
            if($c.A -le 2){$q=$i*$stride+($x -shr 3);$mask[$q]=$mask[$q] -bor (128 -shr ($x%8))}
          }
        }
        $w.Write($mask)
      }
      $w.Flush()
      if($n -le 256){$all.Add([string]$n,$buf.ToArray())}
    }finally{$w.Dispose();$target.Dispose()}
  }
}finally{$source.Dispose()}
$file=[IO.File]::Create($export);$w=[IO.BinaryWriter]::new($file)
try{
  $w.Write([uint16]0);$w.Write([uint16]1);$w.Write([uint16]$all.Count)
  $offset=6+16*$all.Count
  foreach($key in $all.Keys){
    $dim=[byte]([int]$key%256)
    $w.Write($dim);$w.Write($dim);$w.Write([uint16]0);$w.Write([uint16]1);$w.Write([uint16]32)
    $w.Write([int]$all[$key].Length);$w.Write([int]$offset);$offset+=$all[$key].Length
  }
  foreach($bytes in $all.Values){$w.Write([byte[]]$bytes)}
}finally{$w.Dispose()}
Write-Output ('Created '+$export+' with '+$all.Count+' raster sizes.')
