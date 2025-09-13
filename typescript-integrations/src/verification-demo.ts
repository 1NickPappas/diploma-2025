/**
 * Demonstration of historical data verification using Merkle proofs
 * Correct model: 1 device, 60 snapshots (1 every 10 seconds for 10 minutes)
 * Each snapshot has multiple sensors, but we create Merkle tree from 60 snapshots
 */

import { DeviceProcessor, MerkleTree } from './index'
import type { SensorReading, DeviceSnapshot, DeviceBatchMetadata, DeviceConfig } from './types'

async function demonstrateHistoricalVerification(): Promise<void> {
  console.log('🔍 Historical Data Verification Demo\n')

  // 1. Set up a patient monitoring device
  const deviceConfig: DeviceConfig = {
    deviceId: 'patient-room-301',
    sensorTypes: ['heart_rate', 'temperature', 'oxygen_saturation', 'blood_pressure'],
    readingIntervalMs: 10000,  // 10 seconds
    batchIntervalMs: 600000,   // 10 minutes = 60 snapshots
    mockTimers: true
  }

  console.log('📱 Setting up patient monitor:', deviceConfig.deviceId)
  console.log('🔬 Sensors:', deviceConfig.sensorTypes.join(', '))
  console.log('⏱️  Model: 1 snapshot every 10 seconds = 60 snapshots in 10 minutes\n')

  const processor = new DeviceProcessor(deviceConfig)
  const collectedSnapshots: DeviceSnapshot[] = []

  // 2. Simulate exactly 60 snapshots (1 every 10 seconds for 10 minutes)
  console.log('📊 Collecting 60 snapshots over 10 minutes (1 every 10 seconds)...')

  for (let i = 0; i < 60; i++) {
    const timeInSeconds = i * 10 // 0s, 10s, 20s, ..., 590s
    const minutes = Math.floor(timeInSeconds / 60)
    const seconds = timeInSeconds % 60

    // Simulate realistic patient vitals that change over 10 minutes
    const vitals = {
      heart_rate: 70 + Math.sin(i * 0.1) * 8,           // Varies between 62-78 bpm
      temperature: 36.5 + Math.sin(i * 0.05) * 0.4,     // Varies between 36.1-36.9°C
      oxygen_saturation: 98 + Math.sin(i * 0.08) * 1.5, // Varies between 96.5-99.5%
      blood_pressure: 120 + Math.sin(i * 0.03) * 10     // Varies between 110-130 mmHg
    }

    const snapshot = processor.simulateSensorReading(vitals)
    collectedSnapshots.push(snapshot)

    // Show progress every 10 snapshots
    if ((i + 1) % 10 === 0 || i < 5 || i >= 55) {
      console.log(`   ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')} - Snapshot ${i + 1}/60: ` +
                  `HR=${snapshot.readings.heart_rate.value.toFixed(1)}bpm, ` +
                  `Temp=${snapshot.readings.temperature.value.toFixed(1)}°C, ` +
                  `O2=${snapshot.readings.oxygen_saturation.value.toFixed(1)}%, ` +
                  `BP=${snapshot.readings.blood_pressure.value.toFixed(1)}mmHg`)
    } else if (i === 5) {
      console.log('   ... (showing every 10th snapshot) ...')
    }
  }

  console.log(`\n✅ Collected exactly ${collectedSnapshots.length} snapshots`)

  // 3. Create batch and get Merkle root (this would go on Sui blockchain)
  console.log('\n⏰ 10 minutes elapsed - Processing batch for blockchain submission...')
  const batchMetadata = processor.processBatch()!

  console.log('\n📦 Batch Metadata (stored on Sui blockchain):')
  console.log(`   Batch ID: ${batchMetadata.batchId}`)
  console.log(`   Device ID: ${batchMetadata.deviceId}`)
  console.log(`   Reading Count: ${batchMetadata.readingCount} (60 snapshots × 4 sensors per snapshot)`)
  console.log(`   Sensor Count: ${batchMetadata.sensorCount}`)
  console.log(`   Merkle Root: ${batchMetadata.merkleRoot}`)
  console.log(`   Duration: ${((batchMetadata.batchEndTime - batchMetadata.batchStartTime) / 1000).toFixed(1)}s`)

  // 4. SIMULATION: Time passes, auditor wants to verify historical data
  console.log('\n⏳ [TIME PASSES - 1 month later...]')
  console.log('🔍 Regulatory auditor requests verification of 10-minute patient monitoring session\n')

  // 5. Demonstrate verification process
  console.log('💡 Verification Process:')
  console.log('   1. Retrieve Merkle root from Sui blockchain ✅')
  console.log('   2. Retrieve the original 60 snapshots from secure off-chain storage ✅')
  console.log('   3. Convert snapshots back to individual sensor readings ✅')
  console.log('   4. Recreate Merkle tree from historical data ✅')
  console.log('   5. Compare recomputed root with blockchain root ✅')

  // 6. Convert snapshots back to sensor readings for Merkle tree
  console.log('\n🌳 Converting 60 snapshots back to individual sensor readings...')

  const historicalReadings: SensorReading[] = []
  collectedSnapshots.forEach(snapshot => {
    // Convert each snapshot back to individual sensor readings
    Object.entries(snapshot.readings).forEach(([sensorType, reading]) => {
      historicalReadings.push({
        deviceId: snapshot.deviceId,
        timestamp: snapshot.timestamp,
        sensorType: sensorType,
        value: reading.value,
        unit: reading.unit,
        sequence: reading.sequence
      })
    })
  })

  console.log(`📋 Converted to ${historicalReadings.length} individual sensor readings`)
  console.log(`   Formula: ${collectedSnapshots.length} snapshots × ${deviceConfig.sensorTypes.length} sensors = ${historicalReadings.length} readings`)

  // Show breakdown by sensor type
  const readingsBySensor = historicalReadings.reduce((acc, reading) => {
    acc[reading.sensorType] = (acc[reading.sensorType] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  console.log('   Per sensor type:')
  Object.entries(readingsBySensor).forEach(([sensor, count]) => {
    console.log(`     ${sensor}: ${count} readings (1 per snapshot)`)
  })

  // 7. Recreate Merkle tree from historical data
  console.log('\n🔐 Recreating Merkle tree from historical sensor readings...')
  const historicalTree = new MerkleTree(historicalReadings)
  const recomputedRoot = historicalTree.getRootHash()

  // 8. Verify that historical data matches blockchain
  console.log('\n✅ VERIFICATION RESULTS:')
  console.log(`   Blockchain Merkle Root: ${batchMetadata.merkleRoot}`)
  console.log(`   Recomputed Root:        ${recomputedRoot}`)

  const isHistoryValid = batchMetadata.merkleRoot === recomputedRoot
  console.log(`   Match Status: ${isHistoryValid ? '✅ VALID - HISTORY INTACT' : '❌ INVALID - DATA TAMPERED'}`)

  if (isHistoryValid) {
    console.log('\n🎉 SUCCESS: Historical data integrity verified!')
    console.log('   ✅ All 60 snapshots are authentic and unmodified')
    console.log('   ✅ Every 10-second reading matches blockchain record')
    console.log('   ✅ No tampering or data corruption detected')
    console.log('   ✅ Complete 10-minute patient monitoring session verified')
  } else {
    console.log('\n🚨 FAILURE: Historical data has been tampered with!')
    console.log('   ❌ Some snapshots do not match blockchain record')
    console.log('   ❌ Possible data corruption or malicious modification')
  }

  // 9. Demonstrate selective proof verification
  console.log('\n🔍 Selective Proof Verification:')
  console.log('   Scenario: Insurance company needs to verify heart rate at 3:20 mark')

  // Find the heart rate reading at the 20th snapshot (3 minutes 20 seconds)
  const targetSnapshot = collectedSnapshots[20] // 3:20 mark (20 × 10 seconds = 200 seconds)
  const targetReading = historicalReadings.find(r =>
    r.sensorType === 'heart_rate' && r.timestamp === targetSnapshot.timestamp
  )!

  console.log(`   Target Time: 03:20 (snapshot ${20 + 1}/60)`)
  console.log(`   Target Reading: ${targetReading.sensorType} = ${targetReading.value.toFixed(1)} ${targetReading.unit}`)
  console.log(`   Sequence: ${targetReading.sequence}, Timestamp: ${new Date(targetReading.timestamp).toISOString()}`)

  // Generate cryptographic proof for this specific reading
  const proof = historicalTree.generateProof(targetReading)
  console.log(`   Generated proof with ${proof.proofPath.length} verification steps`)

  // Verify the proof (this can be done by anyone with the proof)
  const proofVerification = MerkleTree.verifyProof(targetReading, proof)
  console.log(`   Proof Verification: ${proofVerification.isValid ? '✅ CRYPTOGRAPHICALLY VALID' : '❌ INVALID'}`)

  if (proofVerification.isValid) {
    console.log('   ✅ This specific heart rate reading is mathematically proven authentic')
    console.log('   ✅ Insurance can verify without seeing other 239 sensor readings')
    console.log('   ✅ Patient privacy protected while proving compliance')
  }

  // 10. Demonstrate tampering detection
  console.log('\n🚨 Tampering Detection Demo:')
  console.log('   Scenario: Someone tries to alter oxygen saturation at 5:00 mark')

  // Find the O2 reading at 5:00 mark (30th snapshot)
  const targetO2Reading = historicalReadings.find(r =>
    r.sensorType === 'oxygen_saturation' && r.timestamp === collectedSnapshots[30].timestamp
  )!

  const originalO2Value = targetO2Reading.value
  console.log(`   Original O2 reading at 05:00: ${originalO2Value.toFixed(1)}%`)

  // Create tampered version
  const tamperedReadings = [...historicalReadings]
  const tamperedIndex = tamperedReadings.indexOf(targetO2Reading)
  tamperedReadings[tamperedIndex] = {
    ...tamperedReadings[tamperedIndex],
    value: 85 // Change to dangerously low oxygen level
  }

  console.log(`   Tampered O2 reading at 05:00: 85.0% (dangerously low!)`)

  const tamperedTree = new MerkleTree(tamperedReadings)
  const tamperedRoot = tamperedTree.getRootHash()

  console.log(`   Original Root:  ${recomputedRoot.substring(0, 32)}...`)
  console.log(`   Tampered Root:  ${tamperedRoot.substring(0, 32)}...`)

  const tamperDetected = recomputedRoot !== tamperedRoot
  console.log(`   Tamper Detection: ${tamperDetected ? '✅ DETECTED' : '❌ NOT DETECTED'}`)

  if (tamperDetected) {
    console.log('   🔒 Any alteration to even 1 reading out of 240 is immediately detectable!')
    console.log('   🛡️  Cryptographic integrity protecting patient safety')
  }

  // 11. Show the power of 60-snapshot batching
  console.log('\n💪 Power of 60-Snapshot Batching:')
  console.log('   📊 Total data points: 240 sensor readings (60 snapshots × 4 sensors)')
  console.log('   ⛓️  Blockchain storage: 1 Merkle root hash (32 bytes)')
  console.log('   💸 Cost: 1 blockchain transaction instead of 240')
  console.log('   🔐 Privacy: 100% of sensitive readings stay off-chain')
  console.log('   ✅ Verifiability: Any of the 240 readings can be cryptographically proven')
  console.log('   🏥 Regulatory compliance: Complete audit trail without data exposure')

  processor.destroy()
}

async function demonstrateMultipleHours(): Promise<void> {
  console.log('\n\n⏰ Multi-Hour Monitoring Scenario')
  console.log('=' .repeat(60))

  const deviceConfig: DeviceConfig = {
    deviceId: 'ICU-monitor-12',
    sensorTypes: ['heart_rate', 'blood_pressure', 'temperature'],
    readingIntervalMs: 10000,  // 10 seconds
    batchIntervalMs: 600000,   // 10 minutes
    mockTimers: true
  }

  console.log('🏥 ICU Patient: Multi-hour continuous monitoring')
  console.log('📊 Every 10 seconds = 1 snapshot with 3 sensor readings')
  console.log('⏰ Every 10 minutes = 60 snapshots = 1 Merkle root on blockchain\n')

  const processor = new DeviceProcessor(deviceConfig)
  const hourlyBatches: DeviceBatchMetadata[] = []

  // Simulate 3 ten-minute periods (30 minutes total)
  for (let period = 0; period < 3; period++) {
    const startTime = period * 10 // 0, 10, 20 minutes
    console.log(`🕐 Period ${period + 1}: Minutes ${startTime}-${startTime + 10}`)

    // Create 60 snapshots for this 10-minute period
    for (let snapshot = 0; snapshot < 60; snapshot++) {
      // Simulate patient condition evolution over time
      const totalTime = period * 600 + snapshot * 10 // Total seconds
      processor.simulateSensorReading({
        heart_rate: 75 + Math.sin(totalTime * 0.01) * 5,
        blood_pressure: 122 + Math.cos(totalTime * 0.008) * 12,
        temperature: 36.7 + Math.sin(totalTime * 0.005) * 0.3
      })
    }

    const batch = processor.processBatch()!
    hourlyBatches.push(batch)

    console.log(`   ✅ Batch ${batch.batchId}: 60 snapshots (${batch.readingCount} total readings)`)
    console.log(`      Merkle Root: ${batch.merkleRoot.substring(0, 24)}...`)
  }

  console.log(`\n📈 30-Minute Summary:`)
  console.log(`   Total snapshots: ${hourlyBatches.length * 60}`)
  console.log(`   Total sensor readings: ${hourlyBatches.reduce((sum, b) => sum + b.readingCount, 0)}`)
  console.log(`   Blockchain entries: ${hourlyBatches.length} Merkle roots`)
  console.log(`   Cost reduction: ${(hourlyBatches.reduce((sum, b) => sum + b.readingCount, 0)) / hourlyBatches.length}x`)

  console.log('\n🏥 Clinical Benefits:')
  console.log('   ✅ Complete patient timeline with cryptographic verification')
  console.log('   ✅ Any 10-second reading can be proven authentic')
  console.log('   ✅ Tampering with any data point immediately detected')
  console.log('   ✅ Privacy-preserving compliance with medical regulations')

  processor.destroy()
}

// Main execution
async function main(): Promise<void> {
  console.log('🚀 60-Snapshot Merkle Tree Verification System')
  console.log('Model: 1 device → 60 snapshots (every 10s) → 1 Merkle root (every 10min)\n')
  console.log('=' .repeat(80))

  try {
    await demonstrateHistoricalVerification()
    await demonstrateMultipleHours()

    console.log('\n' + '=' .repeat(80))
    console.log('🎉 60-Snapshot Verification Demo Complete!')
    console.log('\n🔧 Key Takeaways:')
    console.log('   📊 60 snapshots → 240 readings → 1 Merkle root')
    console.log('   🔐 Perfect data integrity with maximum privacy')
    console.log('   💰 Massive cost savings (240:1 transaction reduction)')
    console.log('   ✅ Every 10-second measurement cryptographically verifiable')

  } catch (error) {
    console.error('❌ Demo failed:', error)
    process.exit(1)
  }
}

if (require.main === module) {
  main()
}

export { demonstrateHistoricalVerification, demonstrateMultipleHours }