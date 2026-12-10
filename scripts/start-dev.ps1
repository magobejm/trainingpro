[CmdletBinding()]
param(
  [int]$TimeoutSeconds = 240
)

$ErrorActionPreference = "Stop"

$repo = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $repo

$runDir = Join-Path $repo ".run"
New-Item -ItemType Directory -Force -Path $runDir | Out-Null

function Read-EnvVar([string]$Name) {
  $candidateFiles = @(
    (Join-Path $repo ".env.local"),
    (Join-Path $repo ".env"),
    (Join-Path $repo "apps/api/.env.local"),
    (Join-Path $repo "apps/api/.env"),
    (Join-Path $repo "prisma/.env")
  )
  foreach ($file in $candidateFiles) {
    if (-not (Test-Path $file)) {
      continue
    }
    foreach ($line in Get-Content $file) {
      $trimmed = $line.Trim()
      if ($trimmed.StartsWith("#") -or -not $trimmed.Contains("=")) {
        continue
      }
      $parts = $trimmed.Split("=", 2)
      if ($parts[0] -eq $Name) {
        return $parts[1]
      }
    }
  }
  return $null
}

function Read-EnvFromFiles([string[]]$Files, [string]$Name) {
  foreach ($file in $Files) {
    if (-not (Test-Path $file)) {
      continue
    }
    foreach ($line in Get-Content $file) {
      $trimmed = $line.Trim()
      if ($trimmed.StartsWith("#") -or -not $trimmed.Contains("=")) {
        continue
      }
      $parts = $trimmed.Split("=", 2)
      if ($parts[0].Trim() -ne $Name) {
        continue
      }
      return $parts[1].Trim().Trim('"').Trim("'")
    }
  }
  return $null
}

function Import-MobilePublicEnv {
  # Expo incrusta EXPO_PUBLIC_* al empaquetar y no pisa variables que ya existan.
  # El proceso se lanza desde la raiz, asi que hay que dejarlas en el entorno
  # antes de abrir la ventana: si faltan, el login del movil sale en blanco.
  $names = @(
    "EXPO_PUBLIC_API_BASE_URL",
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_SUPABASE_ANON_KEY"
  )
  $files = @(
    (Join-Path $repo "apps/mobile/.env.development.local"),
    (Join-Path $repo "apps/mobile/.env.local"),
    (Join-Path $repo "apps/mobile/.env.development"),
    (Join-Path $repo "apps/mobile/.env"),
    (Join-Path $repo ".env.local"),
    (Join-Path $repo ".env")
  )
  foreach ($name in $names) {
    $current = [Environment]::GetEnvironmentVariable($name, "Process")
    if (-not [string]::IsNullOrWhiteSpace($current)) {
      continue
    }
    $value = Read-EnvFromFiles -Files $files -Name $name
    if (-not [string]::IsNullOrWhiteSpace($value)) {
      Set-Item -Path "Env:$name" -Value $value
    }
  }

  $missing = @()
  foreach ($required in @("EXPO_PUBLIC_SUPABASE_URL", "EXPO_PUBLIC_SUPABASE_ANON_KEY")) {
    $current = [Environment]::GetEnvironmentVariable($required, "Process")
    if ([string]::IsNullOrWhiteSpace($current)) {
      $missing += $required
    }
  }
  if ($missing.Count -gt 0) {
    throw "Faltan $($missing -join ', '). Sin ellas el login del movil sale en blanco. Definelas en apps/mobile/.env.local o en el .env de la raiz."
  }
  if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable("EXPO_PUBLIC_API_BASE_URL", "Process"))) {
    Set-Item -Path "Env:EXPO_PUBLIC_API_BASE_URL" -Value "http://localhost:8080"
  }
  Write-Output "Mobile public env ready for the child process."
}

function Parse-DatabaseTarget([string]$DatabaseUrl) {
  try {
    $uri = [System.Uri]::new($DatabaseUrl)
    return @{
      Host = $uri.Host
      Port = $uri.Port
    }
  } catch {
    return $null
  }
}

function Test-TcpPort([string]$TargetHost, [int]$Port, [int]$TimeoutMs = 1200) {
  $client = [System.Net.Sockets.TcpClient]::new()
  try {
    $ar = $client.BeginConnect($TargetHost, $Port, $null, $null)
    if (-not $ar.AsyncWaitHandle.WaitOne($TimeoutMs)) {
      return $false
    }
    $client.EndConnect($ar)
    return $true
  } catch {
    return $false
  } finally {
    $client.Dispose()
  }
}

