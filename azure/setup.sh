#!/bin/bash
# One-command setup, run by the owner in Azure Cloud Shell. Creates billable
# resources in one resource group, so everything can be removed together.
# Safe to run again: it updates what is there instead of making a second copy.
set -euo pipefail
cd "$(dirname "$0")"
GROUP=${GROUP:-blueback-gaming} VM_SIZE=${VM_SIZE:-Standard_B2ats_v2}
REPO=${REPO:-therealstablegenius/blueback-gaming}
BUDGET=${BUDGET:-50} ALERT_EMAIL=${ALERT_EMAIL:-therealhowardrice@gmail.com}
say() { printf '\n== %s\n' "$*"; }

say "Checking your Azure account"
az account show --query '{subscription:name, signedInAs:user.name}' -o table
echo "This creates one small server, two disks, storage, a registry and an address."
echo "They are billable. You'll get emails at $ALERT_EMAIL as spending nears \$$BUDGET a month."
read -rp "Type yes to continue: " ok; [ "$ok" = yes ] || { echo "Nothing was created."; exit 1; }

say "Turning on the Azure services it needs (a few minutes the first time)"
for p in Compute Network ContainerRegistry ManagedIdentity Storage Consumption; do az provider register -n "Microsoft.$p" --wait; done

# An existing setup stays in its region; a new one goes to the closest region
# to Kansas City that has this server available to this subscription.
place=$(az group show -n "$GROUP" --query location -o tsv 2>/dev/null || true)
if [ -z "$place" ]; then
  say "Finding a region with the server available"
  for l in ${LOCATION:-centralus northcentralus southcentralus eastus2 westus2 westus3 eastus canadacentral}; do
    n=$(az vm list-skus -l "$l" --size "$VM_SIZE" --resource-type virtualMachines --query "length([?name=='$VM_SIZE' && length(restrictions)==\`0\`])" -o tsv 2>/dev/null || echo 0)
    echo "  $l: $([ "${n:-0}" -gt 0 ] && echo available || echo 'not available')"
    if [ "${n:-0}" -gt 0 ]; then place=$l; break; fi
  done
  [ -n "$place" ] || { echo "No region has $VM_SIZE for this subscription. Nothing was created. Try VM_SIZE=Standard_B2als_v2 (larger, not free)."; exit 1; }
  az group create -n "$GROUP" -l "$place" -o none
fi

say "Building everything in $place (about 5 minutes)"
# Azure will not change a VM's key after creation, so a rerun reuses it.
key=$(az vm show -g "$GROUP" -n blueback-vm --query 'osProfile.linuxConfiguration.ssh.publicKeys[0].keyData' -o tsv 2>/dev/null || true)
if [ -z "$key" ]; then
  file=$HOME/.ssh/blueback_azure; mkdir -p "$HOME/.ssh"; [ -f "$file" ] || ssh-keygen -q -t rsa -b 4096 -N '' -f "$file"
  key=$(cat "$file.pub")
fi
az deployment group create -g "$GROUP" -n blueback -f main.bicep -p vmSize="$VM_SIZE" githubRepo="$REPO" sshPublicKey="$key" -o none
settings=$(az deployment group show -g "$GROUP" -n blueback --query properties.outputs -o json | jq -r 'to_entries[]|"\(.key|ascii_upcase)=\(.value.value)"')
host=$(sed -n 's/^AZURE_HOST=//p' <<<"$settings")

say "Setting the \$$BUDGET budget alerts"
# A budget's start date can't move, so an existing one keeps its date.
start=$(az rest --method get --url "$(az group show -n "$GROUP" --query id -o tsv)/providers/Microsoft.Consumption/budgets/blueback-monthly?api-version=2023-11-01" --query properties.timePeriod.startDate -o tsv 2>/dev/null | cut -c1-10 || true)
if az deployment group create -g "$GROUP" -n blueback-budget -f budget.bicep -p amount="$BUDGET" email="$ALERT_EMAIL" ${start:+startDate="$start"} -o none 2>/tmp/budget.err; then echo "Done."
else echo "Azure refused the budget (some free trials don't allow one). Set it yourself in Cost Management > Budgets."; fi

say "Connecting GitHub"
manual() { echo "Add these at https://github.com/$REPO/settings/variables/actions (they are IDs, not passwords):"; echo "$settings"; echo "Then run 'Deploy casino to Azure' from the Actions tab."; exit 0; }
command -v gh >/dev/null || manual
gh auth status -h github.com >/dev/null 2>&1 || { echo "Sign in to GitHub with the code shown next:"; gh auth login -h github.com -p https -w || manual; }
while IFS='=' read -r name value; do gh variable set "$name" -R "$REPO" -b "$value" </dev/null || manual; done <<<"$settings"
gh workflow run deploy-azure.yml -R "$REPO" --ref main || manual

say "Done. The first deploy is running (about 10 minutes)"
echo "Watch it: https://github.com/$REPO/actions/workflows/deploy-azure.yml"
echo "Casino:   https://$host"
echo "Radio:    https://$host/radio/live.mp3  (silent until you add music)"
