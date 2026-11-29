# Publica un APK de producción y actualiza la landing.
# Crea o sustituye la release latest en magobejm/trainerpro-releases (asset trainerpro.apk),
# guarda LANDING_APK_VERSION y LANDING_APK_SIZE en el repo de la app, recompila la landing
# y la despliega en Firebase Hosting sin tocar la web del entrenador.
#
# Uso, desde la raíz del repo:
#   powershell -File scripts\publish-landing-apk.ps1
#   powershell -File scripts\publish-landing-apk.ps1 -Apk output\mi-prod.apk -Version 1.3.2
#   powershell -File scripts\publish-landing-apk.ps1 -SkipDeploy

[CmdletBinding()]
param(
  [string]$Apk = "",
  [string]$Version = "",
  [string]$Size = "",
  [string]$ReleasesRepo = "magobejm/trainerpro-releases",
  [string]$AppRepo = "magobejm/trainingpro",
  [string]$FirebaseProject = "trainerpro-prod",
  [switch]$SkipDeploy
)

$ErrorActionPreference = "Stop"
if (Get-Variable -Name PSNativeCommandUseErrorActionPreference -ErrorAction SilentlyContinue) {
  $PSNativeCommandUseErrorActionPreference = $false
}
$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $repoRoot

function Get-GitHubToken {
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo.FileName = "git"
  $process.StartInfo.Arguments = "credential fill"
  $process.StartInfo.UseShellExecute = $false
  $process.StartInfo.RedirectStandardInput = $true
  $process.StartInfo.RedirectStandardOutput = $true
  $process.StartInfo.RedirectStandardError = $true
  $process.StartInfo.CreateNoWindow = $true
  [void]$process.Start()
  $bytes = [System.Text.Encoding]::ASCII.GetBytes("protocol=https`nhost=github.com`n`n")
  $process.StandardInput.BaseStream.Write($bytes, 0, $bytes.Length)
  $process.StandardInput.Close()
  $output = $process.StandardOutput.ReadToEnd()
  $process.WaitForExit()
  $line = $output -split "`n" | Where-Object { $_.TrimEnd("`r") -like "password=*" } | Select-Object -First 1
  if (-not $line) {
    throw "Git no tiene una sesión de GitHub. Entra con git y vuelve a lanzar el script."
  }
  return $line.TrimEnd("`r").Substring(9)
}

function Format-ApkSize([long]$Bytes) {
  $mb = [math]::Round($Bytes / 1MB, 1)
  $text = [string]::Format([System.Globalization.CultureInfo]::InvariantCulture, "{0:0.#}", $mb)
  return "$text MB"
}

function Invoke-GitHub {
  param(
    [string]$Method,
    [string]$Uri,
    [string]$Body,
    [string]$InFile,
    [string]$ContentType = "application/json"
  )
  $params = @{
    Method = $Method
    Uri = $Uri
    Headers = $script:GitHubHeaders
    TimeoutSec = 300
  }
  if ($Body) {
    $params.Body = $Body
    $params.ContentType = "application/json"
  }
  if ($InFile) {
    $params.InFile = $InFile
    $params.ContentType = $ContentType
  }
  return Invoke-RestMethod @params
}

if (-not $Version) {
  $appJson = Get-Content (Join-Path $repoRoot "apps\mobile\app.json") -Raw | ConvertFrom-Json
  $Version = $appJson.expo.version
}
if (-not $Version) {
  throw "No se pudo leer la versión. Pásala con -Version."
}

if (-not $Apk) {
  $candidate = Get-ChildItem (Join-Path $repoRoot "output") -Filter "trainerpro-*-prod.apk" -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notmatch "debugsign" } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
  if (-not $candidate) {
    throw "No hay un APK de producción en output\. Pásalo con -Apk."
  }
  $Apk = $candidate.FullName
} elseif (-not [System.IO.Path]::IsPathRooted($Apk)) {
  $Apk = Join-Path $repoRoot $Apk
}
if (-not (Test-Path -LiteralPath $Apk)) {
  throw "No existe el APK: $Apk"
}
$Apk = (Resolve-Path -LiteralPath $Apk).Path

if (-not $Size) {
  $Size = Format-ApkSize (Get-Item -LiteralPath $Apk).Length
}

