#!/bin/bash

# A script to publish the smart contract under ../move/<dir name>
# On successful deployment, the script updates the env files setup/.env and app/.env
# The env files are updated with env variables to represent the newly created objects

# dir of smart contract
MOVE_PACKAGE_PATH="../smart-contract/iot_data_management/"
PUBLISH_GAS_BUDGET=900000000

# check this is being run from the right location
# if [[ "$PWD" != *"/scripts" ]]; then
# 	echo "Please run this from ./scripts"
# 	exit 0
# fi

# check dependencies are available
for dep in jq curl sui; do
	if !command -V ${i} 2>/dev/null; then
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

echo "Switching to iot-device address"
sui client switch --address iot-device-1
DEVICE=$(sui client active-address)
EXPORT_DEVICE_RESP=$(sui keytool export --key-identity $DEVICE --json)

echo "Checking if enough GAS is available for iot-user"
GAS_USER=$(sui client gas --json)
AVAILABLE_GAS_USER=$(echo "$GAS_USER" | jq --argjson min_gas $PUBLISH_GAS_BUDGET '.[] | select(.mistBalance > $min_gas).gasCoinId')
if [ -z "$AVAILABLE_GAS_USER" ]; then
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

echo "Switching to moviepass-badge-publisher address"
sui client switch --address moviepass-badge-publisher
IOT_DEVICE=$(sui client active-address)
EXPORT_BADGE_PUBLISHER_RESP=$(sui keytool export --key-identity $BADGE_PUBLISHER --json)

echo "Checking if enough GAS is available for moviepass-badge-publisher"
GAS_BADGE_PUBLISHER=$(sui client gas --json)
AVAILABLE_GAS_BADGE_PUBLISHER=$(echo "$GAS_BADGE_PUBLISHER" | jq --argjson min_gas $PUBLISH_GAS_BUDGET '.[] | select(.mistBalance > $min_gas).gasCoinId')
if [ -z "$AVAILABLE_GAS_BADGE_PUBLISHER" ]; then
	echo "Not enough GAS to deploy contract, requesting from faucet for all ADDRESSES"
	sui client faucet
fi

echo "Switching to iot-admin address"
sui client switch --address iot-admin

WITH_UNPUBLISHED_DEPENDENCIES=""
if [ "$NETWORK_ALIAS" == "devnet" ] || [ "$NETWORK_ALIAS" == "local" ] || [ "$NETWORK_ALIAS" == "localnet" ]; then
	WITH_UNPUBLISHED_DEPENDENCIES="--with-unpublished-dependencies"
fi

# Do actual puslish
echo "Publishing"
PUBLISH_RES=$(sui client publish --skip-dependency-verification ${WITH_UNPUBLISHED_DEPENDENCIES} --json ${MOVE_PACKAGE_PATH})

echo "Writing publish result to .publish.res.json"
echo ${PUBLISH_RES} >.publish.res.json

# Check if the command succeeded (exit status 0) and for success in text
if [[ "$PUBLISH_RES" =~ "error" && "$PUBLISH_RES" != *"Success"* ]]; then
	# If yes, print the error message and exit the script
	echo "Error during move contract publishing. Details : $PUBLISH_RES"
	exit 1
fi

# Publish success
echo "Publish successful"
echo "Creating new env variables"
PUBLISH_OBJECTS=$(echo "$PUBLISH_RES" | jq -r '.objectChanges[] | select(.type == "published")')
PACKAGE_ID=$(echo "$PUBLISH_OBJECTS" | jq -r '.packageId')
CREATED_OBJS=$(echo "$PUBLISH_RES" | jq -r '.objectChanges[] | select(.type == "created")')
UPGRADE_CAP=$(echo "$CREATED_OBJS" | jq -r 'select (.objectType == "0x2::package::UpgradeCap").objectId')
REGISTRY=$(echo "$CREATED_OBJS" | jq -r 'select (.objectType | contains("registry::Registry")).objectId')
ADMIN=$(sui client active-address)

EXPORT_RESP=$(sui keytool export --key-identity $ADMIN --json)
ADMIN_PRIVATE_KEY=$(echo "$EXPORT_RESP" | jq -r '.exportedPrivateKey')
USER_SK=$(echo "$EXPORT_USER_RESP" | jq -r '.exportedPrivateKey')
BADGE_PUBLISHER_SK=$(echo "$EXPORT_BADGE_PUBLISHER_RESP" | jq -r '.exportedPrivateKey')

echo "Publish new env var to scripts/.env: "
echo "FULLNODE_URL=$FULLNODE_URL"
echo "PACKAGE_ADDRESS=$PACKAGE_ID"
echo "REGISTRY=$REGISTRY"
echo "ADMIN_ADDRESS=$ADMIN"

cat >.env <<-API_ENV
	FULLNODE_URL=$FULLNODE_URL
	PACKAGE_ID=$PACKAGE_ID
	PUBLISHER=$PUBLISHER
	UPGRADE_CAP=$UPGRADE_CAP
	REGISTRY=$REGISTRY
	ADMIN_PRIVATE_KEY=$ADMIN_PRIVATE_KEY
	USER_SK=$USER_SK
	BADGE_PUBLISHER_SK=$BADGE_PUBLISHER_SK
API_ENV

echo "Done - Proceed to run the setup scripts"
