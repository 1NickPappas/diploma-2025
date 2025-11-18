import { Transaction } from "@mysten/sui/transactions";

// Get package and registry IDs from environment variables
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID;
const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID;

/**
 * Creates a transaction to add a new device by calling the smart contract
 * Calls: registry::add_device(registry: &mut Registry, device_address: address, name: String, sensors: vector<String>)
 *
 * @param deviceAddress - The Sui address of the device to add
 * @param deviceName - The name of the device
 * @param sensors - Array of sensor names
 * @returns Transaction object ready to be signed and executed
 */
export function createAddDeviceTransaction(
  deviceAddress: string,
  deviceName: string,
  sensors: string[]
): Transaction {
  if (!PACKAGE_ID || !REGISTRY_ID) {
    throw new Error(
      "Missing environment variables. Please set NEXT_PUBLIC_PACKAGE_ID and NEXT_PUBLIC_REGISTRY_ID in .env.local"
    );
  }

  const tx = new Transaction();

  // Call the smart contract function: registry::add_device
  tx.moveCall({
    target: `${PACKAGE_ID}::registry::add_device`,
    arguments: [
      tx.object(REGISTRY_ID), // &mut Registry
      tx.pure.address(deviceAddress), // device_address
      tx.pure.string(deviceName), // name: String
      tx.pure.vector("string", sensors), // sensors: vector<String>
    ],
  });

  console.log("Creating add device transaction:", {
    packageId: PACKAGE_ID,
    registryId: REGISTRY_ID,
    deviceAddress,
    deviceName,
    sensors,
    function: "registry::add_device",
  });

  return tx;
}
