/**
 * Tests for SEAL encryption utilities
 */

import { encryptSensorData, type SensorData } from '../utils/seal-encryption'

describe('SEAL Encryption', () => {
  const sampleSensorData: SensorData = {
    temperature: 36.5,
    co2: 400,
    humidity: 65,
    timestamp: Date.now(),
  }

  // Replace with your actual deployed package ID for iot_data_management
  // This should be the package ID after deploying your Move contract
  const packageId =
    '0x027ba78c4a8781fd26116bcd68e6363d7d99aa19c47b1d596cd9e054f86e3b63'

  // The object ID is the key ID computed from creator address + nonce
  // For testing, we'll use a dummy object ID - in production this comes from your smart contract
  const keyId =
    '0x73d05d62c18d9374e3ea529e8e0ed6161da1a141a94d3f76ae3fe4e99356db75'

  describe('encryptSensorData', () => {
    it('should encrypt sensor data and return encrypted bytes and backup key', async () => {
      const result = await encryptSensorData(sampleSensorData, packageId, keyId)

      // Check that we get encrypted data
      expect(result).toBeDefined()
      expect(result.encryptedBytes).toBeInstanceOf(Uint8Array)
      expect(result.backupKey).toBeInstanceOf(Uint8Array)

      // Encrypted data should not be empty
      expect(result.encryptedBytes.length).toBeGreaterThan(0)
      expect(result.backupKey.length).toBeGreaterThan(0)

      // Log encrypted data for inspection
      console.log('\n=== SEAL Encryption Result ===')
      console.log('Original data:', JSON.stringify(sampleSensorData, null, 2))
      console.log('Encrypted bytes length:', result.encryptedBytes.length)
      console.log('Backup key length:', result.backupKey.length)
      console.log(
        'Encrypted data (hex):',
        Buffer.from(result.encryptedBytes).toString('hex').slice(0, 64) + '...'
      )
      console.log(
        'Backup key (hex):',
        Buffer.from(result.backupKey).toString('hex').slice(0, 64) + '...'
      )
      console.log('=============================\n')
    }, 30000) // Increased timeout for network calls

    it('should produce different encrypted data for different sensor readings', async () => {
      const sensorData1 = { ...sampleSensorData, temperature: 36.5 }
      const sensorData2 = { ...sampleSensorData, temperature: 37.2 }

      const result1 = await encryptSensorData(sensorData1, packageId, keyId)
      const result2 = await encryptSensorData(sensorData2, packageId, keyId)

      // Different inputs should produce different encrypted outputs
      expect(result1.encryptedBytes).not.toBe(result2.encryptedBytes)
    }, 60000)
  })
})
