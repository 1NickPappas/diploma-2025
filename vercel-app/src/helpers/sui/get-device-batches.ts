/**
 * Fetches device batch data from DeviceHistory object
 *
 * Each device has a DeviceHistory shared object that stores:
 * - Current cumulative Merkle root (32 bytes)
 * - Batch index (counter)
 * - Encrypted batches as dynamic fields (timestamp → encrypted data)
 */

import { SuiClient } from "@mysten/sui/client";

/**
 * Batch metadata interface
 */
export interface BatchMetadata {
  timestamp: number;
  encryptedSize: number;
}

/**
 * Batch data with encrypted content
 */
export interface BatchData {
  timestamp: number;
  encryptedData: Uint8Array;
}

/**
 * DeviceHistory state
 */
export interface DeviceHistoryState {
  merkleRoot: string;
  batchIndex: number;
  lastUpdateTimestamp: number;
}

/**
 * Fetches the current state of DeviceHistory
 *
 * @param client - Sui client instance
 * @param deviceHistoryId - DeviceHistory object ID
 * @returns Current Merkle root, batch index, and last update timestamp
 */
export async function getDeviceHistoryState(
  client: SuiClient,
  deviceHistoryId: string
): Promise<DeviceHistoryState | null> {
  try {
    const deviceHistoryObject = await client.getObject({
      id: deviceHistoryId,
      options: { showContent: true },
    });

    if (
      !deviceHistoryObject.data?.content ||
      deviceHistoryObject.data.content.dataType !== "moveObject"
    ) {
      return null;
    }

    const fields = deviceHistoryObject.data.content.fields as any;

    // Convert merkle_root array to hex string
    const merkleRootArray = fields.merkle_root as number[];
    const merkleRoot = merkleRootArray && merkleRootArray.length > 0
      ? Buffer.from(merkleRootArray).toString("hex")
      : "0".repeat(64);

    return {
      merkleRoot,
      batchIndex: parseInt(fields.batch_index || "0"),
      lastUpdateTimestamp: parseInt(fields.last_update_timestamp || "0"),
    };
  } catch (error) {
    console.error("Error fetching DeviceHistory state:", error);
    return null;
  }
}

/**
 * Fetches all batch timestamps from DeviceHistory dynamic fields
 *
 * @param client - Sui client instance
 * @param deviceHistoryId - DeviceHistory object ID
 * @returns Array of timestamps in chronological order
 */
export async function getDeviceBatchTimestamps(
  client: SuiClient,
  deviceHistoryId: string
): Promise<number[]> {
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

    // Sort chronologically (oldest first)
    return timestamps.sort((a, b) => a - b);
  } catch (error) {
    console.error("Error fetching batch timestamps:", error);
    return [];
  }
}

/**
 * Fetches metadata for all batches (timestamps and sizes)
 *
 * @param client - Sui client instance
 * @param deviceHistoryId - DeviceHistory object ID
 * @returns Array of batch metadata
 */
export async function getDeviceBatchesMetadata(
  client: SuiClient,
  deviceHistoryId: string
): Promise<BatchMetadata[]> {
  try {
    const timestamps = await getDeviceBatchTimestamps(client, deviceHistoryId);
    const batches: BatchMetadata[] = [];

    for (const timestamp of timestamps) {
      try {
        const dynamicFieldObject = await client.getDynamicFieldObject({
          parentId: deviceHistoryId,
          name: { type: "u64", value: timestamp.toString() },
        });

        if (
          dynamicFieldObject.data?.content &&
          dynamicFieldObject.data.content.dataType === "moveObject"
        ) {
          const fields = dynamicFieldObject.data.content.fields as any;
          const encryptedData = fields.value as number[];

          batches.push({
            timestamp,
            encryptedSize: encryptedData.length,
          });
        }
      } catch (error) {
        console.error(`Error fetching batch ${timestamp}:`, error);
      }
    }

    return batches;
  } catch (error) {
    console.error("Error fetching batches metadata:", error);
    return [];
  }
}

/**
 * Fetches encrypted data for a specific batch
 *
 * @param client - Sui client instance
 * @param deviceHistoryId - DeviceHistory object ID
 * @param timestamp - Batch timestamp
 * @returns Batch data with encrypted content
 */
export async function getBatchData(
  client: SuiClient,
  deviceHistoryId: string,
  timestamp: number
): Promise<BatchData | null> {
  try {
    const dynamicFieldObject = await client.getDynamicFieldObject({
      parentId: deviceHistoryId,
      name: { type: "u64", value: timestamp.toString() },
    });

    if (
      !dynamicFieldObject.data?.content ||
      dynamicFieldObject.data.content.dataType !== "moveObject"
    ) {
      return null;
    }

    const fields = dynamicFieldObject.data.content.fields as any;
    const encryptedDataArray = fields.value as number[];
    const encryptedData = new Uint8Array(encryptedDataArray);

    return {
      timestamp,
      encryptedData,
    };
  } catch (error) {
    console.error(`Error fetching batch data for ${timestamp}:`, error);
    return null;
  }
}
