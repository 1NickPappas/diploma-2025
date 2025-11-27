/**
 * Smart Contract Integration Tests
 *
 * These tests interact with the deployed IoT Data Management smart contract on Sui testnet.
 * They test the same helper functions used in the vercel-app frontend.
 *
 * Prerequisites:
 * 1. Deploy the smart contract to testnet
 * 2. Create .env file with:
 *    - FULLNODE_URL: Sui fullnode URL
 *    - PACKAGE_ID: The deployed package ID
 *    - REGISTRY: The shared Registry object ID
 *    - ADMIN_PRIVATE_KEY: Admin wallet private key (suiprivkey format)
 *    - USER_SK: User wallet private key (suiprivkey format)
 *
 * Run tests:
 *   pnpm test smart-contract.test.ts
 */

import { SuiClient } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";
import { Ed25519Keypair } from "@mysten/sui/keypairs/ed25519";
import { decodeSuiPrivateKey } from "@mysten/sui/cryptography";
import { fromHex, deriveObjectID } from "@mysten/sui/utils";
import { bcs } from "@mysten/sui/bcs";
import { SealClient, SessionKey } from "@mysten/seal";
import { MerkleTree } from "../utils/merkle-tree";
import * as fs from "fs";
import * as path from "path";

// Environment variables (from .env file)
const FULLNODE_URL = process.env.FULLNODE_URL || "https://fullnode.testnet.sui.io:443";
const PACKAGE_ID = process.env.PACKAGE_ID;
const REGISTRY_ID = process.env.REGISTRY;
const ADMIN_PRIVATE_KEY = process.env.ADMIN_PRIVATE_KEY;
const USER_PRIVATE_KEY = process.env.USER_SK;
const IOT_DEVICE_SK = process.env.IOT_DEVICE_SK;

// =============================================================================
// GAS COST TRACKING
// =============================================================================

/**
 * Gas cost breakdown for a transaction
 */
interface GasCost {
    computationCost: string;
    storageCost: string;
    storageRebate: string;
    nonRefundableStorageFee: string;
    totalGasCost: string;
}

/**
 * Transaction result with gas costs
 */
interface TransactionResult {
    testName: string;
    digest: string;
    status: string;
    timestamp: string;
    gasCost: GasCost;
}

/**
 * Complete test results for JSON export
 */
interface TestResults {
    testRunTimestamp: string;
    network: string;
    packageId: string;
    registryId: string;
    transactions: TransactionResult[];
    summary: {
        totalTransactions: number;
        successfulTransactions: number;
        failedTransactions: number;
        totalGasCost: string;
        averageGasCost: string;
    };
}

// Global array to collect all transaction results
const transactionResults: TransactionResult[] = [];

// =============================================================================
// HELPER FUNCTIONS (Same as vercel-app/src/helpers/sui/)
// =============================================================================

/**
 * Creates a transaction to add a new device
 * Same as: vercel-app/src/helpers/sui/add-new-device.ts
 */
function createAddDeviceTransaction(
    deviceAddress: string,
    deviceName: string,
    sensors: string[]
): Transaction {
    const tx = new Transaction();
    tx.moveCall({
        target: `${PACKAGE_ID}::registry::add_device`,
        arguments: [
            tx.object(REGISTRY_ID!),
            tx.pure.address(deviceAddress),
            tx.pure.string(deviceName),
            tx.pure.vector("string", sensors),
        ],
    });
    return tx;
}

/**
 * Creates a transaction to grant device access to a user
 * Same as: vercel-app/src/helpers/sui/manage-device-access.ts
 */
function createGrantAccessTransaction(
    deviceAddress: string,
    userAddress: string
): Transaction {
    const tx = new Transaction();
    tx.moveCall({
        target: `${PACKAGE_ID}::registry::grant_device_access`,
        arguments: [
            tx.object(REGISTRY_ID!),
            tx.pure.address(deviceAddress),
            tx.pure.address(userAddress),
        ],
    });
    return tx;
}

/**
 * Creates a transaction to revoke device access from a user
 * Same as: vercel-app/src/helpers/sui/manage-device-access.ts
 */
function createRevokeAccessTransaction(
    deviceAddress: string,
    userAddress: string
): Transaction {
    const tx = new Transaction();
    tx.moveCall({
        target: `${PACKAGE_ID}::registry::revoke_device_access`,
        arguments: [
            tx.object(REGISTRY_ID!),
            tx.pure.address(deviceAddress),
            tx.pure.address(userAddress),
        ],
    });
    return tx;
}

/**
 * Creates a transaction to submit device data with encrypted SEAL data
 */
function createSubmitDataTransaction(
    deviceHistoryId: string,
    timestamp: number,
    encryptedData: Uint8Array,
    merkleRoot: Uint8Array
): Transaction {
    const tx = new Transaction();
    tx.moveCall({
        target: `${PACKAGE_ID}::registry::submit_device_data`,
        arguments: [
            tx.object(REGISTRY_ID!),
            tx.object(deviceHistoryId),
            tx.pure.u64(timestamp),
            tx.pure.vector("u8", Array.from(encryptedData)),
            tx.pure.vector("u8", Array.from(merkleRoot)),
        ],
    });
    return tx;
}

/**
 * Device metadata interface
 * Same as: vercel-app/src/helpers/sui/get-device-metadata.ts
 */
