import { Transaction } from "@mysten/sui/transactions";

/**
 * Creates a transaction to add a new device
 * For now, this sends 100 MIST as a test transaction
 *
 * @param deviceAddress - The Sui address of the device
 * @param deviceName - The name of the device
 * @param senderAddress - The address of the sender (device owner)
 * @returns Transaction object ready to be signed and executed
 */
export function createAddDeviceTransaction(
  deviceAddress: string,
  deviceName: string,
  senderAddress: string
): Transaction {
  const tx = new Transaction();

  // For now, send 100 MIST (0.0000001 SUI) as a test transaction
  // 1 SUI = 1,000,000,000 MIST
  const amount = 100; // 100 MIST

  const [coin] = tx.splitCoins(tx.gas, [amount]);

  tx.transferObjects([coin], deviceAddress);

  // TODO: Add actual device registration logic here
  // This could include:
  // - Calling a smart contract function to register the device
  // - Storing device metadata on-chain
  // - Creating SEAL access policies

  console.log("Creating add device transaction:", {
    deviceAddress,
    deviceName,
    senderAddress,
    amount: `${amount} MIST`,
  });

  return tx;
}
