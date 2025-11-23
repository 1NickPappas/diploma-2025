/**
 * IoT Device Data Submitter
 *
 * Continuously submits sensor data from the IoT device to the blockchain:
 * - Fetches registered sensors from the registry
 * - Generates mock sensor readings every 10 seconds
 * - Batches 6 readings (1 minute) with Merkle tree verification
 * - Encrypts batch with SEAL
 * - Submits to blockchain every minute
 *
 * Usage: pnpm device-submit
 */

import { SuiClient } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { deriveObjectID } from "@mysten/sui/utils";
import { bcs } from "@mysten/sui/bcs";
import { SealClient } from "@mysten/seal";
import { MerkleTree } from "./utils/merkle-tree";
import { chainMerkleRoots } from "./utils/crypto";
import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

const FULLNODE_URL = process.env.FULLNODE_URL || "https://fullnode.testnet.sui.io:443";
const PACKAGE_ID = process.env.PACKAGE_ID;
const REGISTRY_ID = process.env.REGISTRY;
const IOT_DEVICE_SK = process.env.IOT_DEVICE_SK;

// Validate required environment variables
if (!PACKAGE_ID || !REGISTRY_ID || !IOT_DEVICE_SK) {
    console.error("❌ Missing required environment variables:");
    if (!PACKAGE_ID) console.error("  - PACKAGE_ID");
    if (!REGISTRY_ID) console.error("  - REGISTRY");
    if (!IOT_DEVICE_SK) console.error("  - IOT_DEVICE_SK");
    process.exit(1);
}

// Initialize Sui client
const client = new SuiClient({ url: FULLNODE_URL });

// Create device keypair
const { secretKey } = decodeSuiPrivateKey(IOT_DEVICE_SK);
const deviceKeypair = Ed25519Keypair.fromSecretKey(secretKey);
const deviceAddress = deviceKeypair.getPublicKey().toSuiAddress();

// Compute DeviceHistory ID
const deviceAddressBytes = bcs.Address.serialize(deviceAddress).toBytes();
const deviceHistoryId = deriveObjectID(REGISTRY_ID!, "address", deviceAddressBytes);

console.log("🚀 IoT Device Data Submitter");
console.log("================================");
console.log(`Device Address: ${deviceAddress}`);
console.log(`DeviceHistory ID: ${deviceHistoryId}`);
console.log(`Network: ${FULLNODE_URL}`);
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
 * Fetches the current Merkle root from DeviceHistory
 * Returns empty string (all zeros) if no root exists yet (first batch)
 */
async function fetchCurrentMerkleRoot(): Promise<string> {
    try {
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
            // No root yet (first batch) - return empty/zero hash
            return "0".repeat(64); // 64 hex chars = 32 bytes of zeros
        }

        // Convert array of bytes to hex string
        return Buffer.from(merkleRootArray).toString('hex');
    } catch (error) {
        console.error("❌ Error fetching current Merkle root:", error);
        throw error;
    }
}

/**
 * Fetches device metadata from the registry
 */
async function fetchDeviceMetadata() {
    try {
        const registryObject = await client.getObject({
            id: REGISTRY_ID!,
            options: { showContent: true },
        });

        if (!registryObject.data?.content || registryObject.data.content.dataType !== "moveObject") {
            throw new Error("Registry object not found");
        }

        const fields = registryObject.data.content.fields as any;
        const devicesTableId = fields.devices?.fields?.id?.id;

        if (!devicesTableId) {
            throw new Error("Devices table not found in registry");
        }

        const deviceDataField = await client.getDynamicFieldObject({
            parentId: devicesTableId,
            name: { type: "address", value: deviceAddress },
        });

        if (!deviceDataField.data?.content || deviceDataField.data.content.dataType !== "moveObject") {
            throw new Error(`Device ${deviceAddress} not registered in registry`);
        }

        const deviceData = (deviceDataField.data.content.fields as any)?.value?.fields;

        return {
            name: deviceData.name || "Unknown Device",
            sensors: deviceData.sensors || [],
            owner: deviceData.current_owner,
        };
    } catch (error) {
        console.error("❌ Error fetching device metadata:", error);
        throw error;
    }
}

/**
 * Generates mock sensor reading based on sensor type
 */
function generateMockReading(sensorType: string): number {
    const mockData: Record<string, { min: number; max: number }> = {
        heart_rate: { min: 60, max: 100 },
        temperature: { min: 36.0, max: 37.5 },
        oxygen: { min: 95, max: 100 },
        blood_pressure_systolic: { min: 110, max: 140 },
        blood_pressure_diastolic: { min: 70, max: 90 },
        humidity: { min: 30, max: 70 },
        co2: { min: 400, max: 1000 },
        temp: { min: 20, max: 30 },
        pressure: { min: 980, max: 1020 },
    };

    const range = mockData[sensorType] || { min: 0, max: 100 };
    return Math.random() * (range.max - range.min) + range.min;
}

/**
 * Collects a batch of 6 sensor readings (simulating 1 minute of data)
 */
function collectBatchReadings(sensors: string[]): any[] {
    const baseTimestamp = Date.now();
    const readings: any[] = [];

    for (let i = 0; i < 6; i++) {
        const timestamp = baseTimestamp + i * 10000; // 10 seconds apart
        const reading: any = {
            timestamp: timestamp,
            reading_index: i,
        };

        // Generate mock data for each sensor
        sensors.forEach(sensor => {
            reading[sensor] = Number(generateMockReading(sensor).toFixed(2));
        });

        readings.push(reading);
    }

    return readings;
}

/**
 * Submits a batch of sensor data to the blockchain
 */
