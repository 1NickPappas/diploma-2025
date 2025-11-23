/**
 * History Verification Script
 *
 * Verifies the entire data history by reconstructing the cumulative Merkle root:
 * - Fetches all batches from DeviceHistory (in chronological order)
 * - Decrypts each batch
 * - Rebuilds Merkle tree for each batch
 * - Chains roots together: Hash(previousRoot + batchRoot)
 * - Compares final computed root with on-chain root
 *
 * If they match → entire history is verified! ✅
 * If they don't → data was tampered with! ❌
 *
 * Usage: pnpm verify-history
 */

import { SuiClient } from "@mysten/sui/client";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { deriveObjectID } from "@mysten/sui/utils";
import { bcs } from "@mysten/sui/bcs";
import { SealClient, SessionKey } from "@mysten/seal";
import { MerkleTree } from "./utils/merkle-tree";
import { chainMerkleRoots } from "./utils/crypto";
import { Transaction } from "@mysten/sui/transactions";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

const FULLNODE_URL = process.env.FULLNODE_URL || "https://fullnode.testnet.sui.io:443";
const PACKAGE_ID = process.env.PACKAGE_ID;
const REGISTRY_ID = process.env.REGISTRY;
const ADMIN_PRIVATE_KEY = process.env.ADMIN_PRIVATE_KEY;
const IOT_DEVICE_SK = process.env.IOT_DEVICE_SK;

// Validate required environment variables
if (!PACKAGE_ID || !REGISTRY_ID || !ADMIN_PRIVATE_KEY || !IOT_DEVICE_SK) {
    console.error("❌ Missing required environment variables:");
    if (!PACKAGE_ID) console.error("  - PACKAGE_ID");
    if (!REGISTRY_ID) console.error("  - REGISTRY");
    if (!ADMIN_PRIVATE_KEY) console.error("  - ADMIN_PRIVATE_KEY");
    if (!IOT_DEVICE_SK) console.error("  - IOT_DEVICE_SK");
    process.exit(1);
}

// Initialize Sui client
const client = new SuiClient({ url: FULLNODE_URL });

// Create keypairs
const { secretKey: deviceSecretKey } = decodeSuiPrivateKey(IOT_DEVICE_SK);
const deviceKeypair = Ed25519Keypair.fromSecretKey(deviceSecretKey);
const deviceAddress = deviceKeypair.getPublicKey().toSuiAddress();

const { secretKey: adminSecretKey } = decodeSuiPrivateKey(ADMIN_PRIVATE_KEY);
const adminKeypair = Ed25519Keypair.fromSecretKey(adminSecretKey);
const adminAddress = adminKeypair.getPublicKey().toSuiAddress();

// Compute DeviceHistory ID
const deviceAddressBytes = bcs.Address.serialize(deviceAddress).toBytes();
const deviceHistoryId = deriveObjectID(REGISTRY_ID!, "address", deviceAddressBytes);

console.log("🔍 History Verification Tool");
console.log("================================");
console.log(`Device Address: ${deviceAddress}`);
console.log(`Admin Address: ${adminAddress}`);
console.log(`DeviceHistory ID: ${deviceHistoryId}`);
console.log("================================\n");

// SEAL client configuration
const sealClient = new SealClient({
    suiClient: client,
    serverConfigs: [
        { objectId: "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75", weight: 1 },
        { objectId: "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8", weight: 1 },
    ],
    verifyKeyServers: false,
});

/**
 * Fetches the current on-chain Merkle root
 */
async function fetchOnChainMerkleRoot(): Promise<string> {
    const deviceHistoryObject = await client.getObject({
        id: deviceHistoryId,
        options: { showContent: true },
    });

    if (!deviceHistoryObject.data?.content || deviceHistoryObject.data.content.dataType !== "moveObject") {
        throw new Error("DeviceHistory object not found");
    }

    const fields = deviceHistoryObject.data.content.fields as any;
    const merkleRootArray = fields.merkle_root as number[];

    if (!merkleRootArray || merkleRootArray.length === 0) {
        return "0".repeat(64); // Empty root
    }

    return Buffer.from(merkleRootArray).toString('hex');
}

/**
 * Fetches all batch timestamps from dynamic fields
 */
async function fetchAllBatchTimestamps(): Promise<number[]> {
    try {
        const dynamicFields = await client.getDynamicFields({
            parentId: deviceHistoryId,
        });

        const timestamps: number[] = [];

        for (const field of dynamicFields.data) {
            if (field.name.type === "u64") {
                timestamps.push(parseInt(field.name.value as string));
            }
        }

        // Sort chronologically
        return timestamps.sort((a, b) => a - b);
    } catch (error) {
        console.error("❌ Error fetching batch timestamps:", error);
        return [];
    }
}

/**
 * Decrypts a batch using SEAL
 */
