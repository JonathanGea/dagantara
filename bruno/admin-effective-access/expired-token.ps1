if (-not $env:APP_JWT_SECRET_BASE64) {
    throw 'Set APP_JWT_SECRET_BASE64 for the backend signing key before creating the expired token.'
}

$now = [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
$headerJson = @{ alg = 'HS256'; typ = 'JWT' } | ConvertTo-Json -Compress
$claimsJson = @{
    iss = 'dagantara-backend'
    aud = @('dagantara-api')
    sub = '00000000-0000-0000-0000-000000000001'
    iat = $now - 120
    exp = $now - 60
    jti = 'aa-expired'
    sessionVersion = 0
} | ConvertTo-Json -Compress
$base64Url = {
    param([string]$Value)
    [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($Value)).TrimEnd('=').Replace('+', '-').Replace('/', '_')
}
$content = (& $base64Url $headerJson) + '.' + (& $base64Url $claimsJson)
$key = [Convert]::FromBase64String($env:APP_JWT_SECRET_BASE64)
$hmac = [System.Security.Cryptography.HMACSHA256]::new($key)
try {
    $signature = [Convert]::ToBase64String($hmac.ComputeHash([Text.Encoding]::UTF8.GetBytes($content))).TrimEnd('=').Replace('+', '-').Replace('/', '_')
} finally {
    $hmac.Dispose()
}
$env:AA_EXPIRED_TOKEN = $content + '.' + $signature
