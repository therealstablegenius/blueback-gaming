#!/bin/bash
# One-command setup for voice storage, run by the owner in Azure Cloud Shell. Storage only: it creates no server.
# Everything is in one resource group, so it can all be removed together. Safe to run again.
set -euo pipefail
cd "$(dirname "$0")"
GROUP=${GROUP:-blueback-voices} LOCATION=${LOCATION:-centralus}
REPO=${REPO:-therealstablegenius/blueback-gaming}
BUDGET=${BUDGET:-10} ALERT_EMAIL=${ALERT_EMAIL:-therealhowardrice@gmail.com}
say() { printf '\n== %s\n' "$*"; }

say "Checking your Azure account"
az account show --query '{subscription:name, signedInAs:user.name}' -o table
echo "This creates one storage account and a sign-in for GitHub. It does not create a server."
echo "Storage and downloads are billable. You'll get emails at $ALERT_EMAIL as spending nears \$$BUDGET a month."
echo "The alerts don't stop charges. To stop them, delete the resource group $GROUP."
read -rp "Type yes to continue: " ok; [ "$ok" = yes ] || { echo "Nothing was created."; exit 1; }

say "Turning on the Azure services it needs"
for p in Storage ManagedIdentity Consumption; do az provider register -n "Microsoft.$p" --wait; done

say "Creating the storage"
az group show -n "$GROUP" -o none 2>/dev/null || az group create -n "$GROUP" -l "$LOCATION" -o none
az deployment group create -g "$GROUP" -n blueback-voices -f voices.bicep -p githubRepo="$REPO" -o none
settings=$(az deployment group show -g "$GROUP" -n blueback-voices --query properties.outputs -o json | jq -r 'to_entries[]|"\(.key|ascii_upcase)=\(.value.value)"')

say "Setting the \$$BUDGET budget alerts"
start=$(az rest --method get --url "$(az group show -n "$GROUP" --query id -o tsv)/providers/Microsoft.Consumption/budgets/blueback-monthly?api-version=2023-11-01" --query properties.timePeriod.startDate -o tsv 2>/dev/null | cut -c1-10 || true)
if az deployment group create -g "$GROUP" -n blueback-budget -f budget.bicep -p amount="$BUDGET" email="$ALERT_EMAIL" ${start:+startDate="$start"} -o none 2>/tmp/budget.err; then echo "Done."
else echo "Azure refused the budget (some free trials don't allow one). Set it yourself in Cost Management > Budgets."; fi

say "Connecting GitHub"
manual() { echo "Add these at https://github.com/$REPO/settings/variables/actions (they are IDs, not passwords):"; echo "$settings"; echo "Then run 'Reserve voices to Azure' from the Actions tab."; exit 0; }
command -v gh >/dev/null || manual
gh auth status -h github.com >/dev/null 2>&1 || { echo "Sign in to GitHub with the code shown next:"; gh auth login -h github.com -p https -w || manual; }
while IFS='=' read -r name value; do gh variable set "$name" -R "$REPO" -b "$value" </dev/null || manual; done <<<"$settings"
gh workflow run reserve-voices.yml -R "$REPO" --ref main || manual

say "Done. The first upload is starting"
echo "Watch it: https://github.com/$REPO/actions/workflows/reserve-voices.yml"
