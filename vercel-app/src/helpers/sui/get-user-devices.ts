import { SuiClient } from "@mysten/sui/client";

const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID;

export interface UserDeviceAddress {
  address: string;
}

/**
 * Fetches the device addresses owned by a specific user from the Registry
 * Queries: Registry.owners[owner_address] -> VecSet<address>
 *
 * @param suiClient - The Sui client instance
 * @param ownerAddress - The wallet address of the owner
 * @returns Array of device addresses owned by the user
 */
export async function getUserDeviceAddresses(
  suiClient: SuiClient,
  ownerAddress: string
): Promise<string[]> {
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

    // Get the owners table ID
    const ownersTableId = fields.owners?.fields?.id?.id;
    if (!ownersTableId) {
      console.log("Owners table not found in registry");
      return [];
    }

    // Query the dynamic field for this owner's devices
    try {
      const ownerDevicesField = await suiClient.getDynamicFieldObject({
        parentId: ownersTableId,
        name: {
          type: "address",
          value: ownerAddress,
        },
      });

      if (!ownerDevicesField.data?.content || ownerDevicesField.data.content.dataType !== "moveObject") {
        // Owner has no devices registered
        console.log("No devices found for owner:", ownerAddress);
        return [];
      }

      const deviceVecSet = (ownerDevicesField.data.content.fields as any)?.value?.fields?.contents;

      if (!deviceVecSet || !Array.isArray(deviceVecSet)) {
        console.log("Invalid VecSet structure");
        return [];
      }

      // Extract device addresses from VecSet
      const deviceAddresses = deviceVecSet.map((item: any) => item as string);

      console.log("Found devices for owner:", {
        owner: ownerAddress,
        devices: deviceAddresses,
      });

      return deviceAddresses;
    } catch (error: any) {
      // If the dynamic field doesn't exist, the owner has no devices
      if (error.code === -32602 || error.message?.includes("not found")) {
        console.log("No devices registered for this owner yet");
        return [];
      }
      throw error;
    }
  } catch (error) {
    console.error("Error fetching user devices:", error);
    throw error;
  }
}
