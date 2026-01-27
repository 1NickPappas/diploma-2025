#!/bin/bash

# A script to publish the smart contract under ../move/<dir name>
# On successful deployment, the script updates the env files setup/.env and app/.env
# The env files are updated with env variables to represent the newly created objects

# dir of smart contract (resolve relative to script location)
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
MOVE_PACKAGE_PATH="${SCRIPT_DIR}/../smart-contract/iot_data_management/"
PUBLISH_GAS_BUDGET=900000000

# check this is being run from the right location
# if [[ "$PWD" != *"/scripts" ]]; then
# 	echo "Please run this from ./scripts"
# 	exit 0
# fi

# check dependencies are available
for dep in jq curl sui; do
	if ! command -V ${dep} 2>/dev/null; then
		echo "Please install lib ${dep}"
		exit 1
	fi
done

NETWORK_ALIAS=$(sui client active-env)
ENVS_JSON=$(sui client envs --json)
FULLNODE_URL=$(echo $ENVS_JSON | jq -r --arg alias $NETWORK_ALIAS '.[0][] | select(.alias == $alias).rpc')
ADDRESSES=$(sui client addresses --json)

echo "Checking if iot-admin address is available"
HAS_ADMIN=$(echo "$ADDRESSES" | jq -r '.addresses | map(contains(["iot-admin"])) | any')
if [ "$HAS_ADMIN" = "false" ]; then
	echo "Did not find 'publisher' in the ADDRESSES. Creating one and requesting tokens."
	sui client new-address ed25519 iot-admin
fi

echo "Checking if iot-user address is available"
HAS_USER=$(echo "$ADDRESSES" | jq -r '.addresses | map(contains(["iot-user"])) | any')
if [ "$HAS_USER" = "false" ]; then
	echo "Did not find 'iot-user' in the ADDRESSES. Creating one and requesting tokens."
	sui client new-address ed25519 iot-user
fi

echo "Checking if iot-device address is available"
HAS_BADGE_PUBLISHER=$(echo "$ADDRESSES" | jq -r '.addresses | map(contains(["iot-device-1"])) | any')
if [ "$HAS_BADGE_PUBLISHER" = "false" ]; then
	echo "Did not find 'iot-device-1' in the ADDRESSES. Creating one and requesting tokens."
	sui client new-address ed25519 iot-device-1
fi

echo "Switching to publisher address"
sui client switch --address iot-admin

echo "Checking if enough GAS is available for moviepass-admin"
GAS=$(sui client gas --json)
AVAILABLE_GAS=$(echo "$GAS" | jq --argjson min_gas $PUBLISH_GAS_BUDGET '.[] | select(.mistBalance > $min_gas).gasCoinId')
if [ -z "$AVAILABLE_GAS" ]; then
	echo "Not enough GAS to deploy contract, requesting from faucet for all ADDRESSES"
	sui client faucet
	# If NETWORK_ALIAS is localnet wait 2 sec
	if [ "$NETWORK_ALIAS" == "localnet" ] || [ "$NETWORK_ALIAS" == "local" ]; then
		sleep 2
	else
		echo "Please try again after some time."
		exit 1
	fi
fi

echo "Switching to iot-user address"
sui client switch --address iot-user
USER=$(sui client active-address)
EXPORT_USER_RESP=$(sui keytool export --key-identity $USER --json)

echo "Checking if enough GAS is available for iot-user"
GAS_USER=$(sui client gas --json)
AVAILABLE_GAS_USER=$(echo "$GAS_USER" | jq --argjson min_gas $PUBLISH_GAS_BUDGET '.[] | select(.mistBalance > $min_gas).gasCoinId')
if [ -z "$AVAILABLE_GAS_USER" ]; then
	echo "Not enough GAS to deploy contract, requesting from faucet for iot-user"
	sui client faucet
	# If NETWORK_ALIAS is localnet wait 2 sec
	if [ "$NETWORK_ALIAS" == "localnet" ] || [ "$NETWORK_ALIAS" == "local" ]; then
		sleep 2
	else
		echo "Please try again after some time."
		exit 1
	fi
fi

echo "Switching to iot-device-1 address"
sui client switch --address iot-device-1
IOT_DEVICE=$(sui client active-address)
EXPORT_IOT_DEVICE_RESP=$(sui keytool export --key-identity $IOT_DEVICE --json)