async function submitBatch(sensors: string[]) {
    const startTime = Date.now();
    console.log(`\n⏰ [${new Date().toISOString()}] Starting batch submission...`);

    try {
        // 1. Fetch current Merkle root from blockchain
        console.log("🔗 Fetching current Merkle root...");
        const previousRootHex = await fetchCurrentMerkleRoot();
        const isFirstBatch = previousRootHex === "0".repeat(64);

        if (isFirstBatch) {
            console.log(`   First batch - starting with zero root`);
        } else {
            console.log(`   Previous root: ${previousRootHex.slice(0, 16)}...`);
        }

        // 2. Collect 6 readings
        console.log("📊 Collecting 6 sensor readings...");
        const readings = collectBatchReadings(sensors);

        console.log(`   Sensors: ${sensors.join(", ")}`);
        console.log(`   Reading 0: ${JSON.stringify(readings[0])}`);
        console.log(`   Reading 5: ${JSON.stringify(readings[5])}`);

        // 3. Build Merkle tree from NEW batch only
        console.log("🌲 Building Merkle tree for new batch...");
        const merkleReadings = readings.map((r, i) => ({
            deviceId: deviceAddress,
            timestamp: r.timestamp,
            sensorType: "multi_sensor_snapshot",
            value: r[sensors[0]] || 0, // Use first sensor as primary value
            unit: "snapshot",
            sequence: i,
        }));

        const merkleTree = new MerkleTree(merkleReadings);
        const newBatchRootHex = merkleTree.getRootHash();

        console.log(`   New batch root: ${newBatchRootHex.slice(0, 16)}...`);

        // 4. Chain with previous root to create cumulative root (unless it's the first batch)
        let cumulativeRootHex: string;

        if (isFirstBatch) {
            // First batch: use the batch root directly (no chaining)
            console.log("🌟 First batch - using batch root directly (no chaining)");
            cumulativeRootHex = newBatchRootHex;
        } else {
            // Subsequent batches: chain with previous root
            console.log("⛓️  Chaining Merkle roots...");
            cumulativeRootHex = chainMerkleRoots(previousRootHex, newBatchRootHex);
            console.log(`   Formula: Hash(previous + newBatch)`);
        }

        const cumulativeRoot = new Uint8Array(Buffer.from(cumulativeRootHex, 'hex'));
        console.log(`   Cumulative root: ${cumulativeRootHex.slice(0, 16)}...`);

        // 5. Create batch payload
        const batchTimestamp = Date.now();
        const batchPayload = {
            batch_timestamp: batchTimestamp,
            reading_count: readings.length,
            readings: readings,
            device_address: deviceAddress,
        };

        // 6. Encrypt with SEAL
        console.log("🔐 Encrypting batch with SEAL...");
        const batchData = new TextEncoder().encode(JSON.stringify(batchPayload));
        const keyId = REGISTRY_ID!.slice(2) + deviceAddress.slice(2) + batchTimestamp.toString(16).padStart(16, '0');

        const { encryptedObject } = await sealClient.encrypt({
            threshold: 2,
            packageId: PACKAGE_ID!,
            id: keyId,
            data: batchData,
        });

        console.log(`   Original: ${batchData.length} bytes`);
        console.log(`   Encrypted: ${encryptedObject.length} bytes`);

        // 7. Submit to blockchain with cumulative root
        console.log("📤 Submitting to blockchain...");
        const tx = new Transaction();
        tx.moveCall({
            target: `${PACKAGE_ID}::registry::submit_device_data`,
            arguments: [
                tx.object(REGISTRY_ID!),
                tx.object(deviceHistoryId),
                tx.pure.u64(batchTimestamp),
                tx.pure.vector("u8", Array.from(encryptedObject)),
                tx.pure.vector("u8", Array.from(cumulativeRoot)), // Cumulative root!
            ],
        });

        const result = await client.signAndExecuteTransaction({
            signer: deviceKeypair,
            transaction: tx,
            options: {
                showEffects: true,
                showObjectChanges: true,
            },
        });

        await client.waitForTransaction({
            digest: result.digest,
            options: { showEffects: true },
        });

        const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);

        if (result.effects?.status.status === "success") {
            console.log(`✅ Batch submitted successfully!`);
            console.log(`   TX: ${result.digest}`);
            console.log(`   Cumulative root commits to ALL historical batches`);
            console.log(`   Time: ${elapsed}s`);
        } else {
            console.error(`❌ Transaction failed:`, result.effects?.status);
        }

    } catch (error) {
        console.error("❌ Error submitting batch:", error);
    }
}

/**
 * Main function - runs continuously
 */
async function main() {
    try {
        // Fetch device metadata
        console.log("🔍 Fetching device metadata from registry...");
        const metadata = await fetchDeviceMetadata();

        console.log(`✅ Device found: ${metadata.name}`);
        console.log(`   Owner: ${metadata.owner}`);
        console.log(`   Sensors: ${metadata.sensors.join(", ")}`);

        if (metadata.sensors.length === 0) {
            console.error("❌ No sensors registered for this device!");
            process.exit(1);
        }

        // Submit first batch immediately
        await submitBatch(metadata.sensors);

        // Set up interval for continuous submission (every 1 minute)
        console.log("\n⏰ Starting continuous submission (every 60 seconds)...");
        console.log("   Press Ctrl+C to stop\n");

        setInterval(async () => {
            await submitBatch(metadata.sensors);
        }, 60000); // 60 seconds

    } catch (error) {
        console.error("❌ Fatal error:", error);
        process.exit(1);
    }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log("\n\n👋 Shutting down device data submitter...");
    process.exit(0);
});

// Run the submitter
main();
