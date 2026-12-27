$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Speech
$s=[System.Speech.Synthesis.SpeechSynthesizer]::new()
$voice=$s.GetInstalledVoices() | Where-Object {$_.Enabled -and $_.VoiceInfo.Culture.Name -eq 'zh-CN'} | Select-Object -First 1
if (!$voice){ throw 'Mandarin voice unavailable. No audio generated.' }
$s.SelectVoice($voice.VoiceInfo.Name)
$s.Rate=-2
Write-Output $s.Voice.Name
$dir=Join-Path $PWD 'public/mandarin'
[IO.Directory]::CreateDirectory($dir) | Out-Null
$lines=Get-Content -Raw -Encoding UTF8 'curriculum/speech.json' | ConvertFrom-Json -AsHashtable
foreach ($line in $lines.GetEnumerator()) {
 $file=Join-Path $dir ($line.Value+'.wav')
 if (Test-Path -LiteralPath $file) {continue}
 $s.SetOutputToWaveFile($file)
 $s.Speak($line.Key)
 $s.SetOutputToNull()
}
$s.Dispose()
Write-Output $lines.Count