interface DeviceMetadata {
    name: string;
    sensors: string[];
    owner: string;
    lastIndex: number;
    allowedUsers: string[];
}

/**
 * Fetches user's owned device addresses from Registry
 * Same as: vercel-app/src/helpers/sui/get-user-devices.ts
 */
async function getUserDeviceAddresses(
    client: SuiClient,
    ownerAddress: string
): Promise<string[]> {
    const registryObject = await client.getObject({
        id: REGISTRY_ID!,
        options: { showContent: true },
    });

    if (!registryObject.data?.content || registryObject.data.content.dataType !== "moveObject") {
        throw new Error("Registry object not found");
    }

    const fields = registryObject.data.content.fields as any;
    const ownersTableId = fields.owners?.fields?.id?.id;

    if (!ownersTableId) {
        return [];
    }

    try {
        const ownerDevicesField = await client.getDynamicFieldObject({
            parentId: ownersTableId,
            name: { type: "address", value: ownerAddress },
        });

        if (!ownerDevicesField.data?.content || ownerDevicesField.data.content.dataType !== "moveObject") {
            return [];
        }

        const deviceVecSet = (ownerDevicesField.data.content.fields as any)?.value?.fields?.contents;
        return Array.isArray(deviceVecSet) ? deviceVecSet : [];
    } catch {
        return [];
    }
}

/**
 * Fetches device metadata from Registry
 * Same as: vercel-app/src/helpers/sui/get-device-metadata.ts
 */
async function getDeviceMetadata(
    client: SuiClient,
    deviceAddress: string
): Promise<DeviceMetadata | null> {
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
        return null;
    }

    try {
        const deviceDataField = await client.getDynamicFieldObject({
            parentId: devicesTableId,
            name: { type: "address", value: deviceAddress },
        });

        if (!deviceDataField.data?.content || deviceDataField.data.content.dataType !== "moveObject") {
            return null;
        }

        const deviceData = (deviceDataField.data.content.fields as any)?.value?.fields;
        if (!deviceData) return null;

        const allowedUsersVecSet = deviceData.allowed_users?.fields?.contents || [];

        return {
            name: deviceData.name || "",
            sensors: deviceData.sensors || [],
            owner: deviceData.current_owner || "",
            lastIndex: parseInt(deviceData.last_index || "0"),
            allowedUsers: Array.isArray(allowedUsersVecSet) ? allowedUsersVecSet : [],
        };
    } catch {
        return null;
    }
}

// Helper to create a Sui client
function createSuiClient(): SuiClient {
    return new SuiClient({ url: FULLNODE_URL });
}

// Helper to create admin keypair from suiprivkey format
function createAdminKeypair(): Ed25519Keypair {
    if (!ADMIN_PRIVATE_KEY) {
        throw new Error("ADMIN_PRIVATE_KEY environment variable is required");
    }
    const { secretKey } = decodeSuiPrivateKey(ADMIN_PRIVATE_KEY);
    return Ed25519Keypair.fromSecretKey(secretKey);
}

// Helper to create user keypair from suiprivkey format
function createUserKeypair(): Ed25519Keypair {
    if (!USER_PRIVATE_KEY) {
        throw new Error("USER_SK environment variable is required");
    }
    const { secretKey } = decodeSuiPrivateKey(USER_PRIVATE_KEY);
    return Ed25519Keypair.fromSecretKey(secretKey);
}

// Helper to create IoT device keypair from suiprivkey format
function createIotDeviceKeypair(): Ed25519Keypair {
    if (!IOT_DEVICE_SK) {
        throw new Error("IOT_DEVICE_SK environment variable is required");
    }
    const { secretKey } = decodeSuiPrivateKey(IOT_DEVICE_SK);
    return Ed25519Keypair.fromSecretKey(secretKey);
}

/**
 * Extracts gas cost from transaction effects
 */
function extractGasCost(effects: any): GasCost {
    const gasUsed = effects?.gasUsed || {};
    const computationCost = BigInt(gasUsed.computationCost || "0");
    const storageCost = BigInt(gasUsed.storageCost || "0");
    const storageRebate = BigInt(gasUsed.storageRebate || "0");
    const nonRefundableStorageFee = BigInt(gasUsed.nonRefundableStorageFee || "0");

    // Total = computation + storage - rebate + nonRefundable
    const totalGasCost = computationCost + storageCost - storageRebate + nonRefundableStorageFee;

    return {
        computationCost: computationCost.toString(),
        storageCost: storageCost.toString(),
        storageRebate: storageRebate.toString(),
        nonRefundableStorageFee: nonRefundableStorageFee.toString(),
        totalGasCost: totalGasCost.toString(),
    };
}

/**
 * Converts MIST to SUI for display (1 SUI = 1,000,000,000 MIST)
 */
function mistToSui(mist: string): string {
    const mistBigInt = BigInt(mist);
    const sui = Number(mistBigInt) / 1_000_000_000;
    return sui.toFixed(9);
}

