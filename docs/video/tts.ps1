Add-Type -AssemblyName System.Speech

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$script = Join-Path $root 'script.json'
$outDir = Join-Path $root 'narration'
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }

$json = Get-Content -Raw -Encoding UTF8 $script | ConvertFrom-Json

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice($json.voix)
$synth.Rate = -1
$synth.Volume = 100

foreach ($seg in $json.segments) {
    $path = Join-Path $outDir ($seg.id + '.wav')
    $synth.SetOutputToWaveFile($path)
    $synth.Speak($seg.texte)
    $synth.SetOutputToNull()
    Write-Output ("ok " + $seg.id)
}

$synth.Dispose()
Write-Output "done"