async function decryptBatch(timestamp: number, encryptedData: number[]): Promise<any> {
    try {
        const encryptedBytes = new Uint8Array(encryptedData);

        // Create key ID (same format as encryption)
        const keyId = REGISTRY_ID!.slice(2) + deviceAddress.slice(2) + timestamp.toString(16).padStart(16, '0');

        // Create session key for admin
        const sessionKey = await SessionKey.create({
            address: adminAddress,
            packageId: PACKAGE_ID!,
            ttlMin: 10,
            suiClient: client,
        });

        const message = sessionKey.getPersonalMessage();
        const { signature } = await adminKeypair.signPersonalMessage(message);
        sessionKey.setPersonalMessageSignature(signature);

        // Create approval transaction
        const tx = new Transaction();
        tx.moveCall({
            target: `${PACKAGE_ID!}::registry::seal_approve`,
            arguments: [
                tx.pure.vector("u8", Array.from(Buffer.from(keyId, 'hex'))),
                tx.pure.address(deviceAddress),
                tx.object(REGISTRY_ID!),
            ]
        });
        const txBytes = await tx.build({ client: client, onlyTransactionKind: true });

        // Decrypt
        const decryptedBytes = await sealClient.decrypt({
            data: encryptedBytes,
            sessionKey,
            txBytes,
        });

        const decryptedString = new TextDecoder().decode(decryptedBytes);
        return JSON.parse(decryptedString);
    } catch (error) {
        console.error(`   ❌ Failed to decrypt batch ${timestamp}:`, error);
        return null;
    }
}

/**
 * Main verification function
 */
async function verifyHistory() {
    try {
        console.log("📋 Step 1: Fetching on-chain Merkle root...\n");
        const onChainRootHex = await fetchOnChainMerkleRoot();
        console.log(`   On-chain root: ${onChainRootHex.slice(0, 32)}...`);
        console.log(`   Full: ${onChainRootHex}\n`);

        console.log("📋 Step 2: Fetching all batch timestamps...\n");
        const timestamps = await fetchAllBatchTimestamps();

        if (timestamps.length === 0) {
            console.log("   ℹ️  No batches found in history");
            return;
        }

        console.log(`   Found ${timestamps.length} batches:`);
        timestamps.forEach((ts, i) => {
            console.log(`   ${i + 1}. ${new Date(ts).toISOString()}`);
        });

        console.log("\n📋 Step 3: Reconstructing cumulative Merkle root...\n");

        let cumulativeRoot = "0".repeat(64); // Start with zero root

        for (let i = 0; i < timestamps.length; i++) {
            const timestamp = timestamps[i];
            console.log(`   ⏳ Processing batch ${i + 1}/${timestamps.length}...`);
            console.log(`      Timestamp: ${timestamp} (${new Date(timestamp).toISOString()})`);

            // Fetch encrypted data
            const dynamicFieldObject = await client.getDynamicFieldObject({
                parentId: deviceHistoryId,
                name: { type: "u64", value: timestamp.toString() },
            });

            if (!dynamicFieldObject.data?.content || dynamicFieldObject.data.content.dataType !== "moveObject") {
                console.error(`      ❌ Failed to fetch batch data`);
                continue;
            }

            const fields = dynamicFieldObject.data.content.fields as any;
            const encryptedData = fields.value as number[];

            console.log(`      Encrypted size: ${encryptedData.length} bytes`);

            // Decrypt batch
            console.log(`      🔓 Decrypting...`);
            const batchData = await decryptBatch(timestamp, encryptedData);

            if (!batchData) {
                console.error(`      ❌ Decryption failed, skipping batch`);
                continue;
            }

            console.log(`      ✅ Decrypted: ${batchData.reading_count} readings`);

            // Build Merkle tree from readings
            const merkleReadings = batchData.readings.map((r: any, idx: number) => ({
                deviceId: deviceAddress,
                timestamp: r.timestamp,
                sensorType: "multi_sensor_snapshot",
                value: r.heart_rate || r.temperature || 0,
                unit: "snapshot",
                sequence: idx,
            }));

            const merkleTree = new MerkleTree(merkleReadings);
            const batchRootHex = merkleTree.getRootHash();

            console.log(`      🌲 Batch Merkle root: ${batchRootHex.slice(0, 16)}...`);

            // Chain with cumulative root (unless it's the first batch)
            const previousRoot = cumulativeRoot;
            const isFirstBatch = i === 0;

            if (isFirstBatch) {
                // First batch: use batch root directly (no chaining)
                cumulativeRoot = batchRootHex;
                console.log(`      🌟 First batch - using batch root directly (no chaining)`);
            } else {
                // Subsequent batches: chain with previous root
                cumulativeRoot = chainMerkleRoots(previousRoot, batchRootHex);
                console.log(`      ⛓️  Chained: Hash(${previousRoot.slice(0, 8)}... + ${batchRootHex.slice(0, 8)}...) = ${cumulativeRoot.slice(0, 16)}...`);
            }
            console.log("");
        }

        console.log("📋 Step 4: Verification Result\n");
        console.log(`   Computed root:  ${cumulativeRoot}`);
        console.log(`   On-chain root:  ${onChainRootHex}`);
        console.log("");

        if (cumulativeRoot === onChainRootHex) {
            console.log("✅ ✅ ✅ VERIFICATION SUCCESSFUL! ✅ ✅ ✅");
            console.log("");
            console.log("   The computed cumulative root matches the on-chain root.");
            console.log("   This proves that ALL historical batches are authentic and unmodified!");
            console.log(`   Verified ${timestamps.length} batches in the chain.`);
        } else {
            console.log("❌ ❌ ❌ VERIFICATION FAILED! ❌ ❌ ❌");
            console.log("");
            console.log("   The computed root does NOT match the on-chain root.");
            console.log("   This indicates data tampering or corruption!");
            console.log("   DO NOT trust this data history.");
        }

    } catch (error) {
        console.error("❌ Fatal error during verification:", error);
        process.exit(1);
    }
}

// Run verification
verifyHistory();
