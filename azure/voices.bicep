// Blueback's recorded voices: storage only, no server. Set up by voices.sh, filled by .github/workflows/reserve-voices.yml.
// It has its own resource group and its own sign-in, apart from main.bicep, so turning it on never turns on the VM.
param location string = resourceGroup().location
param githubRepo string = 'therealstablegenius/blueback-gaming'

var suffix = uniqueString(resourceGroup().id)
var blobContributor = 'ba92f5b4-2d11-453d-a403-e96b0029c9fe'

resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'bluebkvoice${suffix}'
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    allowBlobPublicAccess: true // only the "voices" container uses it
    allowSharedKeyAccess: false
    accessTier: 'Hot'
    minimumTlsVersion: 'TLS1_2'
    supportsHttpsTrafficOnly: true
  }
  resource blobs 'blobServices' = {
    name: 'default'
    properties: { deleteRetentionPolicy: { enabled: true, days: 30 } }
    // Episodes nobody has seen yet. Private.
    resource reserve 'containers' = { name: 'reserve', properties: { publicAccess: 'None' } }
    // Released episodes, for players. One file can be read by its address; nobody can list them.
    resource voices 'containers' = { name: 'voices', properties: { publicAccess: 'Blob' } }
  }
}

resource worker 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'blueback-voices-github'
  location: location
}

// Only jobs running from this repository's main branch can sign in. No stored password.
resource trust 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2023-01-31' = {
  parent: worker
  name: 'github-main'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    subject: 'repo:${githubRepo}:ref:refs/heads/main'
    audiences: ['api://AzureADTokenExchange']
  }
}

// It can read and write files in this storage account, and nothing else in Azure.
resource write 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage
  name: guid(storage.id, worker.id, blobContributor)
  properties: {
    principalId: worker.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', blobContributor)
  }
}

output VOICE_CLIENT_ID string = worker.properties.clientId
output VOICE_TENANT_ID string = subscription().tenantId
output VOICE_SUBSCRIPTION_ID string = subscription().subscriptionId
output VOICE_STORAGE string = storage.name
