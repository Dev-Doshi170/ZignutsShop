# -------------------------------
# check-16kb-compat.ps1
# Detect .so files incompatible with 16 KB memory page size
# Requires llvm-readelf.exe (part of Android NDK)
# -------------------------------

# === CONFIGURATION ===
$ndkPath = "$env:ANDROID_HOME\ndk\27.1.12297006\toolchains\llvm\prebuilt\windows-x86_64\bin\llvm-readelf.exe"

if (!(Test-Path $ndkPath)) {
    Write-Host "ERROR: llvm-readelf not found at: $ndkPath"
    Write-Host "Please update your NDK path in this script."
    exit
}

# === SCAN PATH ===
$rootPath = Get-Location
Write-Host ("Scanning for .so files under: " + $rootPath + "`n")

# Find all .so files in app, build, and node_modules
$soFiles = Get-ChildItem -Recurse -Filter *.so -ErrorAction SilentlyContinue |
           Where-Object { $_.FullName -notmatch "\\\.gradle\\" }

if ($soFiles.Count -eq 0) {
    Write-Host "No .so files found. Build your project first (gradlew assembleRelease)."
    exit
}

# Output file
$outputFile = "16kb_check_results.txt"
if (Test-Path $outputFile) { Remove-Item $outputFile }

# === ANALYZE EACH FILE ===
foreach ($file in $soFiles) {
    try {
        $output = & $ndkPath -l $file.FullName | findstr "Size of program headers"
        if ($output) {
            # Check for alignment pattern (0x4000 = 16KB page size issue)
            if ($output -match "0x4000") {
                Write-Host ("[BAD]  Not 16KB-compatible: " + $file.FullName)
                Add-Content -Path $outputFile -Value ("[BAD] " + $file.FullName)
            }
            else {
                Write-Host ("[OK]   " + $file.Name)
            }
        }
        else {
            Write-Host ("[WARN] No program header info for: " + $file.Name)
        }
    }
    catch {
        Write-Host ("[ERROR] Unable to read: " + $file.FullName)
    }
}

Write-Host ""
Write-Host "Scan complete!"
Write-Host ("Results saved to " + $outputFile)
