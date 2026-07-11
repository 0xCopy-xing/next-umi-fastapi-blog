$ErrorActionPreference = 'SilentlyContinue'

$Targets = @(
  @{ Name = 'API'; Url = 'http://127.0.0.1:9105/health' },
  @{ Name = 'Front'; Url = 'http://localhost:9102' },
  @{ Name = 'Admin'; Url = 'http://localhost:9180/login' }
)

$Targets | ForEach-Object {
  try {
    $Response = Invoke-WebRequest -Uri $_.Url -UseBasicParsing -Headers @{ Accept = 'text/html' } -TimeoutSec 8
    [pscustomobject]@{
      Name = $_.Name
      Url = $_.Url
      Status = $Response.StatusCode
      Length = $Response.Content.Length
    }
  } catch {
    [pscustomobject]@{
      Name = $_.Name
      Url = $_.Url
      Status = 'ERR'
      Length = $_.Exception.Message
    }
  }
} | Format-Table -AutoSize
