$ErrorActionPreference = 'Stop'

$docsRoot = Split-Path -Parent $PSScriptRoot
$repoRoot = Split-Path -Parent $docsRoot
$skillsRoot = Join-Path $repoRoot '.agents\skills'
$indexPath = Join-Path $docsRoot 'index.html'

function Set-OfflineBlock($html, $id, $content) {
    $pattern = '(?s)(<script id="' + [regex]::Escape($id) + '" type="application/json">).*?(</script>)'
    $block = [regex]::new($pattern)
    if (-not $block.IsMatch($html)) {
        throw "Could not find the $id data block in docs/index.html."
    }
    if ($content -match '</script\b') {
        throw "The $id data contains a closing script tag."
    }
    return $block.Replace($html, {
        param($match)
        $match.Groups[1].Value + [Environment]::NewLine +
            $content.TrimEnd() + [Environment]::NewLine + $match.Groups[2].Value
    }, 1)
}

function ConvertTo-EmbeddedJson($data) {
    $json = ConvertTo-Json -InputObject $data -Depth 3
    return $json.Replace('<', '\u003c').Replace('>', '\u003e').Replace('&', '\u0026')
}

$utf8 = [System.Text.UTF8Encoding]::new($false)
$skills = @()
foreach ($directory in Get-ChildItem -LiteralPath $skillsRoot -Directory) {
    $skillPath = Join-Path $directory.FullName 'SKILL.md'
    if (-not (Test-Path -LiteralPath $skillPath -PathType Leaf)) { continue }

    $content = [System.IO.File]::ReadAllText($skillPath, [System.Text.Encoding]::UTF8)
    $titleMatch = [regex]::Match($content, '(?m)^#\s+(.+?)\s*$')
    $descriptionMatch = [regex]::Match($content, '(?m)^description:\s*(.+?)\s*$')
    $title = if ($titleMatch.Success) {
        $titleMatch.Groups[1].Value.Trim()
    } else {
        ($directory.Name -replace '-', ' ')
    }
    $description = if ($descriptionMatch.Success) {
        $descriptionMatch.Groups[1].Value.Trim().Trim('"', "'")
    } else {
        ''
    }

    # The viewer resolves skill links from their legacy Markdown paths.
    $embeddedContent = $content -replace '(?<=\]\()\.\./([\w-]+)/SKILL\.md(?=[#)])', '../../index.html?skill=$1'
    # Keep the embedded JSON stable across checkouts with different line endings.
    $skills += [pscustomobject]@{
        id = $directory.Name
        title = $title
        description = $description
        markdown = $embeddedContent -replace '\r?\n', "`r`n"
    }
}
$skills = @($skills | Sort-Object id)

$documents = @(foreach ($file in (Get-ChildItem -LiteralPath $docsRoot -Recurse -Force -File -Filter '*.md' | Sort-Object FullName)) {
    $path = $file.FullName.Substring($docsRoot.Length + 1).Replace('\', '/')
    $content = [System.IO.File]::ReadAllText($file.FullName, $utf8).TrimEnd()
    $heading = [regex]::Match($content, '(?m)^#[ \t]+([^\r\n]+)')
    $title = if ($heading.Success) { $heading.Groups[1].Value.Trim() } else { $file.BaseName }
    [pscustomobject]@{
        path = $path
        title = $title
        draft = $path.StartsWith('specs/') -and $content -match '(?im)^>\s*\*\*Status[^\r\n]*\bDraf\b'
        markdown = $content
    }
})

$documentIndex = @($documents | Select-Object path, title, draft)
$documentBlocks = foreach ($doc in $documents) {
    $path = [System.Net.WebUtility]::HtmlEncode($doc.path)
    if ($doc.markdown -match '<!--|</?script\b') {
        # JSON keeps HTML examples from being interpreted as script markup by the browser.
        '<script type="application/json" data-doc="' + $path + '">' +
            (ConvertTo-EmbeddedJson $doc.markdown) + '</script>'
    } else {
        '<script type="text/markdown" data-doc="' + $path + '">' +
            [Environment]::NewLine + $doc.markdown + [Environment]::NewLine + '</script>'
    }
}

$indexHtml = [System.IO.File]::ReadAllText($indexPath, $utf8)
$indexHtml = Set-OfflineBlock $indexHtml 'offline-skills' (ConvertTo-EmbeddedJson $skills)
$indexHtml = Set-OfflineBlock $indexHtml 'document-index' (ConvertTo-EmbeddedJson $documentIndex)
$offlineBlock = [regex]::new('(?s)(<!-- BEGIN OFFLINE DOCUMENTS -->).*?(<!-- END OFFLINE DOCUMENTS -->)')
if (-not $offlineBlock.IsMatch($indexHtml)) {
    throw 'Could not find the offline documents block in docs/index.html.'
}
$documentText = $documentBlocks -join [Environment]::NewLine
$indexHtml = $offlineBlock.Replace($indexHtml, {
    param($match)
    $match.Groups[1].Value + [Environment]::NewLine + $documentText + [Environment]::NewLine + $match.Groups[2].Value
}, 1)
[System.IO.File]::WriteAllText($indexPath, ($indexHtml -replace '\r?\n', [Environment]::NewLine), $utf8)

Write-Output "Embedded $($skills.Count) skills and $($documents.Count) Markdown documents in docs/index.html."
