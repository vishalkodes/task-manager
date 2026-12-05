# Starts the Spring Boot backend OUTSIDE Docker, connected to the Docker database.
# Prerequisite: the database container is running ->  docker compose up -d db
# Reads DB_NAME, DB_USER, DB_PASSWORD from .env so both modes use the same credentials.

Get-Content "$PSScriptRoot\.env" | ForEach-Object {
    if ($_ -match '^\s*([^#=\s]+)\s*=\s*(.*)$') {
        Set-Item -Path "Env:$($Matches[1])" -Value $Matches[2].Trim()
    }
}

$env:DB_URL = "jdbc:postgresql://localhost:5433/$($env:DB_NAME)"
Write-Host "Backend will use database: $($env:DB_URL) as user $($env:DB_USER)"

Set-Location "$PSScriptRoot\backend"
mvn spring-boot:run
