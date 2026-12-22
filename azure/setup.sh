#!/bin/bash
# One-time setup, run by the owner in Azure Cloud Shell. Creates billable
# resources in one resource group, so everything can be removed together.
set -euo pipefail
cd "$(dirname "$0")"
GROUP=${GROUP:-blueback-gaming} LOCATION=${LOCATION:-centralus} VM_SIZE=${VM_SIZE:-Standard_B2ats_v2}
REPO=${REPO:-therealstablegenius/blueback-gaming}
echo "Subscription: $(az account show --query name -o tsv)"
echo "Creating in:  $GROUP ($LOCATION), VM size $VM_SIZE"
read -rp "This creates billable Azure resources. Type yes to continue: " ok; [ "$ok" = yes ] || exit 1
for p in Microsoft.Compute Microsoft.Network Microsoft.ContainerRegistry Microsoft.ManagedIdentity Microsoft.Storage; do az provider register -n "$p" --wait; done
az group create -n "$GROUP" -l "$LOCATION" -o none
# Azure will not change a VM's key after creation, so a rerun reuses it.
key=$(az vm show -g "$GROUP" -n blueback-vm --query 'osProfile.linuxConfiguration.ssh.publicKeys[0].keyData' -o tsv 2>/dev/null || true)
if [ -z "$key" ]; then
  file=$HOME/.ssh/blueback_azure; mkdir -p "$HOME/.ssh"; [ -f "$file" ] || ssh-keygen -q -t rsa -b 4096 -N '' -f "$file"
  key=$(cat "$file.pub")
fi
az deployment group create -g "$GROUP" -n blueback -f main.bicep -p vmSize="$VM_SIZE" githubRepo="$REPO" sshPublicKey="$key" -o none
echo; echo "Done. Add these at https://github.com/$REPO/settings/variables/actions (they are IDs, not passwords):"; echo
az deployment group show -g "$GROUP" -n blueback --query properties.outputs -o json | jq -r 'to_entries[]|"\(.key|ascii_upcase)=\(.value.value)"'
