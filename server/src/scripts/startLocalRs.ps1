param(
  [int]$Port = 27018,
  [string]$ReplSet = "rs0"
)

$ErrorActionPreference = "Stop"

function Test-MongoPing {
  param([string]$MongoshExe, [int]$TargetPort)
  $prev = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $MongoshExe --quiet --port $TargetPort --eval "db.runCommand({ ping: 1 }).ok" 2>$null | Out-Null
    return ($LASTEXITCODE -eq 0)
  } catch {
    return $false
  } finally {
    $ErrorActionPreference = $prev
  }
}

$mongodCmd = Get-Command mongod -ErrorAction SilentlyContinue
$mongodPath = if ($mongodCmd) { $mongodCmd.Source } else { "C:\Program Files\MongoDB\Server\8.0\bin\mongod.exe" }
if (-not (Test-Path $mongodPath)) {
  throw "mongod.exe not found. Install MongoDB 8.0 or add mongod to PATH."
}

$mongoshCmd = Get-Command mongosh -ErrorAction SilentlyContinue
$mongoshPath = if ($mongoshCmd) { $mongoshCmd.Source } else { "$env:LOCALAPPDATA\Programs\mongosh\mongosh.exe" }
if (-not (Test-Path $mongoshPath)) {
  throw "mongosh.exe not found. Install mongosh or add it to PATH."
}

$serverRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$dbPath = Join-Path $serverRoot ".local-mongo-rs0"
$logPath = Join-Path $dbPath "mongod.log"
New-Item -ItemType Directory -Force -Path $dbPath | Out-Null

# Check if already listening on $Port
$alreadyUp = Test-MongoPing -MongoshExe $mongoshPath -TargetPort $Port

if (-not $alreadyUp) {
  Write-Host "Starting local MongoDB replica set '$ReplSet' on 127.0.0.1:$Port (data: $dbPath)..."
  $mongoArgs = @(
    "--replSet", $ReplSet,
    "--port", "$Port",
    "--dbpath", "`"$dbPath`"",
    "--bind_ip", "127.0.0.1",
    "--logpath", "`"$logPath`"",
    "--logappend"
  )
  Start-Process -FilePath $mongodPath -ArgumentList $mongoArgs -WindowStyle Hidden | Out-Null

  $ready = $false
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 500
    if (Test-MongoPing -MongoshExe $mongoshPath -TargetPort $Port) {
      $ready = $true
      break
    }
  }
  if (-not $ready) {
    throw "MongoDB failed to start on port $Port. Check $logPath"
  }
} else {
  Write-Host "MongoDB is already listening on 127.0.0.1:$Port."
}

# Check replica set status and initiate only if needed
$prev = $ErrorActionPreference
$ErrorActionPreference = "Continue"
$hello = & $mongoshPath --quiet --port $Port --eval "JSON.stringify(db.hello())" 2>$null | Out-String
$ErrorActionPreference = $prev

if ($hello -notmatch "`"setName`"") {
  Write-Host "Initializing replica set '$ReplSet'..."
  $prev = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  & $mongoshPath --quiet --port $Port --eval "rs.initiate({_id:'$ReplSet',members:[{_id:0,host:'127.0.0.1:$Port'}]})" | Out-Null
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 500
    $primaryCheck = & $mongoshPath --quiet --port $Port --eval "db.hello().isWritablePrimary" 2>$null
    if ($primaryCheck -match "true") { break }
  }
  $ErrorActionPreference = $prev
}

Write-Host "Replica set ready at: mongodb://127.0.0.1:$Port/bloom_pharmacy?replicaSet=$ReplSet"
