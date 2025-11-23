/**
 * SEAL Decryption helper for batch data
 *
 * Handles decryption of SEAL-encrypted sensor data batches
 * Requires user wallet signature to create SessionKey
 */

import { SuiClient } from "@mysten/sui/client";
import { Transaction } from "@mysten/sui/transactions";
import { SealClient, SessionKey } from "@mysten/seal";

const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID;
const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID;

// SEAL key server configuration (testnet)
const SEAL_SERVER_CONFIGS = [
  { objectId: "0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75", weight: 1 },
  { objectId: "0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8", weight: 1 },
];

/**
 * Batch payload structure (decrypted)
 */
export interface BatchPayload {
  batch_timestamp: number;
  reading_count: number;
  readings: SensorReading[];
  device_address: string;
}

/**
 * Individual sensor reading
 */
export interface SensorReading {
  timestamp: number;
  reading_index: number;
  [sensorName: string]: number; // Dynamic sensor values (heart_rate, temperature, etc.)
}

/**
 * Sign a personal message with the user's wallet
 * This is required for SEAL SessionKey creation
 */
async function signPersonalMessage(
  message: Uint8Array,
  signPersonalMessage: (args: { message: Uint8Array }) => Promise<{ signature: string }>
): Promise<string> {
  const result = await signPersonalMessage({ message });
  return result.signature;
}

/**
 * Decrypts a SEAL-encrypted batch
 *
 * @param client - Sui client instance
 * @param encryptedData - Encrypted batch data
 * @param timestamp - Batch timestamp (used to generate key ID)
 * @param deviceAddress - Device that created this batch
 * @param userAddress - Current user's address (for SessionKey)
 * @param signPersonalMessage - Wallet's signPersonalMessage function
 * @returns Decrypted batch payload with sensor readings
 */
export async function decryptBatch(
  client: SuiClient,
  encryptedData: Uint8Array,
  timestamp: number,
  deviceAddress: string,
  userAddress: string,
  signPersonalMessage: (args: { message: Uint8Array }) => Promise<{ signature: string }>
): Promise<BatchPayload> {
  if (!PACKAGE_ID || !REGISTRY_ID) {
    throw new Error("Missing PACKAGE_ID or REGISTRY_ID environment variables");
  }

  // Initialize SEAL client
  const sealClient = new SealClient({
    suiClient: client,
    serverConfigs: SEAL_SERVER_CONFIGS,
    verifyKeyServers: false,
  });

  // Create key ID (same format as encryption)
  // Format: registry_id + device_address + timestamp (hex)
  const keyId = REGISTRY_ID.slice(2) + deviceAddress.slice(2) + timestamp.toString(16).padStart(16, '0');

  // Create SessionKey for user
  const sessionKey = await SessionKey.create({
    address: userAddress,
    packageId: PACKAGE_ID,
    ttlMin: 10,
    suiClient: client,
  });

  // Get personal message to sign
  const message = sessionKey.getPersonalMessage();

  // Sign message with wallet
  const { signature } = await signPersonalMessage({ message });

  // Set signature on session key
  sessionKey.setPersonalMessageSignature(signature);

  // Create approval transaction (seal_approve)
  const tx = new Transaction();
  tx.moveCall({
    target: `${PACKAGE_ID}::registry::seal_approve`,
    arguments: [
      tx.pure.vector("u8", Array.from(Buffer.from(keyId, 'hex'))),
      tx.pure.address(deviceAddress),
      tx.object(REGISTRY_ID),
    ]
  });

  // Build transaction bytes for SEAL verification
  const txBytes = await tx.build({ client, onlyTransactionKind: true });

  // Decrypt using SEAL
  const decryptedBytes = await sealClient.decrypt({
    data: encryptedData,
    sessionKey,
    txBytes,
  });

  // Parse decrypted JSON
  const decryptedString = new TextDecoder().decode(decryptedBytes);
  const batchPayload = JSON.parse(decryptedString) as BatchPayload;

  return batchPayload;
}