function Stop-PortListeners([int]$Port) {
  $pids = @()
  try {
    $tcp = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction Stop
    if ($tcp) {
      $pids = $tcp | Select-Object -ExpandProperty OwningProcess -Unique
    }
  } catch {
    $lines = netstat -ano -p tcp | Select-String ":$Port\s+.*LISTENING\s+(\d+)$"
    foreach ($line in $lines) {
      if ($line.Matches.Count -gt 0) {
        $pids += [int]$line.Matches[0].Groups[1].Value
      }
    }
    $pids = $pids | Sort-Object -Unique
  }
  if (-not $pids -or $pids.Count -eq 0) {
    return
  }
  foreach ($procId in $pids) {
    try {
      if ($procId -ne $PID) {
        Stop-Process -Id $procId -Force -ErrorAction Stop
        Wait-Process -Id $procId -Timeout 4 -ErrorAction SilentlyContinue
        Write-Output "Stopped stale process on port ${Port}: PID $procId"
      }
    } catch {
      Write-Warning "Could not stop PID $procId on port ${Port}: $($_.Exception.Message)"
    }
  }
}

function Wait-HttpReady([string]$Name, [string]$Url, [int]$TimeoutSec) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  $nextPing = Get-Date
  while ((Get-Date) -lt $deadline) {
    if ((Get-Date) -ge $nextPing) {
      Write-Host "Waiting for $Name on $Url..."
      $nextPing = (Get-Date).AddSeconds(10)
    }
    try {
      $response = Invoke-WebRequest -UseBasicParsing -Uri $Url -TimeoutSec 2
      if ($response.StatusCode -ge 200 -and $response.StatusCode -lt 500) {
        Write-Host "$Name ready ($($response.StatusCode)): $Url"
        return $true
      }
    } catch {
      Start-Sleep -Milliseconds 800
      continue
    }
    Start-Sleep -Milliseconds 800
  }
  return $false
}

