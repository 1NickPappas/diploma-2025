# IoT Device Network - Container Diagram

```mermaid
C4Container
    title Container diagram for IoT Device Network

    System(iot_sui_platform, "IoT Sui Platform", "Receives encrypted sensor data", $tags="v1.0")
    System_Ext(sui_blockchain, "Sui Blockchain Network", "Receives Merkle proofs", $tags="v1.0")

    Container_Boundary(c1, "IoT Device Network") {
        Container_Boundary(device1, "IoT Device") {
            Container(sensor1, "Sensor 1", "Sensor Component", "Collects specific type of data")
            Container(sensor2, "Sensor 2", "Sensor Component", "Collects specific type of data")
            Container(processor, "Device Processor", "Processing Unit", "Collects sensor data, creates Merkle trees")
        }
    }

    Rel(sensor1, processor, "Sensor data")
    Rel(sensor2, processor, "Sensor data")

    Rel(processor, iot_sui_platform, "Encrypted data", "every 10 seconds")
    Rel(processor, sui_blockchain, "Merkle proofs", "every 10 minutes")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```
