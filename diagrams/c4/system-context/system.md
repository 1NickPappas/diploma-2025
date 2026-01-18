# IoT Sui - System Context Diagram

```mermaid
C4Context
    title System Context diagram for IoT Sui Platform

    Person(iot_provider, "IoT Provider", "Owns and manages IoT devices, grants data access permissions")
    Person(data_consumer, "Data Consumer", "Pays for access to IoT device data (real-time and historical)")

    System(iot_sui_platform, "IoT Sui Platform", "Frontend Web3 dApp with direct blockchain integration via @mysten/sui SDK for privacy-preserving IoT data marketplace")
    System(iot_devices, "IoT Device", "Multi-sensor device collecting data every 10s and submitting encrypted batches every 60s")

    System_Ext(sui_blockchain, "Sui Blockchain Network", "Stores encrypted batches, Merkle roots, and access control policies via Move smart contracts")
    System_Ext(seal_key_servers, "SEAL Key Servers", "Distributed 2-of-3 threshold key management for decryption")

    Rel(iot_provider, iot_sui_platform, "Registers devices, grants/revokes access", "Web UI with Sui Wallet")
    Rel(data_consumer, iot_sui_platform, "Views devices, decrypts data, verifies integrity", "Web UI with Sui Wallet")
    Rel(iot_devices, sui_blockchain, "Submits SEAL-encrypted batches with cumulative Merkle roots", "JSON-RPC/HTTPS")
    Rel(iot_devices, seal_key_servers, "Encrypts data batches", "@mysten/seal SDK")
    Rel(iot_sui_platform, sui_blockchain, "Reads device data, submits transactions via @mysten/sui SDK", "JSON-RPC/HTTPS")
    Rel(iot_sui_platform, seal_key_servers, "Requests decryption with SessionKey", "@mysten/seal SDK")
    Rel(seal_key_servers, sui_blockchain, "Validates access via seal_approve policy", "JSON-RPC")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