function Start-DevService([string]$Name, [string]$Command, [string]$ReadyUrl = "", [int]$ReadyPort = 0) {
  $command = "cd /d `"$repo`" && $Command"
  Write-Host "$Name launching..."
  $proc = Start-Process cmd.exe -ArgumentList "/k", $command -PassThru
  Write-Host "$Name launched (PID $($proc.Id))"

  $ok = $false
  if ($ReadyUrl) {
    $ok = Wait-HttpReady -Name $Name -Url $ReadyUrl -TimeoutSec $TimeoutSeconds
  } elseif ($ReadyPort -gt 0) {
    Write-Host "Waiting for $Name on port $ReadyPort..."
    $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
    while ((Get-Date) -lt $deadline) {
      if (Test-PortListening -Port $ReadyPort) {
        Write-Host "$Name ready (port $ReadyPort)"
        $ok = $true
        break
      }
      Start-Sleep -Milliseconds 800
    }
  }

  return @{ Ok = $ok; Process = $proc }
}

function Test-PortListening([int]$Port) {
  $line = netstat -ano -p tcp | Select-String ":$Port\s+.*LISTENING\s+(\d+)$" | Select-Object -First 1
  return [bool]$line
}

function Wait-TcpReady([string]$TargetHost, [int]$Port, [int]$TimeoutSec = 45) {
  $deadline = (Get-Date).AddSeconds($TimeoutSec)
  while ((Get-Date) -lt $deadline) {
    if (Test-TcpPort -TargetHost $TargetHost -Port $Port) {
      return $true
    }
    Start-Sleep -Milliseconds 800
  }
  return $false
}

function Start-DatabaseStackIfPossible([hashtable]$Target) {
  if (-not $Target) {
    return $false
  }

  $localHosts = @("127.0.0.1", "localhost", "::1")
  if ($Target.Host -notin $localHosts) {
    return $false
  }

  if ($Target.Port -eq 54322) {
    $supabaseCmd = Get-Command supabase -ErrorAction SilentlyContinue
    $npxCmd = Get-Command npx -ErrorAction SilentlyContinue
    if (-not $supabaseCmd -and -not $npxCmd) {
      throw "No se encontro ni supabase CLI ni npx. Instala Node.js (con npx) o Supabase CLI."
    }

    $useNpx = -not [bool]$supabaseCmd
    function Invoke-Supabase([string]$Action) {
      if ($useNpx) {
        & npx supabase@latest $Action
      } else {
        & supabase $Action
      }
    }

    if ($useNpx) {
      Write-Output "Database unreachable at $($Target.Host):$($Target.Port). Attempting: npx supabase@latest start"
    } else {
      Write-Output "Database unreachable at $($Target.Host):$($Target.Port). Attempting: supabase start"
    }
    Invoke-Supabase -Action "start"

    if ($LASTEXITCODE -ne 0) {
      Write-Warning "Supabase start failed. Trying automatic recovery: stop + start."
      Invoke-Supabase -Action "stop"
      Invoke-Supabase -Action "start"
      if ($LASTEXITCODE -ne 0) {
        throw "No se pudo arrancar Supabase. Verifica Docker Desktop (Engine running) y ejecuta manualmente: npx supabase@latest start --debug"
      }
    }

    return $true
  }

  return $false
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "  ADVERTENCIA — Base de datos local" -ForegroundColor Yellow
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host "  NUNCA ejecutes estos comandos (borran todos los datos):" -ForegroundColor Red
Write-Host "    prisma migrate reset" -ForegroundColor Red
Write-Host "    prisma migrate dev" -ForegroundColor Red
Write-Host "    supabase db reset" -ForegroundColor Red
Write-Host "    pnpm db:ci:reset   (solo el Postgres de Compose, y exige CONFIRM_DB_RESET)" -ForegroundColor Red
Write-Host ""
Write-Host "  Para aplicar migraciones usa siempre:" -ForegroundColor Green
Write-Host "    pnpm --filter @trainerpro/api db:migrate:deploy" -ForegroundColor Green
Write-Host ""
Write-Host "  Si la BD queda vacia, restaura con:" -ForegroundColor Cyan
Write-Host "    pnpm --filter @trainerpro/api db:seed" -ForegroundColor Cyan
Write-Host "    pnpm --filter @trainerpro/api db:seed:dev" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Yellow
Write-Host ""

Write-Output "Preparing clean start for API/Web/Mobile..."

$dbUrl = $env:DATABASE_URL
if (-not $dbUrl) {
  $dbUrl = Read-EnvVar -Name "DATABASE_URL"
}
if ($dbUrl) {
  $target = Parse-DatabaseTarget -DatabaseUrl $dbUrl
  if ($target -and -not (Test-TcpPort -TargetHost $target.Host -Port $target.Port)) {
    $started = Start-DatabaseStackIfPossible -Target $target
    if ($started) {
      if (-not (Wait-TcpReady -TargetHost $target.Host -Port $target.Port -TimeoutSec 60)) {
        throw "Database still unreachable at $($target.Host):$($target.Port) after auto-start."
      }
    } else {
      throw "Database is unreachable at $($target.Host):$($target.Port). Start your local DB/Supabase stack first."
    }
  }
}

Write-Output "Cleaning known dev ports..."
Stop-PortListeners -Port 8080
Stop-PortListeners -Port 5173
Stop-PortListeners -Port 19006
Write-Output "Ports cleaned. Launching services..."

$api = Start-DevService -Name "API" -Command 'pnpm.cmd --filter @trainerpro/api build && pnpm.cmd --filter @trainerpro/api start' -ReadyUrl "http://localhost:8080/health"
$web = Start-DevService -Name "WEB" -Command 'pnpm.cmd --filter @trainerpro/web dev' -ReadyPort 5173
Import-MobilePublicEnv
$mobile = Start-DevService -Name "MOBILE" -Command 'pnpm.cmd --filter @trainerpro/mobile dev' -ReadyPort 19006

if (-not $api.Ok -or -not $web.Ok -or -not $mobile.Ok) {
  if ((Test-PortListening -Port 8080) -and (Test-PortListening -Port 5173) -and (Test-PortListening -Port 19006)) {
    Write-Warning "Readiness timeout reached, but ports 8080, 5173 and 19006 are listening. Continuing."
    exit 0
  }
  Write-Output ""
  throw "Start failed. Check the opened API/WEB/MOBILE terminals."
}

Write-Output ""
Write-Output "All services ready."
Write-Output "API: http://localhost:8080/health"
Write-Output "WEB: http://localhost:5173"
Write-Output "MOBILE: http://localhost:19006"
Write-Output "Logs: $runDir"
