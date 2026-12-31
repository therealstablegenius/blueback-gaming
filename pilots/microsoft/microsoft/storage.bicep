// Resource-group proposal for reviewed Signal Lab exercises. No compute or public endpoints.
targetScope = 'resourceGroup'

@description('Keep disabled during the offline pilot. Any real deployment needs separate approval.')
param enablePilot bool = false

var labels = {
  blueprintRow: 'School'
  owner: 'Howard Rice'
  environment: 'pilot'
}
var readerRole = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '2a2b9908-6ea1-4ae2-8e65-a410df84e7d1')

resource account 'Microsoft.Storage/storageAccounts@2023-05-01' = if (enablePilot) {
  name: 'busignal${uniqueString(resourceGroup().id)}'
  location: resourceGroup().location
  tags: labels
  kind: 'StorageV2'
  sku: {
    name: 'Standard_LRS'
  }
  properties: {
    publicNetworkAccess: 'Disabled'
    allowBlobPublicAccess: false
    allowSharedKeyAccess: false
    defaultToOAuthAuthentication: true
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    networkAcls: {
      bypass: 'None'
      defaultAction: 'Deny'
    }
  }
}

// Blob containers carry metadata rather than Azure Resource Manager tags.
resource reviewed 'Microsoft.Storage/storageAccounts/blobServices/containers@2023-05-01' = if (enablePilot) {
  name: '${account.name}/default/reviewed-exercises'
  properties: {
    publicAccess: 'None'
    metadata: labels
  }
}

resource instructorReader 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = if (enablePilot) {
  name: 'bu-signal-instructor-reader'
  location: resourceGroup().location
  tags: labels
}

// The assignment supports a description. The private container is its full scope.
resource readExercises 'Microsoft.Authorization/roleAssignments@2022-04-01' = if (enablePilot) {
  name: guid(reviewed.id, instructorReader.id, readerRole)
  scope: reviewed
  properties: {
    roleDefinitionId: readerRole
    principalType: 'ServicePrincipal'
    principalId: enablePilot ? instructorReader!.properties.principalId : ''
    description: 'blueprintRow=${labels.blueprintRow}, owner=${labels.owner}, environment=${labels.environment}'
  }
}
