/**
 * Demo script showing Merkle tree functionality for IoT data privacy
 * Run with: npx tsx src/demo.ts
 */

import { BatchProcessor, MerkleTree } from './index'
import type { SensorReading, BatchMetadata } from './types'

// Simulate IoT device readings
function createSimulatedReading(
  deviceId: string,
  sensorType: string,
  baseValue: number,
  sequence: number
): SensorReading {
  // Add some realistic variance
  const variance = (Math.random() - 0.5) * 2
  const value = Math.round((baseValue + variance) * 100) / 100

  return {
    deviceId,
    timestamp: Date.now(),
    sensorType,
    value,
    unit: sensorType === 'temperature' ? '°C' : sensorType === 'heart_rate' ? 'bpm' : 'units',
    sequence
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function demonstrateBasicMerkleTree(): Promise<void> {
  console.log('🌳 Basic Merkle Tree Demo\n')

  // Create some sensor readings
  const readings: SensorReading[] = [
    createSimulatedReading('thermometer-01', 'temperature', 23.5, 1),
    createSimulatedReading('heart-monitor-01', 'heart_rate', 72, 1),
    createSimulatedReading('thermometer-02', 'temperature', 24.1, 1),
    createSimulatedReading('heart-monitor-02', 'heart_rate', 68, 1),
  ]

  console.log('📊 Sample IoT Readings:')
  readings.forEach((reading, i) => {
    console.log(`  ${i + 1}. Device: ${reading.deviceId}, Value: ${reading.value} ${reading.unit}`)
  })

  // Create Merkle tree
  const tree = new MerkleTree(readings)
  const rootHash = tree.getRootHash()

  console.log(`\n🔐 Merkle Root Hash: ${rootHash.substring(0, 16)}...`)
  console.log(`📈 Tree contains ${tree.getLeafCount()} readings`)

  // Generate and verify proofs
  console.log('\n🔍 Proof Generation & Verification:')
  for (let i = 0; i < readings.length; i++) {
    const reading = readings[i]
    const proof = tree.generateProof(reading)
    const verification = MerkleTree.verifyProof(reading, proof)

    console.log(`  Reading ${i + 1}: ${verification.isValid ? '✅ Valid' : '❌ Invalid'} proof`)
  }

  // Demonstrate tampering detection
  console.log('\n🚨 Tampering Detection:')
  const tamperedReading = { ...readings[0], value: 999 }
  const originalProof = tree.generateProof(readings[0])
  const tamperedVerification = MerkleTree.verifyProof(tamperedReading, originalProof)

  console.log(`  Tampered reading: ${tamperedVerification.isValid ? '✅ Valid' : '❌ Invalid'} (should be invalid)`)
  console.log(`  Error: ${tamperedVerification.error}`)
}

async function demonstrateBatchProcessor(): Promise<void> {
  console.log('\n\n📦 Batch Processor Demo\n')

  const batches: BatchMetadata[] = []

  // Create batch processor with small limits for demo
  const processor = new BatchProcessor(
    3,    // 3 readings per batch
    5000, // 5 second timeout
    (metadata: BatchMetadata) => {
      batches.push(metadata)
      console.log(`✅ Batch processed: ${metadata.batchId} (${metadata.readingCount} readings, ${metadata.deviceCount} devices)`)
    }
  )

  console.log('📡 Simulating IoT device stream...')

  // Simulate real-time IoT data
  const devices = ['temp-sensor-01', 'heart-monitor-01', 'temp-sensor-02']
  let sequence = 1

  for (let i = 0; i < 8; i++) {
    const deviceId = devices[i % devices.length]
    const sensorType = deviceId.includes('temp') ? 'temperature' : 'heart_rate'
    const baseValue = deviceId.includes('temp') ? 23 : 70

    const reading = createSimulatedReading(deviceId, sensorType, baseValue, sequence++)

    processor.addReading(reading)
    console.log(`📊 Added reading: ${deviceId} = ${reading.value} ${reading.unit}`)

    const status = processor.getCurrentBatchStatus()
    console.log(`   Current batch: ${status.readingCount}/${3} readings, ${status.deviceCount} devices`)

    await sleep(800) // Simulate time between readings
  }

  // Process any remaining readings
  const finalBatch = processor.processBatch()
  if (finalBatch) {
    batches.push(finalBatch)
    console.log(`✅ Final batch processed: ${finalBatch.batchId}`)
  }

  console.log(`\n📈 Total batches created: ${batches.length}`)

  // Demonstrate proof generation from batches
  if (batches.length > 0) {
    console.log('\n🔐 Generating proofs from batches:')

    // Create a test reading that we know is in the first batch
    const testReading = createSimulatedReading('temp-sensor-01', 'temperature', 23, 1)

    try {
      // This will likely fail since we don't have the exact reading, but shows the API
      const proof = processor.generateProof(testReading, batches[0].batchId)
      console.log(`✅ Proof generated for batch ${batches[0].batchId}`)

      const verification = MerkleTree.verifyProof(testReading, proof)
      console.log(`🔍 Proof verification: ${verification.isValid ? '✅ Valid' : '❌ Invalid'}`)
    } catch (error) {
      console.log(`ℹ️  Expected error (reading not in batch): ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  processor.destroy()
}

async function demonstrateBlockchainScenario(): Promise<void> {
  console.log('\n\n⛓️  Blockchain Integration Scenario\n')

  console.log('🏥 Hospital IoT System: Privacy-Preserving Patient Data')

  // Simulate patient monitoring devices
  const patientReadings: SensorReading[] = [
    { deviceId: 'patient-001-heart', timestamp: Date.now(), sensorType: 'heart_rate', value: 72, unit: 'bpm', sequence: 1 },
    { deviceId: 'patient-001-temp', timestamp: Date.now(), sensorType: 'temperature', value: 36.5, unit: '°C', sequence: 1 },
    { deviceId: 'patient-002-heart', timestamp: Date.now(), sensorType: 'heart_rate', value: 85, unit: 'bpm', sequence: 1 },
    { deviceId: 'patient-002-temp', timestamp: Date.now(), sensorType: 'temperature', value: 37.2, unit: '°C', sequence: 1 },
    { deviceId: 'patient-003-heart', timestamp: Date.now(), sensorType: 'heart_rate', value: 68, unit: 'bpm', sequence: 1 },
  ]

  console.log('📊 Patient sensor data (sensitive - should not be on blockchain):')
  patientReadings.forEach((reading, i) => {
    const patientId = reading.deviceId.split('-')[1]
    console.log(`  Patient ${patientId}: ${reading.sensorType} = ${reading.value} ${reading.unit}`)
  })

  // Create Merkle tree
  const tree = new MerkleTree(patientReadings)
  const merkleRoot = tree.getRootHash()

  // This is what goes on the blockchain
  const blockchainData = {
    hospitalId: 'hospital-central-001',
    timestamp: Date.now(),
    patientCount: 3,
    readingCount: patientReadings.length,
    merkleRoot, // Only this hash goes on-chain!
    ipfsHash: 'QmX...' // Encrypted data could be stored on IPFS
  }

  console.log('\n⛓️  Data stored on Sui blockchain (public):')
  console.log('   Hospital ID:', blockchainData.hospitalId)
  console.log('   Timestamp:', new Date(blockchainData.timestamp).toISOString())
  console.log('   Patient Count:', blockchainData.patientCount)
  console.log('   Reading Count:', blockchainData.readingCount)
  console.log('   Merkle Root:', merkleRoot.substring(0, 32) + '...')
  console.log('   IPFS Hash:', blockchainData.ipfsHash)

  console.log('\n🔐 Privacy Benefits:')
  console.log('   ✅ Patient data never stored on blockchain')
  console.log('   ✅ Hospital can prove data integrity')
  console.log('   ✅ Regulators can verify specific readings with proofs')
  console.log('   ✅ Batch processing reduces blockchain transactions')

  // Demonstrate selective disclosure
  console.log('\n🔍 Selective Disclosure Example:')
  console.log('   Scenario: Regulator wants to verify Patient 002 temperature reading')

  const patient002TempReading = patientReadings.find(r =>
    r.deviceId === 'patient-002-temp'
  )!

  const proof = tree.generateProof(patient002TempReading)
  const verification = MerkleTree.verifyProof(patient002TempReading, proof)

  console.log(`   📋 Revealed to regulator: Temperature = ${patient002TempReading.value}°C`)
  console.log(`   🔐 Proof verification: ${verification.isValid ? '✅ Valid' : '❌ Invalid'}`)
  console.log(`   🙈 Other patient data remains private`)

  console.log('\n💡 Use Cases:')
  console.log('   🏥 Medical records with regulatory compliance')
  console.log('   🏭 Industrial IoT with trade secret protection')
  console.log('   🏠 Smart home data with privacy preservation')
  console.log('   🚗 Vehicle telemetry with manufacturer confidentiality')
}

async function main(): Promise<void> {
  console.log('🚀 IoT Merkle Tree Demo - Privacy-Preserving Sensor Data Verification\n')
  console.log('=' .repeat(80))

  try {
    await demonstrateBasicMerkleTree()
    await demonstrateBatchProcessor()
    await demonstrateBlockchainScenario()

    console.log('\n' + '=' .repeat(80))
    console.log('🎉 Demo completed successfully!')
    console.log('\n💡 Next steps:')
    console.log('   1. Run tests: pnpm test')
    console.log('   2. Integrate with Sui smart contracts')
    console.log('   3. Add encryption for sensitive data')
    console.log('   4. Implement IPFS storage for batch data')
    console.log('   5. Create REST API for device integration')

  } catch (error) {
    console.error('❌ Demo failed:', error)
    process.exit(1)
  }
}

// Run the demo if this file is executed directly
if (require.main === module) {
  main()
}