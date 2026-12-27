Add-Type -AssemblyName System.Drawing
$stream = [IO.File]::Create((Join-Path $PWD 'public/skillquest.ico'))
$writer = [IO.BinaryWriter]::new($stream)
$sizes = @(16,24,32,48,64,128,256)
$writer.Write([uint16]0)
$writer.Write([uint16]1)
$writer.Write([uint16]$sizes.Count)
$images = [Collections.Generic.List[byte[]]]::new()
$offset = 6 + 16*$sizes.Count
foreach ($size in $sizes) {
  $bitmap = [Drawing.Bitmap]::new($size,$size)
  $g = [Drawing.Graphics]::FromImage($bitmap)
  $g.SmoothingMode = 'AntiAlias'
  $g.ScaleTransform($size/42,$size/42)
  function Paint-Facet($color,$vertices){
    $brush=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($color))
    $points = for ($i=0;$i -lt $vertices.Count;$i+=2) { [Drawing.PointF]::new($vertices[$i],$vertices[$i+1]) }
    $g.FillPolygon($brush,[Drawing.PointF[]]$points)
    $brush.Dispose()
  }
  Paint-Facet '#603ae3' @(21,1,39,11,39,31,21,41,3,31,3,11)
  Paint-Facet '#8855ff' @(3,11,21,21,21,41,3,31)
  Paint-Facet '#b69aff' @(21,1,39,11,21,21,3,11)
  Paint-Facet '#ffffff' @(24,7,11,23,19,23,17,34,31,17,22,17)
  $ms = [IO.MemoryStream]::new()
  $bitmap.Save($ms,[Drawing.Imaging.ImageFormat]::Png)
  $images.Add($ms.ToArray())
  $writer.Write([byte]($size%256))
  $writer.Write([byte]($size%256))
  $writer.Write([uint16]0)
  $writer.Write([uint16]1)
  $writer.Write([uint16]32)
  $writer.Write([uint32]$ms.Length)
  $writer.Write([uint32]$offset)
  $offset += $ms.Length
  $g.Dispose()
  $ms.Dispose()
  $bitmap.Dispose()
}
foreach ($bytes in $images) { $writer.Write($bytes) }
$writer.Dispose()
