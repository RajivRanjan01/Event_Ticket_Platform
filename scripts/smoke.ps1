param([string]$Api="http://localhost:18080", [string]$Auth="http://localhost:9090")
$ErrorActionPreference = 'Stop'
$base = "$Api/api/v1"
function Get-DemoHeaders([string]$Role) {
    $token = Invoke-RestMethod -Method Post -Uri "$Auth/realms/event-ticket-platform/protocol/openid-connect/token" -Body @{
        username=$Role; password='Demo-local-123'; client_id='ticket-api'; grant_type='password'
    }
    return @{ Authorization = "Bearer $($token.access_token)" }
}
function Invoke-DemoPost($Path,$Headers,$Data) {
    Invoke-RestMethod -Uri "$base/$Path" -Headers $Headers -Method Post -ContentType 'application/json' -Body ($Data | ConvertTo-Json)
}

$organizer = Get-DemoHeaders organizer
$buyer = Get-DemoHeaders attendee
$staff = Get-DemoHeaders staff
$now = [DateTime]::UtcNow
$event = Invoke-DemoPost events $organizer @{
    name="Smoke concert"; venue="Main Hall"
    start=$now.AddDays(2).ToString("s"); endDate=$now.AddDays(3).ToString("s")
}
$path = "events/$($event.id)"
$type = Invoke-DemoPost "$path/ticket-types" $organizer @{name="General";price=25;capacity=1}
Invoke-DemoPost "$path/publish" $organizer @{} | Out-Null
$buyer['Idempotency-Key'] = [guid]::NewGuid().ToString()
$ticket = Invoke-DemoPost tickets $buyer @{ticketTypeId=$type.id}
$retry = Invoke-DemoPost tickets $buyer @{ticketTypeId=$type.id}
if (!$ticket.id -or $ticket.id -ne $retry.id) { throw "Retry mismatch" }
Invoke-DemoPost check-ins $staff @{code=$ticket.code} | Out-Null
try {
    Invoke-DemoPost check-ins $staff @{ticketId=$ticket.id}
    throw "Duplicate check-in succeeded"
} catch {
    if ([int]$_.Exception.Response.StatusCode -ne 409) { throw }
}
$stats = Invoke-RestMethod "$base/$path/stats" -Headers $organizer
if ($stats.sold -ne 1 -or $stats.gross -ne 25) { throw "Unexpected stats" }
Invoke-DemoPost "$path/cancel" $organizer @{} | Out-Null
"Passed booking, replay, check-in, duplicate rejection, stats and cancellation."
