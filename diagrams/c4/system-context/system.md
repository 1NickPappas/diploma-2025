# IoT Sui - System Context Diagram

```mermaid
C4Context
    title System Context diagram for IoT Sui Platform

    Person(iot_provider, "IoT Provider", "Owns and manages IoT devices, grants data access permissions")
    Person(data_consumer, "Data Consumer", "Pays for access to IoT device data (real-time and historical)")

    System(iot_sui_platform, "IoT Sui Platform", "Privacy-preserving IoT data marketplace with blockchain integrity verification")
    System(iot_devices, "IoT Device Network", "Multi-sensor devices collecting and transmitting real-time data")

    System_Ext(sui_blockchain, "Sui Blockchain Network", "Decentralized blockchain storing Merkle roots and batch metadata")

    Rel(iot_provider, iot_sui_platform, "Manages devices and permissions", "Web UI")
    Rel(data_consumer, iot_sui_platform, "Requests access and views data", "Web UI")
    Rel(iot_devices, iot_sui_platform, "Sends encrypted sensor data", "IoT Protocol")
    Rel(iot_sui_platform, sui_blockchain, "Stores Merkle proofs", "Blockchain TX")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```