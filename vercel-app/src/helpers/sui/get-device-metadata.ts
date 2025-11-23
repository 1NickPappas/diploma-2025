import { SuiClient } from "@mysten/sui/client";
import { deriveDeviceHistoryId } from "./derive-device-history";
import { getDeviceHistoryState } from "./get-device-batches";

const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID;

export interface DeviceMetadata {
  name: string;
  sensors: string[];
  owner: string;
  lastIndex: number;
  allowedUsers: string[];
  deviceHistoryId?: string;
  currentMerkleRoot?: string;
  batchCount?: number;
  lastBatchTimestamp?: number;
}

/**
 * Fetches device metadata from the Registry
 * Queries: Registry.devices[device_address] -> DeviceData
 *
 * @param suiClient - The Sui client instance
 * @param deviceAddress - The address of the device
 * @returns Device metadata including name, sensors, owner, and lastIndex
 */
export async function getDeviceMetadata(
  suiClient: SuiClient,
  deviceAddress: string
): Promise<DeviceMetadata | null> {
  if (!REGISTRY_ID) {
    throw new Error("Missing NEXT_PUBLIC_REGISTRY_ID environment variable");
  }

  try {
    // Fetch the Registry object
    const registryObject = await suiClient.getObject({
      id: REGISTRY_ID,
      options: {
        showContent: true,
      },
    });

    if (!registryObject.data?.content || registryObject.data.content.dataType !== "moveObject") {
      throw new Error("Registry object not found or invalid");
    }

    const fields = registryObject.data.content.fields as any;

    // Get the devices table ID
    const devicesTableId = fields.devices?.fields?.id?.id;
    if (!devicesTableId) {
      console.log("Devices table not found in registry");
      return null;
    }

    // Query the dynamic field for this device's data
    try {
      const deviceDataField = await suiClient.getDynamicFieldObject({
        parentId: devicesTableId,
        name: {
          type: "address",
          value: deviceAddress,
        },
      });

      if (!deviceDataField.data?.content || deviceDataField.data.content.dataType !== "moveObject") {
        console.log("No metadata found for device:", deviceAddress);
        return null;
      }

      const deviceData = (deviceDataField.data.content.fields as any)?.value?.fields;

      if (!deviceData) {
        console.log("Invalid DeviceData structure");
        return null;
      }

      // Extract device metadata
      const allowedUsersVecSet = deviceData.allowed_users?.fields?.contents || [];

      const metadata: DeviceMetadata = {
        name: deviceData.name || "",
        sensors: deviceData.sensors || [],
        owner: deviceData.current_owner || "",
        lastIndex: parseInt(deviceData.last_index || "0"),
        allowedUsers: Array.isArray(allowedUsersVecSet) ? allowedUsersVecSet : [],
      };

      // Fetch DeviceHistory information
      try {
        const deviceHistoryId = deriveDeviceHistoryId(REGISTRY_ID, deviceAddress);
        const historyState = await getDeviceHistoryState(suiClient, deviceHistoryId);

        if (historyState) {
          metadata.deviceHistoryId = deviceHistoryId;
          metadata.currentMerkleRoot = historyState.merkleRoot;
          metadata.batchCount = historyState.batchIndex;
          metadata.lastBatchTimestamp = historyState.lastUpdateTimestamp;
        }
      } catch (error) {
        console.log("Could not fetch DeviceHistory (device may not have submitted data yet)");
      }

      console.log("Found device metadata:", {
        address: deviceAddress,
        metadata,
      });

      return metadata;
    } catch (error: any) {
      // If the dynamic field doesn't exist, the device is not registered
      if (error.code === -32602 || error.message?.includes("not found")) {
        console.log("Device not registered in the registry");
        return null;
      }
      throw error;
    }
  } catch (error) {
    console.error("Error fetching device metadata:", error);
    throw error;
  }
}
