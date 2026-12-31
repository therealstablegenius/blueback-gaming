// Blueback Gaming on Azure: one small Linux VM with its own ledger disk, a
// private image registry, and a passwordless deploy identity for GitHub.
@description('Azure region')
param location string = resourceGroup().location
@description('Public name: <dnsLabel>.<region>.cloudapp.azure.com')
param dnsLabel string = 'blueback-${uniqueString(resourceGroup().id)}'
param vmSize string = 'Standard_D2als_v7'
param diskSku string = 'Premium_LRS'
param githubRepo string = 'therealstablegenius/blueback-gaming'
@description('Azure requires a key to create a Linux VM; no SSH port is open.')
param sshPublicKey string

var suffix = uniqueString(resourceGroup().id)
var roles = {
  acrPull: '7f951dda-4ed3-4680-a7ca-43fe172d538d'
  acrPush: '8311e382-0749-4cb8-b61a-304f252e45ec'
  blobContributor: 'ba92f5b4-2d11-453d-a403-e96b0029c9fe'
  blobReader: '2a2b9908-6ea1-4ae2-8e65-a410df84e7d1'
  vmContributor: '9980e02c-c2be-4d73-94e8-173b1dc7cf3c'
}

resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: 'blueback${suffix}'
  location: location
  sku: { name: 'Standard' }
  properties: { adminUserEnabled: false }
}

// Private storage: Blueback Radio's music (the VM can only read it) and nightly
// ledger backups, so a lost server never means lost records.
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: 'bluebk${suffix}'
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: { allowBlobPublicAccess: false, minimumTlsVersion: 'TLS1_2', supportsHttpsTrafficOnly: true }
  resource blobs 'blobServices' = {
    name: 'default'
    properties: { deleteRetentionPolicy: { enabled: true, days: 7 } }
    resource radio 'containers' = { name: 'radio' }
    resource backups 'containers' = { name: 'backups' }
  }
  resource expire 'managementPolicies' = {
    name: 'default'
    properties: {
      policy: {
        rules: [
          {
            name: 'backups-30-days'
            type: 'Lifecycle'
            definition: {
              filters: { blobTypes: ['blockBlob'], prefixMatch: ['backups/'] }
              actions: { baseBlob: { delete: { daysAfterModificationGreaterThan: 30 } } }
            }
          }
        ]
      }
    }
  }
}

resource nsg 'Microsoft.Network/networkSecurityGroups@2024-05-01' = {
  name: 'blueback-nsg'
  location: location
  properties: {
    securityRules: [
      {
        name: 'web'
        properties: {
          priority: 100
          direction: 'Inbound'
          access: 'Allow'
          protocol: '*'
          sourceAddressPrefix: 'Internet'
          sourcePortRange: '*'
          destinationAddressPrefix: '*'
          destinationPortRanges: ['80', '443']
        }
      }
    ]
  }
}

resource vnet 'Microsoft.Network/virtualNetworks@2024-05-01' = {
  name: 'blueback-vnet'
  location: location
  properties: {
    addressSpace: { addressPrefixes: ['10.20.0.0/24'] }
    subnets: [
      { name: 'web', properties: { addressPrefix: '10.20.0.0/27', networkSecurityGroup: { id: nsg.id } } }
    ]
  }
}

resource ip 'Microsoft.Network/publicIPAddresses@2024-05-01' = {
  name: 'blueback-ip'
  location: location
  sku: { name: 'Standard' }
  properties: { publicIPAllocationMethod: 'Static', dnsSettings: { domainNameLabel: dnsLabel } }
}

resource nic 'Microsoft.Network/networkInterfaces@2024-05-01' = {
  name: 'blueback-nic'
  location: location
  properties: {
    ipConfigurations: [
      {
        name: 'main'
        properties: { subnet: { id: vnet.properties.subnets[0].id }, publicIPAddress: { id: ip.id } }
      }
    ]
  }
}

resource ledger 'Microsoft.Compute/disks@2024-03-02' = {
  name: 'blueback-ledger'
  location: location
  sku: { name: diskSku }
  properties: { creationData: { createOption: 'Empty' }, diskSizeGB: 64 }
}

resource vm 'Microsoft.Compute/virtualMachines@2024-07-01' = {
  name: 'blueback-vm'
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    hardwareProfile: { vmSize: vmSize }
    securityProfile: { securityType: 'TrustedLaunch', uefiSettings: { secureBootEnabled: true, vTpmEnabled: true } }
    osProfile: {
      computerName: 'blueback'
      adminUsername: 'blueback'
      customData: loadFileAsBase64('cloud-init.yaml')
      linuxConfiguration: {
        disablePasswordAuthentication: true
        ssh: { publicKeys: [{ path: '/home/blueback/.ssh/authorized_keys', keyData: sshPublicKey }] }
      }
    }
    storageProfile: {
      imageReference: { publisher: 'Canonical', offer: 'ubuntu-24_04-lts', sku: 'server', version: 'latest' }
      osDisk: { createOption: 'FromImage', diskSizeGB: 64, managedDisk: { storageAccountType: diskSku }, deleteOption: 'Delete' }
      // Kept if the VM is ever deleted: this disk is the player ledger.
      dataDisks: [{ lun: 0, createOption: 'Attach', caching: 'None', managedDisk: { id: ledger.id }, deleteOption: 'Detach' }]
    }
    networkProfile: { networkInterfaces: [{ id: nic.id }] }
  }
}

resource deployer 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'blueback-github-deploy'
  location: location
}

// Only jobs in this repo's "azure" environment can sign in. No stored password.
resource trust 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2023-01-31' = {
  parent: deployer
  name: 'github-azure-environment'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    // GitHub immutable owner and repository IDs from the approved Azure deployment.
    subject: githubRepo == 'therealstablegenius/blueback-gaming' ? 'repo:therealstablegenius@46168668/blueback-gaming@1501697270:environment:azure' : 'repo:${githubRepo}:environment:azure'
    audiences: ['api://AzureADTokenExchange']
  }
}

resource vmPull 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: registry
  name: guid(registry.id, vm.id, roles.acrPull)
  properties: {
    principalId: vm.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.acrPull)
  }
}
resource vmMusic 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage::blobs::radio
  name: guid(storage::blobs::radio.id, vm.id, roles.blobReader)
  properties: {
    principalId: vm.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.blobReader)
  }
}
resource vmBackups 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: storage::blobs::backups
  name: guid(storage::blobs::backups.id, vm.id, roles.blobContributor)
  properties: {
    principalId: vm.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.blobContributor)
  }
}
resource deployPush 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: registry
  name: guid(registry.id, deployer.id, roles.acrPush)
  properties: {
    principalId: deployer.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.acrPush)
  }
}
resource deployVm 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  scope: vm
  name: guid(vm.id, deployer.id, roles.vmContributor)
  properties: {
    principalId: deployer.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.vmContributor)
  }
}

output AZURE_CLIENT_ID string = deployer.properties.clientId
output AZURE_TENANT_ID string = subscription().tenantId
output AZURE_SUBSCRIPTION_ID string = subscription().subscriptionId
output AZURE_RESOURCE_GROUP string = resourceGroup().name
output AZURE_REGISTRY string = registry.properties.loginServer
output AZURE_HOST string = ip.properties.dnsSettings.fqdn
output AZURE_STORAGE string = storage.name
