/**
 * Derives the DeviceHistory object ID from Registry ID and device address
 *
 * DeviceHistory objects use Sui's derived object pattern:
 * - ID is deterministically computed from parent (Registry) and key (device address)
 * - Allows off-chain address computation without blockchain queries
 * - Enables parallel access to device-specific objects
 */

import { deriveObjectID } from "@mysten/sui/utils";
import { bcs } from "@mysten/sui/bcs";

/**
 * Computes the DeviceHistory object ID for a given device
 *
 * @param registryId - The Registry object ID (0x...)
 * @param deviceAddress - The device's Sui address (0x...)
 * @returns The deterministically computed DeviceHistory object ID
 *
 * @example
 * const deviceHistoryId = deriveDeviceHistoryId(
 *   "0xabc...",
 *   "0xdef..."
 * );
 */
export function deriveDeviceHistoryId(
  registryId: string,
  deviceAddress: string
): string {
  // Serialize the device address to bytes using BCS
  const deviceAddressBytes = bcs.Address.serialize(deviceAddress).toBytes();

  // Derive the object ID using Sui's derivation function
  // Type parameter is "address" (the key type in the Move code)
  const deviceHistoryId = deriveObjectID(registryId, "address", deviceAddressBytes);

  return deviceHistoryId;
}
