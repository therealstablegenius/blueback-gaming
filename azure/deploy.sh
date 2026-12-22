#!/bin/bash
# Creates or updates one Blueback environment. CREATES BILLABLE AZURE RESOURCES.
# Run in Azure Cloud Shell (already signed in) from the repo root:
#   bash azure/deploy.sh azure-dev centralus [hostname]
set -euo pipefail
ENVIRONMENT=${1:-azure-dev}; LOCATION=${2:-centralus}; HOST=${3:-}
case "$ENVIRONMENT" in azure-dev|azure-pilot) ;; *) echo 'Use azure-dev or azure-pilot'; exit 1;; esac
[ -f azure/main.bicep ] || { echo 'Run this from the repo root'; exit 1; }
GROUP="blueback-$ENVIRONMENT"
echo "Subscription: $(az account show --query name -o tsv)"
echo "Will create or update billable resources in '$GROUP' ($LOCATION): a server, two disks, a public IP, a registry and a key vault."
read -rp "Type $ENVIRONMENT to continue: " ok; [ "$ok" = "$ENVIRONMENT" ] || { echo 'Stopped; nothing was created.'; exit 1; }
for p in Compute Network KeyVault ContainerRegistry; do az provider register -n "Microsoft.$p" --wait; done
az group create -n "$GROUP" -l "$LOCATION" -o none
REGISTRY="bb$(az group show -n "$GROUP" --query id -o tsv | sha256sum | cut -c1-16)"
az acr show -n "$REGISTRY" -g "$GROUP" -o none 2>/dev/null || az acr create -n "$REGISTRY" -g "$GROUP" --sku Standard -o none
TAG=$(git rev-parse --short=12 HEAD)
az acr build -r "$REGISTRY" -t "blueback-gaming:$TAG" -f azure/Dockerfile .
DIGEST=$(az acr repository show -n "$REGISTRY" --image "blueback-gaming:$TAG" --query digest -o tsv)
KEY="$HOME/.ssh/blueback_azure"; mkdir -p "$HOME/.ssh"; [ -f "$KEY" ] || ssh-keygen -q -t ed25519 -N '' -f "$KEY"
OUT=$(az deployment group create -g "$GROUP" -n blueback -f azure/main.bicep --query properties.outputs -o json -p \
  deploymentId="$ENVIRONMENT" hostName="$HOST" registryName="$REGISTRY" image="$REGISTRY.azurecr.io/blueback-gaming@$DIGEST" sshPublicKey="$(cat "$KEY.pub")")
VAULT=$(jq -r .keyVault.value <<<"$OUT"); SITE=$(jq -r .publicHost.value <<<"$OUT")
# You need permission to write secrets in the vault you just created.
az role assignment create --role 'Key Vault Secrets Officer' --assignee-object-id "$(az ad signed-in-user show --query id -o tsv)" --assignee-principal-type User --scope "$(az keyvault show -n "$VAULT" --query id -o tsv)" -o none
if ! az keyvault secret show --vault-name "$VAULT" -n runtime-config -o none 2>/dev/null; then
  F=$(mktemp); trap 'rm -f "$F"' EXIT
  jq -n --arg h "$SITE" --arg k "$(openssl rand -hex 32)" '{tenants:{($h):"blueback"},secrets:{blueback:{adminKey:$k}}}' > "$F"
  for i in $(seq 12); do az keyvault secret set --vault-name "$VAULT" -n runtime-config --file "$F" -o none 2>/dev/null && break; [ "$i" = 12 ] && { echo 'Could not store the config secret'; exit 1; }; sleep 15; done
fi
echo "Site:  https://$SITE   (first start takes several minutes)"
echo "IP:    $(jq -r .publicIp.value <<<"$OUT")   (custom hostname: add a DNS-only A record to it)"
echo "Admin key: in key vault $VAULT, secret runtime-config"
