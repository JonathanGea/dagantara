param()

$ErrorActionPreference = 'Stop'
if (-not $env:CART_FIXTURE_PASSWORD) {
    throw 'Set CART_FIXTURE_PASSWORD in the process environment before configuring the isolated fixture.'
}
if (-not $env:DB_URL -or -not $env:DB_USERNAME -or -not $env:DB_PASSWORD) {
    throw 'Set DB_URL, DB_USERNAME, and DB_PASSWORD for the isolated test database.'
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$backend = Join-Path $repoRoot 'backend'
$tempRoot = [IO.Path]::GetFullPath((Join-Path $env:TEMP 'Dagantara/CartHash'))
New-Item -ItemType Directory -Path $tempRoot -Force | Out-Null
$work = Join-Path $tempRoot ([Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null

try {
    $source = Join-Path $work 'CartFixturePasswordHash.java'
    [IO.File]::WriteAllText($source, @'
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
public class CartFixturePasswordHash {
    public static void main(String[] args) {
        System.out.print(new BCryptPasswordEncoder(12).encode(System.getenv("CART_FIXTURE_PASSWORD")));
    }
}
'@, [Text.UTF8Encoding]::new($false))

    $classpathFile = Join-Path $work 'classpath.txt'
    Push-Location $backend
    try {
        & .\mvnw.cmd -q dependency:build-classpath "-Dmdep.outputFile=$classpathFile"
        if ($LASTEXITCODE -ne 0) { throw 'Could not resolve the backend runtime classpath.' }
    } finally {
        Pop-Location
    }

    $classpath = (Get-Content -LiteralPath $classpathFile -Raw).Trim()
    $javaHome = $env:JAVA_HOME
    if (-not $javaHome) { throw 'JAVA_HOME must point to the backend JDK.' }
    $javac = Join-Path $javaHome 'bin/javac.exe'
    $java = Join-Path $javaHome 'bin/java.exe'
    & $javac '-cp' $classpath '-d' $work $source
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the temporary password helper.' }
    $hash = (& $java '-cp' "$work;$classpath" 'CartFixturePasswordHash').Trim()
    if ($LASTEXITCODE -ne 0 -or $hash -notmatch '^\$2[aby]\$12\$[./A-Za-z0-9]{53}$') {
        throw 'Could not hash the fixture password.'
    }

    $connection = [Uri]($env:DB_URL -replace '^jdbc:', '')
    $database = $connection.AbsolutePath.TrimStart('/')
    $port = if ($connection.IsDefaultPort) { 5432 } else { $connection.Port }
    $sql = "UPDATE users SET password_hash = '$hash' WHERE (tenant_id = 'ca000000-0000-4000-8000-000000000001' AND username = 'cart-owner-a') OR (tenant_id = 'ca000000-0000-4000-8000-000000000002' AND username = 'cart-owner-b');"
    $priorPassword = $env:PGPASSWORD
    try {
        $env:PGPASSWORD = $env:DB_PASSWORD
        $psql = Join-Path $env:ProgramFiles 'PostgreSQL/16/bin/psql.exe'
        & $psql -X -q -v ON_ERROR_STOP=1 -h $connection.Host -p $port -U $env:DB_USERNAME -d $database -c $sql
        if ($LASTEXITCODE -ne 0) { throw 'Could not configure the isolated fixture users.' }
    } finally {
        if ($null -eq $priorPassword) { Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue }
        else { $env:PGPASSWORD = $priorPassword }
    }
    Write-Output 'Fixture login configured; password and hash were not printed.'
} finally {
    $resolvedWork = [IO.Path]::GetFullPath((Resolve-Path -LiteralPath $work).Path)
    if (-not $resolvedWork.StartsWith($tempRoot, [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Temporary helper path escaped its task-specific temp directory.'
    }
    Remove-Item -LiteralPath $resolvedWork -Recurse -Force
}
