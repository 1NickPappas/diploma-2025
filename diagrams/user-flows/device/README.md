# Device Operations

This directory contains flow diagrams for IoT device operations in the IoT Health Sui system.

## Overview

IoT devices are the data producers in the system. They collect sensor readings, create Merkle proofs, encrypt data using SEAL, and submit batches to the Sui blockchain.

## Device Architecture

**Single Device, Multi-Sensor System**:
- One IoT device with multiple sensors (heart rate, temperature, oxygen, CO2)
- Data collection every 10 seconds
- Batch submission every 10 minutes (60 snapshots)

**Privacy-Preserving Design**:
- SEAL encryption before transmission
- Merkle tree proofs for data integrity
- Cumulative root chaining on blockchain

## Contents

- **[submit-batch-data.md](./submit-batch-data.md)** - Complete batch submission flow from sensor reading to blockchain storage

## Data Flow Summary

1. **Collection Phase** (10 seconds × 6 readings = 1 minute)
   - Collect 6 sensor snapshots with all sensor values
   - Each snapshot contains: timestamp, reading_index, temp, oxyg, co2, heart_rate, etc.

2. **Processing Phase** (1 minute)
   - Create batch payload with 6 readings
   - Build Merkle tree from sensor readings
   - Generate Merkle root hash

3. **Encryption Phase** (seconds)
   - Create SEAL key ID: `registry_id + device_address + timestamp` (hex)
   - Encrypt batch payload using SEAL threshold encryption
   - Prepare encrypted data for blockchain

4. **Submission Phase** (blockchain transaction)
   - Submit encrypted batch to Sui blockchain
   - Update DeviceHistory with new Merkle root
   - Chain roots: `Hash(previous_root + batch_root)`

## Key Concepts

**Batch Structure**:
```json
{
  "device_address": "0x...",
  "reading_count": 6,
  "readings": [
    {
      "timestamp": 1732406421000,
      "reading_index": 0,
      "temp": 36.5,
      "oxyg": 98.0,
      "co2": 400.0,
      "heart_rate": 72.0
    },
    // ... 5 more readings
  ]
}
```

**SEAL Key ID Format**:
- Registry ID (64 hex chars, no 0x prefix)
- Device address (64 hex chars, no 0x prefix)
- Batch timestamp (16 hex chars, padded)
- Example: `abc123...def456...00000001732406421`

**Cumulative Merkle Root**:
- First batch: `root = MerkleTree(batch_1).getRootHash()`
- Subsequent batches: `root = Hash(previous_root + current_batch_root)`
- Stored in DeviceHistory object on-chain
