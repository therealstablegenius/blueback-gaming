// Offline proposal only. No tenant discovery, service provisioning or compute.
targetScope = 'subscription'

@description('Master switch for the seven proposed resource groups. Keep false for offline use.')
param enablePilot bool = false

@description('Optional private materials module. Requires both switches and a separate review.')
param enableReviewedStorage bool = false

var rows = [
  'School'
  'Registrar'
  'Simulation'
  'Speech'
  'Broadcast'
  'Reporting'
  'Operations'
]

resource groups 'Microsoft.Resources/resourceGroups@2022-09-01' = [for row in rows: if (enablePilot) {
  name: 'rg-blueback-${toLower(row)}-pilot'
  location: deployment().location
  tags: {
    blueprintRow: row
    owner: 'Howard Rice'
    environment: 'pilot'
  }
}]

// The local preflight checks that row zero is School.
module schoolStorage './storage.bicep' = if (enablePilot && enableReviewedStorage) {
  name: 'bu-school-storage-pilot'
  scope: groups[0]
  params: {
    enablePilot: enablePilot && enableReviewedStorage
  }
}
