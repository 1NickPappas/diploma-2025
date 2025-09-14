# IoT Sui - System Context Diagram

```mermaid
C4Context
    title System Context diagram for IoT Sui Platform

    Person(iot_provider, "IoT Provider", "Owns and manages IoT devices, grants data access permissions")
    Person(data_consumer, "Data Consumer", "Pays for access to IoT device data (real-time and historical)")

    System(iot_sui_platform, "IoT Sui Platform", "Privacy-preserving IoT data marketplace with SEAL encryption and blockchain integrity verification")
    System(iot_devices, "IoT Device", "Multi-sensor device collecting and transmitting real-time data")

    System_Ext(sui_blockchain, "Sui Blockchain Network", "Decentralized blockchain storing Merkle roots and SEAL access policies")
    System_Ext(seal_key_servers, "SEAL Key Servers", "Distributed key management servers (Ruby Nodes, NodeInfra, Enoki)")

    Rel(iot_provider, iot_sui_platform, "Manages devices and SEAL access policies", "Web UI")
    Rel(data_consumer, iot_sui_platform, "Requests SEAL-protected data access", "Web UI")
    Rel(iot_devices, iot_sui_platform, "Sends SEAL-encrypted sensor data", "IoT Protocol")
    Rel(iot_sui_platform, sui_blockchain, "Stores Merkle proofs and access policies", "Blockchain TX")
    Rel(iot_sui_platform, seal_key_servers, "Request decryption keys", "HTTPS")
    Rel(seal_key_servers, sui_blockchain, "Validate access policies", "JSON-RPC")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```