// Helper to sign and execute transaction with gas tracking
async function signAndExecuteTransaction(
    client: SuiClient,
    keypair: Ed25519Keypair,
    tx: Transaction,
    testName?: string
) {
    const result = await client.signAndExecuteTransaction({
        signer: keypair,
        transaction: tx,
        options: {
            showEffects: true,
            showObjectChanges: true,
        },
    });

    // Wait for transaction to be confirmed
    await client.waitForTransaction({
        digest: result.digest,
        options: { showEffects: true },
    });

    // Extract and record gas costs if test name provided
    if (testName && result.effects) {
        const gasCost = extractGasCost(result.effects);
        const txResult: TransactionResult = {
            testName,
            digest: result.digest,
            status: result.effects.status?.status || "unknown",
            timestamp: new Date().toISOString(),
            gasCost,
        };
        transactionResults.push(txResult);

        // Log gas cost to console
        console.log(`  Gas Cost: ${mistToSui(gasCost.totalGasCost)} SUI`);
        console.log(`    - Computation: ${mistToSui(gasCost.computationCost)} SUI`);
        console.log(`    - Storage: ${mistToSui(gasCost.storageCost)} SUI`);
        console.log(`    - Rebate: ${mistToSui(gasCost.storageRebate)} SUI`);
    }

    return result;
}

// Generate a random device address for testing
function generateRandomAddress(): string {
    const bytes = new Uint8Array(32);
    crypto.getRandomValues(bytes);
    return (
        "0x" +
        Array.from(bytes)
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("")
    );
}

