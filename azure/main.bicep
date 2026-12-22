// Blueback Gaming on Azure: one private-by-default server, one retained ledger disk.
// Deliberately a single writer (SQLite). Not highly available. Play credits only.
targetScope = 'resourceGroup'

@description('azure-dev for testing, azure-pilot for the pilot. Use a separate resource group for each.')
@allowed(['azure-dev', 'azure-pilot'])
param deploymentId string = 'azure-dev'
param location string = resourceGroup().location
@description('Public hostname, e.g. azure.bluebackgaming.com. Leave empty to test on the free Azure hostname.')
param hostName string = ''
param adminUsername string = 'blueback'
@description('Name of the container registry in this resource group.')
param registryName string
@description('Image by digest: <registry>.azurecr.io/blueback-gaming@sha256:<64 hex>')
param image string
@description('B2ats v2 (1 GiB memory) is in the 12-month free tier. Use Standard_B2s_v2 or larger for a pilot with real players.')
param vmSize string = 'Standard_B2ats_v2'
@description('64 GiB Premium (P6) is the size the free tier covers.')
@minValue(16)
param dataDiskGiB int = 64
@description('SSH public key Azure requires for the VM. Port 22 stays closed; administer with az vm run-command.')
param sshPublicKey string

var name = 'blueback-${deploymentId}'
var suffix = uniqueString(resourceGroup().id)
var publicHost = empty(hostName) ? ip.properties.dnsSettings.fqdn : hostName
var roles = {
  secretsUser: '4633458b-17de-408a-b874-0445c86b69e6'
  acrPull: '7f951dda-4ed3-4680-a7ca-43fe172d538d'
}
var init = reduce([
  ['__HOST__', publicHost]
  ['__VAULT__', vault.properties.vaultUri]
  ['__REGISTRY__', registry.properties.loginServer]
  ['__IMAGE__', image]
  ['__DEPLOYMENT__', deploymentId]
], loadTextContent('cloud-init.yaml'), (text, pair) => replace(string(text), pair[0], pair[1]))

resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: registryName
}

resource vault 'Microsoft.KeyVault/vaults@2023-07-01' = {
  name: 'bb-${suffix}'
  location: location
  properties: {
    tenantId: subscription().tenantId
    sku: { family: 'A', name: 'standard' }
    enableRbacAuthorization: true
    enablePurgeProtection: true
    enableSoftDelete: true
  }
}

resource nsg 'Microsoft.Network/networkSecurityGroups@2023-11-01' = {
  name: '${name}-nsg'
  location: location
  properties: {
    securityRules: [
      {
        name: 'web'
        properties: {
          priority: 100
          direction: 'Inbound'
          access: 'Allow'
          protocol: 'Tcp'
          sourceAddressPrefix: 'Internet'
          sourcePortRange: '*'
          destinationAddressPrefix: '*'
          destinationPortRanges: ['80', '443']
        }
      }
    ]
  }
}

resource vnet 'Microsoft.Network/virtualNetworks@2023-11-01' = {
  name: '${name}-vnet'
  location: location
  properties: {
    addressSpace: { addressPrefixes: ['10.40.0.0/24'] }
    subnets: [
      {
        name: 'app'
        properties: { addressPrefix: '10.40.0.0/27', networkSecurityGroup: { id: nsg.id } }
      }
    ]
  }
}

resource ip 'Microsoft.Network/publicIPAddresses@2023-11-01' = {
  name: '${name}-ip'
  location: location
  sku: { name: 'Standard' }
  properties: { publicIPAllocationMethod: 'Static', dnsSettings: { domainNameLabel: 'blueback-${suffix}' } }
}

resource nic 'Microsoft.Network/networkInterfaces@2023-11-01' = {
  name: '${name}-nic'
  location: location
  properties: {
    ipConfigurations: [
      { name: 'main', properties: { subnet: { id: vnet.properties.subnets[0].id }, publicIPAddress: { id: ip.id } } }
    ]
  }
}

// The ledger: accounts, credits, rooms, deeds. Deleting the VM never deletes this disk.
resource data 'Microsoft.Compute/disks@2023-10-02' = {
  name: '${name}-ledger'
  location: location
  sku: { name: 'Premium_LRS' }
  properties: { creationData: { createOption: 'Empty' }, diskSizeGB: dataDiskGiB }
}

resource vm 'Microsoft.Compute/virtualMachines@2024-03-01' = {
  name: name
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    hardwareProfile: { vmSize: vmSize }
    securityProfile: { securityType: 'TrustedLaunch', uefiSettings: { secureBootEnabled: true, vTpmEnabled: true } }
    osProfile: {
      computerName: 'blueback'
      adminUsername: adminUsername
      customData: base64(init)
      linuxConfiguration: {
        disablePasswordAuthentication: true
        ssh: { publicKeys: [{ path: '/home/${adminUsername}/.ssh/authorized_keys', keyData: sshPublicKey }] }
      }
    }
    storageProfile: {
      imageReference: { publisher: 'Canonical', offer: 'ubuntu-24_04-lts', sku: 'server', version: 'latest' }
      osDisk: { createOption: 'FromImage', deleteOption: 'Delete', diskSizeGB: 64, managedDisk: { storageAccountType: 'Premium_LRS' } }
      dataDisks: [{ lun: 0, createOption: 'Attach', deleteOption: 'Detach', caching: 'None', managedDisk: { id: data.id } }]
    }
    networkProfile: { networkInterfaces: [{ id: nic.id }] }
    diagnosticsProfile: { bootDiagnostics: { enabled: true } }
  }
}

resource readSecrets 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(vault.id, vm.id, roles.secretsUser)
  scope: vault
  properties: {
    principalId: vm.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.secretsUser)
  }
}

resource pullImages 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(registry.id, vm.id, roles.acrPull)
  scope: registry
  properties: {
    principalId: vm.identity.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', roles.acrPull)
  }
}

output publicIp string = ip.properties.ipAddress
output publicHost string = publicHost
output keyVault string = vault.name
output ledgerDisk string = data.name
