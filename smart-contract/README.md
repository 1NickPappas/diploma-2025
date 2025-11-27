# Smart Contracts

Sui Move smart contracts for the IoT Health data management system with SEAL threshold encryption integration.

## Structure

```
smart-contract/
└── iot_data_management/
    ├── sources/
    │   ├── init.move         # Package initialization
    │   ├── registry.move     # Device registry and access control
    │   └── device_history.move # Merkle root storage per device
    └── tests/
        ├── init_tests.move
        ├── registry_tests.move
        ├── device_history_tests.move
        └── e2e_tests.move
```

## Modules

### init.move
Package initialization module that creates and shares the Registry object on deployment.

### registry.move
Core registry managing device registration and access control:
- **DeviceData**: Stores device metadata (owner, name, sensors, whitelist)
- **Registry**: Shared object containing all registered devices
- **Access Control**: Grant/revoke whitelist access per device
- **SEAL Integration**: `seal_approve` entry function for SEAL policy verification

### device_history.move
Per-device history tracking using derived objects:
- **DeviceHistory**: Stores Merkle roots for data integrity verification
- **Derived Objects**: Deterministic object IDs from Registry + device address
- **Encrypted Data**: Dynamic fields for timestamped encrypted sensor data

## Development

```bash
# Build
cd iot_data_management
sui move build

# Test
sui move test

# Test with filter
sui move test e2e

# Coverage
sui move coverage summary
```

## Test Coverage

**35 tests** | **95.90% coverage**

| Module | Coverage | Tests |
|--------|----------|-------|
| `init` | 100.00% | 2 |
| `registry` | 95.83% | 9 |
| `device_history` | 95.70% | 5 |
| E2E Tests | — | 19 |

### Test Categories

- **Unit Tests (16)**: Isolated function testing with `#[test]`
- **E2E Tests (19)**: Multi-transaction workflows with `test_scenario`

### Error Codes Tested

| Code | Constant | Module |
|------|----------|--------|
| 1 | `EDeviceAlreadyRegistered` | registry |
| 2 | `EDeviceNotRegistered` | registry |
| 3 | `ENotDeviceOwner` | registry |
| 4 | `ENoAccess` | registry |
| 1 | `EInvalidMerkleRoot` | device_history |

## Deployment

```bash
# Deploy to testnet
sui client publish --gas-budget 100000000

# Verify deployment
sui client objects --json
```

## Key Features

- **SEAL Threshold Encryption**: Integrates with SEAL key servers for decentralized access control
- **Merkle Root Verification**: On-chain Merkle roots for off-chain data integrity
- **Derived Objects**: Deterministic DeviceHistory addresses for efficient object discovery
- **Whitelist Access Control**: Per-device user whitelists for data access