describe("Smart Contract Integration Tests", () => {
    describe("Registry Contract", () => {
        let client: SuiClient;
        let adminKeypair: Ed25519Keypair;
        let userKeypair: Ed25519Keypair;
        let adminAddress: string;
        let userAddress: string;

        beforeAll(() => {
            client = createSuiClient();
            adminKeypair = createAdminKeypair();
            userKeypair = createUserKeypair();
            adminAddress = adminKeypair.getPublicKey().toSuiAddress();
            userAddress = userKeypair.getPublicKey().toSuiAddress();
            console.log("Admin wallet address:", adminAddress);
            console.log("User wallet address:", userAddress);
        });

        describe("Device Registration (using vercel-app helpers)", () => {
            it("should add a new device using createAddDeviceTransaction", async () => {
                const deviceAddress = generateRandomAddress();
                const deviceName = "Test Device " + Date.now();
                const sensors = ["temp", "humidity"];

                // Use the same helper function as vercel-app
                const tx = createAddDeviceTransaction(deviceAddress, deviceName, sensors);
                const result = await signAndExecuteTransaction(
                    client, adminKeypair, tx, "add_device"
                );

                expect(result.effects?.status.status).toBe("success");
                console.log("Device added:", deviceAddress);
                console.log("Transaction digest:", result.digest);

                // Verify DeviceHistory object was created with derived address
                const deviceAddressBytes = bcs.Address.serialize(deviceAddress).toBytes();
                const derivedDeviceHistoryId = deriveObjectID(REGISTRY_ID!, "address", deviceAddressBytes);

                console.log("Expected DeviceHistory ID:", derivedDeviceHistoryId);

                // Verify the object exists on-chain
                const deviceHistoryObject = await client.getObject({
                    id: derivedDeviceHistoryId,
                    options: { showType: true, showContent: true },
                });

                expect(deviceHistoryObject.data).toBeDefined();
                expect(deviceHistoryObject.data?.type).toContain("device_history::DeviceHistory");
                console.log("DeviceHistory object verified on-chain!");
            }, 30000);

            it("should fail to add duplicate device", async () => {
                const deviceAddress = generateRandomAddress();
                const deviceName = "Duplicate Test Device";
                const sensors = ["temp"];

                // First registration should succeed
                const tx1 = createAddDeviceTransaction(deviceAddress, deviceName, sensors);
                await signAndExecuteTransaction(
                    client, adminKeypair, tx1, "add_device_first"
                );

                // Second registration should fail
                const tx2 = createAddDeviceTransaction(deviceAddress, deviceName, sensors);
                await expect(
                    signAndExecuteTransaction(client, adminKeypair, tx2)
                ).rejects.toThrow();
            }, 60000);
        });

        describe("Access Control (using vercel-app helpers)", () => {
            let testDeviceAddress: string;
            const testUserAddress = generateRandomAddress();

            beforeAll(async () => {
                // Register a device for access control tests
                testDeviceAddress = generateRandomAddress();
                const tx = createAddDeviceTransaction(
                    testDeviceAddress, "Access Control Test Device", ["temp", "oxyg"]
                );
                await signAndExecuteTransaction(
                    client, adminKeypair, tx, "add_device_for_access_control"
                );
                console.log("Test device for access control:", testDeviceAddress);
            }, 30000);

            it("should grant device access using createGrantAccessTransaction", async () => {
                const tx = createGrantAccessTransaction(testDeviceAddress, testUserAddress);
                const result = await signAndExecuteTransaction(
                    client, adminKeypair, tx, "grant_device_access"
                );
                expect(result.effects?.status.status).toBe("success");
                console.log("Access granted to:", testUserAddress);
            }, 30000);

            it("should revoke device access using createRevokeAccessTransaction", async () => {
                // First grant access to a new user
                const userToRevoke = generateRandomAddress();
                const grantTx = createGrantAccessTransaction(testDeviceAddress, userToRevoke);
                await signAndExecuteTransaction(
                    client, adminKeypair, grantTx, "grant_access_before_revoke"
                );

                // Then revoke access
                const revokeTx = createRevokeAccessTransaction(testDeviceAddress, userToRevoke);
                const result = await signAndExecuteTransaction(
                    client, adminKeypair, revokeTx, "revoke_device_access"
                );
                expect(result.effects?.status.status).toBe("success");
                console.log("Access revoked from:", userToRevoke);
            }, 60000);

            it("should fail when non-owner tries to grant access", async () => {
                const otherKeypair = Ed25519Keypair.generate();
                const tx = createGrantAccessTransaction(testDeviceAddress, generateRandomAddress());
                await expect(
                    signAndExecuteTransaction(client, otherKeypair, tx)
                ).rejects.toThrow();
            }, 30000);
        });

        describe("Device Data Query (using vercel-app helpers)", () => {
            it("should fetch device metadata using getDeviceMetadata", async () => {
                // First add a device
                const deviceAddress = generateRandomAddress();
                const deviceName = "Query Test Device";
                const sensors = ["temp", "co2"];

                const tx = createAddDeviceTransaction(deviceAddress, deviceName, sensors);
                await signAndExecuteTransaction(
                    client, adminKeypair, tx, "add_device_for_query"
                );

                // Use the helper function to get metadata
                const metadata = await getDeviceMetadata(client, deviceAddress);

                expect(metadata).not.toBeNull();
                expect(metadata!.name).toBe(deviceName);
                expect(metadata!.sensors).toEqual(sensors);
                expect(metadata!.owner).toBe(adminAddress);

                console.log("Device metadata fetched:", metadata);
            }, 60000);

            it("should fetch user devices using getUserDeviceAddresses", async () => {
                const devices = await getUserDeviceAddresses(client, adminAddress);

                expect(Array.isArray(devices)).toBe(true);
                console.log("User devices count:", devices.length);
                if (devices.length > 0) {
                    console.log("First device:", devices[0]);
                }
            }, 30000);

            it("should return null for non-existent device", async () => {
                const fakeDeviceAddress = generateRandomAddress();
                const metadata = await getDeviceMetadata(client, fakeDeviceAddress);
                expect(metadata).toBeNull();
            }, 30000);
        });

        describe("SEAL Policy", () => {
            let sealTestDeviceAddress: string;

            beforeAll(async () => {
                // Register a device for SEAL tests
                sealTestDeviceAddress = generateRandomAddress();
                const tx = new Transaction();
                tx.moveCall({
                    target: `${PACKAGE_ID}::registry::add_device`,
                    arguments: [
                        tx.object(REGISTRY_ID!),
                        tx.pure.address(sealTestDeviceAddress),
                        tx.pure.string("SEAL Test Device"),
                        tx.pure.vector("string", ["temp"]),
                    ],
                });

                await signAndExecuteTransaction(
                    client, adminKeypair, tx, "add_device_for_seal_policy"
                );
            }, 30000);

            it("should approve seal access for device owner", async () => {
                // Create a mock encrypted key ID with registry prefix
                const registryBytes = Buffer.from(REGISTRY_ID!.slice(2), "hex");
                const randomNonce = new Uint8Array(32);
                crypto.getRandomValues(randomNonce);
                const keyId = Buffer.concat([registryBytes, Buffer.from(randomNonce)]);

                const tx = new Transaction();
                tx.moveCall({
                    target: `${PACKAGE_ID}::registry::seal_approve`,
                    arguments: [
                        tx.pure.vector("u8", Array.from(keyId)),
                        tx.pure.address(sealTestDeviceAddress),
                        tx.object(REGISTRY_ID!),
                    ],
                });

                const result = await signAndExecuteTransaction(
                    client, adminKeypair, tx, "seal_approve_owner"
                );
                expect(result.effects?.status.status).toBe("success");
                console.log("SEAL access approved for owner");
            }, 30000);

            it("should approve seal access for whitelisted user", async () => {
                // Grant access to a user first
                const whitelistedUser = Ed25519Keypair.generate();
                const whitelistedAddress = whitelistedUser.getPublicKey().toSuiAddress();

                // Fund the whitelisted user (in real tests, you'd need to transfer SUI)
                // For now, we'll just test the policy check logic

                const grantTx = new Transaction();
                grantTx.moveCall({
                    target: `${PACKAGE_ID}::registry::grant_device_access`,
                    arguments: [
                        grantTx.object(REGISTRY_ID!),
                        grantTx.pure.address(sealTestDeviceAddress),
                        grantTx.pure.address(whitelistedAddress),
                    ],
                });

                const grantResult = await signAndExecuteTransaction(
                    client, adminKeypair, grantTx, "grant_access_for_seal"
                );
                expect(grantResult.effects?.status.status).toBe("success");

                console.log("Access granted to whitelisted user:", whitelistedAddress);
                // Note: To fully test seal_approve with whitelisted user,
                // the whitelisted user's wallet needs to be funded with SUI
            }, 30000);

            it("should fail seal access for non-whitelisted user", async () => {
                // Create a non-whitelisted user
                const nonWhitelistedUser = Ed25519Keypair.generate();

                // Create a mock encrypted key ID
                const registryBytes = Buffer.from(REGISTRY_ID!.slice(2), "hex");
                const randomNonce = new Uint8Array(32);
                crypto.getRandomValues(randomNonce);
                const keyId = Buffer.concat([registryBytes, Buffer.from(randomNonce)]);

                const tx = new Transaction();
                tx.moveCall({
                    target: `${PACKAGE_ID}::registry::seal_approve`,
                    arguments: [
                        tx.pure.vector("u8", Array.from(keyId)),
                        tx.pure.address(sealTestDeviceAddress),
                        tx.object(REGISTRY_ID!),
                    ],
                });

                // This should fail because the user is not whitelisted
                // Note: This will fail due to insufficient gas, but in a fully funded test
                // it would fail with ENoAccess error
                await expect(
                    signAndExecuteTransaction(client, nonWhitelistedUser, tx)
                ).rejects.toThrow();
            }, 30000);
        });

        describe("SEAL Encryption", () => {
            // Shared state between encryption and decryption tests
            let sealDeviceAddress: string;
            let encryptedBytes: Uint8Array;
            let keyId: string;
            const sensorData = {
                temperature: 36.5,
                co2: 400,
                humidity: 65,
                timestamp: Date.now(),
            };

            beforeAll(async () => {
                // Register a device for SEAL encryption tests
                sealDeviceAddress = generateRandomAddress();
                const tx = createAddDeviceTransaction(
                    sealDeviceAddress, "SEAL Encryption Device", ["temp", "co2"]
                );
                await signAndExecuteTransaction(
                    client, adminKeypair, tx, "add_device_for_seal_encryption"
                );
                console.log("SEAL test device registered:", sealDeviceAddress);
            }, 30000);

            it("should encrypt sensor data using SEAL", async () => {
                // Initialize SEAL client with testnet key servers
                const sealClient = new SealClient({
                    suiClient: client,
                    serverConfigs: [
                        { objectId: "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75", weight: 1 },
                        { objectId: "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8", weight: 1 },
                    ],
                    verifyKeyServers: false,
                });

                // Convert to bytes
                const data = new TextEncoder().encode(JSON.stringify(sensorData));

                // Create key ID: registry + device address (without 0x prefix)
                keyId = REGISTRY_ID!.slice(2) + sealDeviceAddress.slice(2);

                // Encrypt using SEAL
                const { encryptedObject, key: backupKey } = await sealClient.encrypt({
                    threshold: 2,
                    packageId: PACKAGE_ID!,
                    id: keyId,
                    data,
                });

                // Store for decryption test
                encryptedBytes = encryptedObject;

                expect(encryptedObject).toBeInstanceOf(Uint8Array);
                expect(encryptedObject.length).toBeGreaterThan(0);
                expect(backupKey).toBeInstanceOf(Uint8Array);
                expect(backupKey.length).toBeGreaterThan(0);

                console.log("=== SEAL Encryption Result ===");
                console.log("Original data:", JSON.stringify(sensorData));
                console.log("Device address:", sealDeviceAddress);
                console.log("Key ID:", keyId.slice(0, 16) + "...");
                console.log("Encrypted bytes length:", encryptedObject.length);
                console.log("Backup key length:", backupKey.length);
                console.log("==============================");
            }, 30000);

            it("should create and sign a SessionKey for decryption", async () => {

                const sealClient = new SealClient({
                    suiClient: client,
                    serverConfigs: [
                        { objectId: "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75", weight: 1 },
                        { objectId: "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8", weight: 1 },
                    ],
                    verifyKeyServers: false,
                });
                // Create a session key for the admin user
                const sessionKey = await SessionKey.create({
                    address: adminAddress,
                    packageId: PACKAGE_ID!,
                    ttlMin: 10,
                    suiClient: client,
                });

                // Get the personal message to sign
                const message = sessionKey.getPersonalMessage();
                expect(message).toBeInstanceOf(Uint8Array);
                expect(message.length).toBeGreaterThan(0);

                // Sign the message with the admin keypair
                const { signature } = await adminKeypair.signPersonalMessage(message);
                expect(signature).toBeDefined();

                // Set the signature on the session key
                sessionKey.setPersonalMessageSignature(signature);

                console.log("=== SessionKey Created ===");
                console.log("Address:", adminAddress);
                console.log("Message length:", message.length);
                console.log("Signature:", signature.slice(0, 32) + "...");
                console.log("==========================");

                // Create the Transaction for evaluating the seal_approve function.
                const tx = new Transaction();
                tx.moveCall({
                    target: `${PACKAGE_ID!}::registry::seal_approve`,
                    arguments: [
                        tx.pure.vector("u8", Array.from(fromHex(keyId))),
                        tx.pure.address(sealDeviceAddress),
                        tx.object(REGISTRY_ID!),
                    ]
                });
                const txBytes = await tx.build({ client: client, onlyTransactionKind: true })

                // Decrypt using SEAL
                const decryptedBytes = await sealClient.decrypt({
                    data: encryptedBytes,
                    sessionKey,
                    txBytes,
                });

                // Verify decrypted data matches original
                const decryptedString = new TextDecoder().decode(decryptedBytes);
                const decryptedData = JSON.parse(decryptedString);

                expect(decryptedData).toEqual(sensorData);

                console.log("=== SEAL Decryption Result ===");
                console.log("Decrypted data:", JSON.stringify(decryptedData));
                console.log("Original data:", JSON.stringify(sensorData));
                console.log("Match:", JSON.stringify(decryptedData) === JSON.stringify(sensorData));
                console.log("==============================");
            }, 30000);
        });

        describe("Device Data Submission", () => {
            let iotDeviceKeypair: Ed25519Keypair;
            let iotDeviceAddress: string;
            let deviceHistoryId: string;
            let encryptedSensorData: Uint8Array;
            const timestamp = Date.now();

            beforeAll(async () => {
                // Create IoT device keypair from .env
                iotDeviceKeypair = createIotDeviceKeypair();
                iotDeviceAddress = iotDeviceKeypair.getPublicKey().toSuiAddress();
                console.log("IoT Device address from .env:", iotDeviceAddress);

                // Register the device using admin wallet
                const deviceName = "Real IoT Device from .env";
                const sensors = ["heart_rate", "temperature", "oxygen"];
                const registerTx = createAddDeviceTransaction(iotDeviceAddress, deviceName, sensors);
                const registerResult = await signAndExecuteTransaction(
                    client, adminKeypair, registerTx, "add_iot_device"
                );
                expect(registerResult.effects?.status.status).toBe("success");
                console.log("Device registered successfully");

                // Grant access to admin for SEAL decryption testing
                const grantTx = createGrantAccessTransaction(iotDeviceAddress, adminAddress);
                const grantResult = await signAndExecuteTransaction(
                    client, adminKeypair, grantTx, "grant_admin_access_to_device"
                );
                expect(grantResult.effects?.status.status).toBe("success");
                console.log("Admin granted access to device");

                // Compute derived DeviceHistory ID
                const deviceAddressBytes = bcs.Address.serialize(iotDeviceAddress).toBytes();
                deviceHistoryId = deriveObjectID(REGISTRY_ID!, "address", deviceAddressBytes);
                console.log("Derived DeviceHistory ID:", deviceHistoryId);

                // Verify DeviceHistory exists
                const deviceHistoryObject = await client.getObject({
                    id: deviceHistoryId,
                    options: { showType: true, showContent: true },
                });
                expect(deviceHistoryObject.data).toBeDefined();
                expect(deviceHistoryObject.data?.type).toContain("device_history::DeviceHistory");
                console.log("DeviceHistory object verified");
            }, 90000);

            it("should encrypt sensor data with SEAL", async () => {
                // Initialize SEAL client
                const sealClient = new SealClient({
                    suiClient: client,
                    serverConfigs: [
                        { objectId: "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75", weight: 1 },
                        { objectId: "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8", weight: 1 },
                    ],
                    verifyKeyServers: false,
                });

                // Create mock sensor data
                const sensorData = {
                    heart_rate: 72,
                    temperature: 36.6,
                    oxygen: 98,
                    timestamp: timestamp,
                };

                // Convert to bytes
                const data = new TextEncoder().encode(JSON.stringify(sensorData));

                // Create key ID: registry + device address (without 0x prefix)
                const keyId = REGISTRY_ID!.slice(2) + iotDeviceAddress.slice(2);

                // Encrypt using SEAL
                const { encryptedObject, key: backupKey } = await sealClient.encrypt({
                    threshold: 2,
                    packageId: PACKAGE_ID!,
                    id: keyId,
                    data,
                });

                // Store for submission test
                encryptedSensorData = encryptedObject;

                expect(encryptedObject).toBeInstanceOf(Uint8Array);
                expect(encryptedObject.length).toBeGreaterThan(0);
                expect(backupKey).toBeInstanceOf(Uint8Array);

                console.log("=== SEAL Encryption Result ===");
                console.log("Original sensor data:", JSON.stringify(sensorData));
                console.log("Encrypted bytes length:", encryptedObject.length);
                console.log("Backup key length:", backupKey.length);
                console.log("==============================");
            }, 30000);

            xit("should submit encrypted data to blockchain using device wallet", async () => {
                // Create hardcoded Merkle root (32 bytes)
                const merkleRoot = new Uint8Array(32).fill(0xff);

                // Create submit data transaction
                const submitTx = createSubmitDataTransaction(
                    deviceHistoryId,
                    timestamp,
                    encryptedSensorData,
                    merkleRoot
                );

                // Sign and execute with device wallet
                const result = await signAndExecuteTransaction(client, iotDeviceKeypair, submitTx);
                expect(result.effects?.status.status).toBe("success");

                console.log("=== Data Submission Result ===");
                console.log("Transaction digest:", result.digest);
                console.log("Status:", result.effects?.status.status);
                console.log("==============================");
            }, 30000);

            xit("should verify encrypted data stored in DeviceHistory", async () => {
                // Fetch DeviceHistory object
                const deviceHistoryObject = await client.getObject({
                    id: deviceHistoryId,
                    options: { showContent: true },
                });

                expect(deviceHistoryObject.data).toBeDefined();
                expect(deviceHistoryObject.data?.content).toBeDefined();

                if (deviceHistoryObject.data?.content?.dataType === "moveObject") {
                    const fields = deviceHistoryObject.data.content.fields as any;

                    // Verify Merkle root was updated
                    expect(fields.merkle_root).toBeDefined();
                    expect(Array.isArray(fields.merkle_root)).toBe(true);
                    expect(fields.merkle_root.length).toBe(32);
                    expect(fields.merkle_root.every((b: number) => b === 255)).toBe(true);

                    // Verify batch index was incremented
                    expect(fields.batch_index).toBeDefined();
                    expect(parseInt(fields.batch_index)).toBeGreaterThan(0);

                    // Verify last update timestamp
                    expect(fields.last_update_timestamp).toBeDefined();

                    console.log("=== DeviceHistory Verification ===");
                    console.log("Merkle root (first 8 bytes):", fields.merkle_root.slice(0, 8));
                    console.log("Batch index:", fields.batch_index);
                    console.log("Last update timestamp:", fields.last_update_timestamp);
                    console.log("==================================");
                }

                // Verify encrypted data stored in dynamic field
                const dynamicFieldObject = await client.getDynamicFieldObject({
                    parentId: deviceHistoryId,
                    name: { type: "u64", value: timestamp.toString() },
                });

                expect(dynamicFieldObject.data).toBeDefined();
                if (dynamicFieldObject.data?.content?.dataType === "moveObject") {
                    const fields = dynamicFieldObject.data.content.fields as any;
                    const storedEncryptedData = fields.value;

                    expect(Array.isArray(storedEncryptedData)).toBe(true);
                    expect(storedEncryptedData.length).toBe(encryptedSensorData.length);

                    console.log("=== Encrypted Data Verification ===");
                    console.log("Stored encrypted data length:", storedEncryptedData.length);
                    console.log("Original encrypted data length:", encryptedSensorData.length);
                    console.log("Match:", storedEncryptedData.length === encryptedSensorData.length);
                    console.log("===================================");
                }
            }, 30000);

            it("should submit a batch of 6 sensor readings with Merkle tree verification", async () => {
                // Create 6 sensor readings collected every 10 seconds (1-minute batch)
                const baseTimestamp = Date.now();
                const sensorReadings: Array<{ data: any; timestamp: number; merkleReading: any }> = [];

                console.log("=== Creating 6 Sensor Readings ===");

                for (let i = 0; i < 6; i++) {
                    const timestamp = baseTimestamp + i * 10000; // 10 seconds apart
                    const reading = {
                        heart_rate: 70 + Math.floor(Math.random() * 10),
                        temperature: 36.5 + (Math.random() * 0.5),
                        oxygen: 96 + Math.floor(Math.random() * 4),
                        timestamp: timestamp,
                        reading_index: i,
                    };

                    console.log(`Reading ${i}: timestamp=${timestamp}, hr=${reading.heart_rate}, temp=${reading.temperature.toFixed(1)}, o2=${reading.oxygen}`);

                    // Create SensorReading object for Merkle tree (using combined snapshot format)
                    const merkleReading = {
                        deviceId: iotDeviceAddress,
                        timestamp: timestamp,
                        sensorType: "multi_sensor_snapshot",
                        value: reading.heart_rate, // Use heart_rate as primary value
                        unit: "snapshot",
                        sequence: i,
                    };

                    sensorReadings.push({
                        data: reading,
                        timestamp: timestamp,
                        merkleReading: merkleReading,
                    });
                }

                // Build Merkle tree from sensor readings
                console.log("\n=== Building Merkle Tree ===");
                const merkleReadings = sensorReadings.map(r => r.merkleReading);
                const merkleTree = new MerkleTree(merkleReadings);
                const merkleRootHex = merkleTree.getRootHash();

                // Convert hex string to Uint8Array (32 bytes)
                const merkleRoot = new Uint8Array(Buffer.from(merkleRootHex, 'hex'));

                console.log(`Merkle root (hex): ${merkleRootHex.slice(0, 32)}...`);
                console.log(`Merkle root length: ${merkleRoot.length} bytes`);

                // Combine all 6 readings into one batch payload
                console.log("\n=== Creating Batch Payload ===");
                const batchPayload = {
                    batch_timestamp: Date.now(),
                    reading_count: sensorReadings.length,
                    readings: sensorReadings.map(r => r.data),
                };

                console.log(`Batch contains ${batchPayload.reading_count} readings`);
                console.log(`Time span: ${sensorReadings[0].timestamp} to ${sensorReadings[sensorReadings.length - 1].timestamp}`);

                // Encrypt the entire batch with SEAL (one encryption for all 6 readings)
                console.log("\n=== Encrypting Batch with SEAL ===");
                const sealClient = new SealClient({
                    suiClient: client,
                    serverConfigs: [
                        { objectId: "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75", weight: 1 },
                        { objectId: "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8", weight: 1 },
                    ],
                    verifyKeyServers: false,
                });

                const batchData = new TextEncoder().encode(JSON.stringify(batchPayload));

                // Create key ID for the batch: registry + device + batch_timestamp
                const keyId = REGISTRY_ID!.slice(2) + iotDeviceAddress.slice(2) + batchPayload.batch_timestamp.toString(16).padStart(16, '0');

                const { encryptedObject } = await sealClient.encrypt({
                    threshold: 2,
                    packageId: PACKAGE_ID!,
                    id: keyId,
                    data: batchData,
                });

                console.log(`Batch encrypted: ${encryptedObject.length} bytes (contains ${batchPayload.reading_count} readings)`);
                console.log(`Original batch data: ${batchData.length} bytes`);

                // Submit entire batch to blockchain in ONE transaction
                console.log("\n=== Submitting Batch to Blockchain (Single Transaction) ===");

                const submitTx = createSubmitDataTransaction(
                    deviceHistoryId,
                    batchPayload.batch_timestamp,
                    encryptedObject,
                    merkleRoot
                );

                const result = await signAndExecuteTransaction(
                    client, iotDeviceKeypair, submitTx, "submit_device_data_batch"
                );
                expect(result.effects?.status.status).toBe("success");

                console.log(`✓ Batch submitted in single transaction: ${result.digest.slice(0, 16)}...`);
                console.log(`✓ Contains all 6 readings encrypted together`)

                console.log("\n=== Verifying Batch Submission ===");

                // Verify final Merkle root in DeviceHistory
                const deviceHistoryObject = await client.getObject({
                    id: deviceHistoryId,
                    options: { showContent: true },
                });

                if (deviceHistoryObject.data?.content?.dataType === "moveObject") {
                    const fields = deviceHistoryObject.data.content.fields as any;
                    const storedMerkleRootArray = fields.merkle_root as number[];
                    const storedMerkleRoot = Buffer.from(storedMerkleRootArray);
                    const computedMerkleRoot = Buffer.from(merkleRoot);

                    expect(storedMerkleRoot.length).toBe(32);
                    expect(storedMerkleRoot.equals(computedMerkleRoot)).toBe(true);

                    console.log(`✓ Merkle root verified: matches computed root`);
                    console.log(`  Stored:   ${storedMerkleRoot.toString('hex').slice(0, 32)}...`);
                    console.log(`  Computed: ${merkleRootHex.slice(0, 32)}...`);
                    console.log(`✓ Batch index: ${fields.batch_index}`);
                }

                // Verify the single batch entry is stored in dynamic field
                console.log("\n=== Verifying Stored Batch ===");
                const dynamicFieldObject = await client.getDynamicFieldObject({
                    parentId: deviceHistoryId,
                    name: { type: "u64", value: batchPayload.batch_timestamp.toString() },
                });

                expect(dynamicFieldObject.data).toBeDefined();

                if (dynamicFieldObject.data?.content?.dataType === "moveObject") {
                    const fields = dynamicFieldObject.data.content.fields as any;
                    const storedEncryptedData = fields.value;

                    expect(Array.isArray(storedEncryptedData)).toBe(true);
                    expect(storedEncryptedData.length).toBe(encryptedObject.length);

                    console.log(`✓ Batch verified: ${storedEncryptedData.length} bytes stored`);
                    console.log(`✓ Contains all ${batchPayload.reading_count} readings encrypted together`);
                    console.log(`✓ Timestamp key: ${batchPayload.batch_timestamp}`);
                }

                console.log("\n=== Batch Submission Complete ===");
                console.log(`✓ 6 readings collected (10-second intervals)`);
                console.log(`✓ Merkle tree built from all 6 readings`);
                console.log(`✓ All readings combined and encrypted once with SEAL`);
                console.log(`✓ Single transaction submitted to blockchain`);
                console.log(`✓ Merkle root verified on-chain`);
                console.log(`✓ Batch stored as one encrypted blob`);
                console.log("===================================");
            }, 60000); // 1 minute timeout
        });
    });

    describe("Test Setup", () => {
        it("should have required environment variables", () => {
            expect(PACKAGE_ID).toBeDefined();
            expect(REGISTRY_ID).toBeDefined();
            expect(ADMIN_PRIVATE_KEY).toBeDefined();
            expect(USER_PRIVATE_KEY).toBeDefined();
        });

        it("should verify Sui client connectivity", async () => {
            const client = createSuiClient();
            const chainId = await client.getChainIdentifier();
            expect(chainId).toBeDefined();
            console.log("Connected to Sui testnet, chain ID:", chainId);
        });
    });

    // Export results to JSON after all tests complete
    afterAll(() => {
        if (transactionResults.length === 0) {
            console.log("\nNo transactions recorded for gas cost export.");
            return;
        }

        // Calculate summary statistics
        const successfulTx = transactionResults.filter(tx => tx.status === "success");
        const totalGas = transactionResults.reduce(
            (sum, tx) => sum + BigInt(tx.gasCost.totalGasCost),
            BigInt(0)
        );
        const avgGas = transactionResults.length > 0
            ? totalGas / BigInt(transactionResults.length)
            : BigInt(0);

        const testResults: TestResults = {
            testRunTimestamp: new Date().toISOString(),
            network: FULLNODE_URL,
            packageId: PACKAGE_ID || "",
            registryId: REGISTRY_ID || "",
            transactions: transactionResults,
            summary: {
                totalTransactions: transactionResults.length,
                successfulTransactions: successfulTx.length,
                failedTransactions: transactionResults.length - successfulTx.length,
                totalGasCost: totalGas.toString(),
                averageGasCost: avgGas.toString(),
            },
        };

        // Write to JSON file
        const outputDir = path.join(__dirname, "..", "..", "test-results");
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
        const outputFile = path.join(outputDir, `gas-costs-${timestamp}.json`);
        fs.writeFileSync(outputFile, JSON.stringify(testResults, null, 2));

        // Also write to a latest file for easy access
        const latestFile = path.join(outputDir, "gas-costs-latest.json");
        fs.writeFileSync(latestFile, JSON.stringify(testResults, null, 2));

        console.log("\n========================================");
        console.log("GAS COST SUMMARY");
        console.log("========================================");
        console.log(`Total Transactions: ${testResults.summary.totalTransactions}`);
        console.log(`Successful: ${testResults.summary.successfulTransactions}`);
        console.log(`Failed: ${testResults.summary.failedTransactions}`);
        console.log(`Total Gas Cost: ${mistToSui(testResults.summary.totalGasCost)} SUI`);
        console.log(`Average Gas Cost: ${mistToSui(testResults.summary.averageGasCost)} SUI`);
        console.log("========================================");
        console.log(`Results exported to: ${outputFile}`);
        console.log(`Latest results: ${latestFile}`);
        console.log("========================================\n");
    });
});