echo "Checking if enough GAS is available for iot-device-1"
GAS_IOT_DEVICE=$(sui client gas --json)
AVAILABLE_GAS_IOT_DEVICE=$(echo "$GAS_IOT_DEVICE" | jq --argjson min_gas $PUBLISH_GAS_BUDGET '.[] | select(.mistBalance > $min_gas).gasCoinId')
if [ -z "$AVAILABLE_GAS_IOT_DEVICE" ]; then
	echo "Not enough GAS for iot-device-1, requesting from faucet"
	sui client faucet
	# If NETWORK_ALIAS is localnet wait 2 sec
	if [ "$NETWORK_ALIAS" == "localnet" ] || [ "$NETWORK_ALIAS" == "local" ]; then
		sleep 2
	else
		echo "Please try again after some time."
		exit 1
	fi
fi

echo "Switching to iot-admin address"
sui client switch --address iot-admin

WITH_UNPUBLISHED_DEPENDENCIES=""
if [ "$NETWORK_ALIAS" == "devnet" ] || [ "$NETWORK_ALIAS" == "local" ] || [ "$NETWORK_ALIAS" == "localnet" ]; then
	WITH_UNPUBLISHED_DEPENDENCIES="--with-unpublished-dependencies"
fi

# Remove Published.toml to allow fresh publish
PUBLISHED_TOML="${MOVE_PACKAGE_PATH}Published.toml"
if [ -f "$PUBLISHED_TOML" ]; then
	echo "Removing Published.toml for fresh publish"
	rm "$PUBLISHED_TOML"
fi

# Do actual publish
echo "Publishing"
PUBLISH_RES_RAW_FILE="$(mktemp)"
sui client publish --skip-dependency-verification ${WITH_UNPUBLISHED_DEPENDENCIES} --json ${MOVE_PACKAGE_PATH} > "$PUBLISH_RES_RAW_FILE" 2>&1

# Strip non-JSON build output (e.g. "INCLUDING DEPENDENCY...BUILDING...") before the JSON
# Delete all lines before the first line starting with '{'
sed -i '' '1,/^{/{/^{/!d;}' "$PUBLISH_RES_RAW_FILE"

echo "Writing publish result to .publish.res.json"
cp "$PUBLISH_RES_RAW_FILE" .publish.res.json

# Check if the command succeeded
if ! jq -e '.objectChanges' .publish.res.json > /dev/null 2>&1; then
	echo "Error during move contract publishing. Details:"
	cat .publish.res.json
	rm -f "$PUBLISH_RES_RAW_FILE"
	exit 1
fi

# Publish success
echo "Publish successful"
echo "Creating new env variables"
PACKAGE_ID=$(jq -r '.objectChanges[] | select(.type == "published") | .packageId' .publish.res.json)
UPGRADE_CAP=$(jq -r '.objectChanges[] | select(.type == "created") | select(.objectType == "0x2::package::UpgradeCap") | .objectId' .publish.res.json)
REGISTRY=$(jq -r '.objectChanges[] | select(.type == "created") | select(.objectType | contains("registry::Registry")) | .objectId' .publish.res.json)
rm -f "$PUBLISH_RES_RAW_FILE"
ADMIN=$(sui client active-address)

EXPORT_RESP=$(sui keytool export --key-identity $ADMIN --json)
ADMIN_PRIVATE_KEY=$(echo "$EXPORT_RESP" | jq -r '.exportedPrivateKey')
USER_SK=$(echo "$EXPORT_USER_RESP" | jq -r '.exportedPrivateKey')
IOT_DEVICE_SK=$(echo "$EXPORT_IOT_DEVICE_RESP" | jq -r '.exportedPrivateKey')

echo "Publish new env var to scripts/.env: "
echo "FULLNODE_URL=$FULLNODE_URL"
echo "PACKAGE_ADDRESS=$PACKAGE_ID"
echo "REGISTRY=$REGISTRY"
echo "ADMIN_ADDRESS=$ADMIN"
echo "IOT_DEVICE_ADDRESS=$IOT_DEVICE"

cat >.env <<-API_ENV
	FULLNODE_URL=$FULLNODE_URL
	PACKAGE_ID=$PACKAGE_ID
	PUBLISHER=$PUBLISHER
	UPGRADE_CAP=$UPGRADE_CAP
	REGISTRY=$REGISTRY
	ADMIN_PRIVATE_KEY=$ADMIN_PRIVATE_KEY
	USER_SK=$USER_SK
	IOT_DEVICE_ADDRESS=$IOT_DEVICE
	IOT_DEVICE_SK=$IOT_DEVICE_SK
API_ENV

echo "Done - Proceed to run the setup scripts"