$token = Get-GitHubToken
$script:GitHubHeaders = @{
  Authorization = "Bearer $token"
  Accept = "application/vnd.github+json"
  "User-Agent" = "trainerpro-publish-landing-apk"
  "X-GitHub-Api-Version" = "2022-11-28"
}
$token = $null

$tag = "v$Version"
$apkUrl = "https://github.com/$ReleasesRepo/releases/latest/download/trainerpro.apk"
Write-Host "APK: $Apk"
Write-Host "Release: $ReleasesRepo $tag ($Size)"

$release = $null
try {
  $release = Invoke-GitHub -Method Get -Uri "https://api.github.com/repos/$ReleasesRepo/releases/tags/$tag"
} catch {
  $status = $_.Exception.Response.StatusCode.value__
  if ($status -ne 404) { throw }
}

$releaseBody = @{
  tag_name = $tag
  name = "TrainerPro $Version"
  body = "APK de Android de TrainerPro $Version."
  draft = $false
  prerelease = $false
  make_latest = "true"
} | ConvertTo-Json

function Initialize-ReleasesRepo {
  $readme = "# TrainerPro releases`n`nDescargas publicas del APK de Android. El archivo estable es ``trainerpro.apk`` en la release mas reciente.`n"
  $payload = @{
    message = "Inicializa el repositorio de descargas."
    content = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($readme))
  } | ConvertTo-Json
  Invoke-GitHub -Method Put -Uri "https://api.github.com/repos/$ReleasesRepo/contents/README.md" -Body $payload | Out-Null
}

if ($release) {
  $release = Invoke-GitHub -Method Patch -Uri "https://api.github.com/repos/$ReleasesRepo/releases/$($release.id)" -Body $releaseBody
  foreach ($asset in @($release.assets)) {
    if ($asset.name -eq "trainerpro.apk") {
      Invoke-GitHub -Method Delete -Uri "https://api.github.com/repos/$ReleasesRepo/releases/assets/$($asset.id)" | Out-Null
    }
  }
} else {
  try {
    $release = Invoke-GitHub -Method Post -Uri "https://api.github.com/repos/$ReleasesRepo/releases" -Body $releaseBody
  } catch {
    if ($_.ErrorDetails.Message -notmatch "Repository is empty") { throw }
    Write-Host "El repositorio de descargas estaba vacío. Creo el primer commit."
    Initialize-ReleasesRepo
    $release = Invoke-GitHub -Method Post -Uri "https://api.github.com/repos/$ReleasesRepo/releases" -Body $releaseBody
  }
}

$uploadUri = "https://uploads.github.com/repos/$ReleasesRepo/releases/$($release.id)/assets?name=trainerpro.apk"
Write-Host "Subiendo trainerpro.apk..."
Invoke-GitHub -Method Post -Uri $uploadUri -InFile $Apk -ContentType "application/vnd.android.package-archive" | Out-Null
Write-Host "Release publicada: $apkUrl"

foreach ($variable in @(
  @{ Name = "LANDING_APK_VERSION"; Value = $Version },
  @{ Name = "LANDING_APK_SIZE"; Value = $Size }
)) {
  $payload = @{ name = $variable.Name; value = $variable.Value } | ConvertTo-Json
  $variableUri = "https://api.github.com/repos/$AppRepo/actions/variables/$($variable.Name)"
  try {
    Invoke-GitHub -Method Patch -Uri $variableUri -Body $payload | Out-Null
  } catch {
    $status = $_.Exception.Response.StatusCode.value__
    if ($status -ne 404) { throw }
    Invoke-GitHub -Method Post -Uri "https://api.github.com/repos/$AppRepo/actions/variables" -Body $payload | Out-Null
  }
  Write-Host "$($variable.Name)=$($variable.Value)"
}

if ($SkipDeploy) {
  Write-Host "Landing sin desplegar (-SkipDeploy)."
  exit 0
}

$env:VITE_APK_VERSION = $Version
$env:VITE_APK_SIZE = $Size
$env:VITE_APK_URL = $apkUrl
Write-Host "Compilando la landing..."
pnpm --filter @trainerpro/landing build
if ($LASTEXITCODE -ne 0) { throw "La compilación de la landing falló." }
Write-Host "Desplegando hosting:landing..."
pnpm dlx firebase-tools deploy --only hosting:landing --project $FirebaseProject
if ($LASTEXITCODE -ne 0) { throw "El despliegue de la landing falló." }
Write-Host "Landing actualizada: https://trainerpro-landing.web.app"
