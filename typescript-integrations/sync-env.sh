#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SOURCE_ENV="${SCRIPT_DIR}/.env"
TARGET_ENV="${SCRIPT_DIR}/../vercel-app/.env.local"

# Check source file exists
if [ ! -f "$SOURCE_ENV" ]; then
    echo "Error: Source env file not found at $SOURCE_ENV"
    exit 1
fi

# Read values from source
PACKAGE_ID=$(grep '^PACKAGE_ID=' "$SOURCE_ENV" | cut -d'=' -f2)
REGISTRY=$(grep '^REGISTRY=' "$SOURCE_ENV" | cut -d'=' -f2)

# Validate values
if [ -z "$PACKAGE_ID" ]; then
    echo "Error: PACKAGE_ID not found in $SOURCE_ENV"
    exit 1
fi

if [ -z "$REGISTRY" ]; then
    echo "Error: REGISTRY not found in $SOURCE_ENV"
    exit 1
fi

# Write to target
cat > "$TARGET_ENV" <<EOF
# Synced from typescript-integrations/.env
NEXT_PUBLIC_PACKAGE_ID=$PACKAGE_ID
NEXT_PUBLIC_REGISTRY_ID=$REGISTRY
EOF

echo "Synced env to $TARGET_ENV"
echo "  NEXT_PUBLIC_PACKAGE_ID=$PACKAGE_ID"
echo "  NEXT_PUBLIC_REGISTRY_ID=$REGISTRY"
