import { Transaction } from "@mysten/sui/transactions";

// Get package and registry IDs from environment variables
const PACKAGE_ID = process.env.NEXT_PUBLIC_PACKAGE_ID;
const REGISTRY_ID = process.env.NEXT_PUBLIC_REGISTRY_ID;

/**
 * Creates a transaction to grant access to a device
 * Calls: registry::grant_device_access(registry: &mut Registry, device_address: address, user: address)
 * Only device owner can grant access
 *
 * @param deviceAddress - The address of the device
 * @param userAddress - The address of the user to grant access to
 * @returns Transaction object ready to be signed and executed
 */
export function createGrantAccessTransaction(
  deviceAddress: string,
  userAddress: string
): Transaction {
  if (!PACKAGE_ID || !REGISTRY_ID) {
    throw new Error(
      "Missing environment variables. Please set NEXT_PUBLIC_PACKAGE_ID and NEXT_PUBLIC_REGISTRY_ID in .env.local"
    );
  }

  const tx = new Transaction();

  tx.moveCall({
    target: `${PACKAGE_ID}::registry::grant_device_access`,
    arguments: [
      tx.object(REGISTRY_ID), // &mut Registry
      tx.pure.address(deviceAddress), // device_address
      tx.pure.address(userAddress), // user address to grant access
    ],
  });

  console.log("Creating grant access transaction:", {
    packageId: PACKAGE_ID,
    registryId: REGISTRY_ID,
    deviceAddress,
    userAddress,
    function: "registry::grant_device_access",
  });

  return tx;
}

/**
 * Creates a transaction to revoke access from a device
 * Calls: registry::revoke_device_access(registry: &mut Registry, device_address: address, user: address)
 * Only device owner can revoke access
 *
 * @param deviceAddress - The address of the device
 * @param userAddress - The address of the user to revoke access from
 * @returns Transaction object ready to be signed and executed
 */
export function createRevokeAccessTransaction(
  deviceAddress: string,
  userAddress: string
): Transaction {
  if (!PACKAGE_ID || !REGISTRY_ID) {
    throw new Error(
      "Missing environment variables. Please set NEXT_PUBLIC_PACKAGE_ID and NEXT_PUBLIC_REGISTRY_ID in .env.local"
    );
  }

  const tx = new Transaction();

  tx.moveCall({
    target: `${PACKAGE_ID}::registry::revoke_device_access`,
    arguments: [
      tx.object(REGISTRY_ID), // &mut Registry
      tx.pure.address(deviceAddress), // device_address
      tx.pure.address(userAddress), // user address to revoke access
    ],
  });

  console.log("Creating revoke access transaction:", {
    packageId: PACKAGE_ID,
    registryId: REGISTRY_ID,
    deviceAddress,
    userAddress,
    function: "registry::revoke_device_access",
  });

  return tx;
}
