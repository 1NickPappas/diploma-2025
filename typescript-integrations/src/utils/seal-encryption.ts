/**
 * SEAL Encryption utilities for IoT sensor data
 * Uses @mysten/seal for decentralized key management and encryption
 */

import { SuiClient, getFullnodeUrl } from '@mysten/sui/client'
import { fromHEX } from '@mysten/sui/utils'
import { SealClient } from '@mysten/seal'

/**
 * IoT sensor data to be encrypted
 */
export interface SensorData {
  temperature: number
  co2: number
  humidity: number
  timestamp: number
}

/**
 * Configuration for SEAL client
 */
export interface SealConfig {
  network?: 'mainnet' | 'testnet' | 'devnet' | 'localnet'
  serverObjectIds: string[]
  verifyKeyServers?: boolean
}

/**
 * Default SEAL server object IDs for testnet
 */
const DEFAULT_SERVER_OBJECT_IDS = [
  '0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75',
  '0xf5d14a81a982144ae441cd7d64b09027f116a468bd36e7eca494f750591623c8',
]

/**
 * Initialize SEAL client with configuration
 */
export function initializeSealClient(config?: Partial<SealConfig>): SealClient {
  const serverObjectIds = config?.serverObjectIds || DEFAULT_SERVER_OBJECT_IDS
  const verifyKeyServers = config?.verifyKeyServers ?? false

  const suiClient = new SuiClient({ url: getFullnodeUrl('testnet') })

  const client = new SealClient({
    suiClient,
    serverConfigs: serverObjectIds.map(id => ({
      objectId: id,
      weight: 1,
    })),
    verifyKeyServers,
  })

  return client
}

/**
 * Encrypt IoT sensor data using SEAL
 * @param sensorData - The sensor data to encrypt
 * @param packageId - The package ID of the smart contract
 * @param objectId - The object ID for encryption
 * @param threshold - Minimum number of key servers required (default: 2)
 * @param sealClient - Optional pre-initialized SEAL client
 * @returns Encrypted data and backup key
 */
export async function encryptSensorData(
  sensorData: SensorData,
  packageId: string,
  objectId: string,
  threshold: number = 2,
  sealClient?: SealClient
): Promise<{ encryptedBytes: Uint8Array; backupKey: Uint8Array }> {
  const client = sealClient || initializeSealClient()

  // Convert sensor data to JSON string and then to Uint8Array
  const dataString = JSON.stringify(sensorData)
  const data = new TextEncoder().encode(dataString)

  // Encrypt using SEAL
  const { encryptedObject: encryptedBytes, key: backupKey } =
    await client.encrypt({
      threshold,
      packageId: packageId,
      id: objectId,
      data,
    })

  return { encryptedBytes, backupKey }
}

// /**
//  * Decrypt IoT sensor data using SEAL
//  * @param encryptedData - The encrypted data as base64 string
//  * @param policyId - The SEAL policy ID used for encryption
//  * @param sealClient - Optional pre-initialized SEAL client
//  * @returns Decrypted sensor data
//  */
// export async function decryptSensorData(
//   encryptedData: string,
//   policyId: string,
//   sealClient?: SealClient
// ): Promise<SensorData> {
//   const client = sealClient || initializeSealClient();
//
//   // Convert base64 to buffer
//   const encryptedBuffer = Buffer.from(encryptedData, 'base64');
//
//   // Decrypt using SEAL
//   const decryptedString = await client.decrypt(policyId, encryptedBuffer);
//
//   // Parse JSON back to sensor data
//   return JSON.parse(decryptedString) as SensorData;
// }
//

// /**
//  * Batch encrypt multiple sensor data readings
//  * @param sensorDataArray - Array of sensor data to encrypt
//  * @param policyId - The SEAL policy ID that defines access control
//  * @param sealClient - Optional pre-initialized SEAL client
//  * @returns Array of encrypted data as base64 strings
//  */
// export async function batchEncryptSensorData(
//   sensorDataArray: SensorData[],
//   policyId: string,
//   sealClient?: SealClient
// ): Promise<string[]> {
//   const client = sealClient || initializeSealClient()
//
//   const encryptedDataArray = await Promise.all(
//     sensorDataArray.map(data => encryptSensorData(data, policyId, client))
//   )
//
//   return encryptedDataArray;
// }

// /**
//  * Batch decrypt multiple encrypted sensor data readings
//  * @param encryptedDataArray - Array of encrypted data as base64 strings
//  * @param policyId - The SEAL policy ID used for encryption
//  * @param sealClient - Optional pre-initialized SEAL client
//  * @returns Array of decrypted sensor data
//  */
// export async function batchDecryptSensorData(
//   encryptedDataArray: string[],
//   policyId: string,
//   sealClient?: SealClient
// ): Promise<SensorData[]> {
//   const client = sealClient || initializeSealClient();
//
//   const decryptedDataArray = await Promise.all(
//     encryptedDataArray.map((data) => decryptSensorData(data, policyId, client))
//   );
//
//   return decryptedDataArray;
// }
