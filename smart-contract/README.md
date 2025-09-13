# Smart Contracts

This directory contains the smart contracts for the IoT Health Sui project built on the Sui blockchain.

## Structure

- `iot_data_management/` - Core smart contract for health data management and IoT device integration
- `template/` - Device-specific templates for unique IoT devices, compiled using WASM

## Overview

Smart contracts implementing secure health data management and IoT device integration on Sui blockchain. The template system allows for dynamic device types, each with unique characteristics and data structures.

### IoT Data Management Contract
Core contract handling:
- Health data storage and validation
- Device registration and authentication
- Data access controls and permissions
- Cross-device data aggregation

### Template Contract
Device-specific templates that define:
- Unique device types and their data schemas
- Device-specific validation rules
- Custom data processing logic
- WASM-compiled device behaviors

## Development

```bash
# Build all contracts
sui move build

# Test all contracts
sui move test

# Build specific contract
cd iot_data_management && sui move build
cd template && sui move build
```

## Deployment

```bash
sui client publish --gas-budget 20000000
```