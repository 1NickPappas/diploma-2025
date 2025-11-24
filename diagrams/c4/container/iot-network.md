# IoT Device - Container Diagram

```mermaid
C4Container
    title Container diagram for IoT Device

    System_Ext(sui_blockchain, "Sui Blockchain Network", "Stores encrypted batches and Merkle roots", $tags="v1.0")

    Container_Boundary(c1, "IoT Device") {
        Container(sensor_hardware, "Multi-Sensor Hardware", "Physical Sensors", "Temperature, oxygen, CO2, heart rate sensors collecting data simultaneously")
        Container(processor, "Device Processor", "Processing Unit", "Collects sensor snapshots every 10s, builds Merkle trees, encrypts batches locally")
        Container(reading_buffer, "Reading Buffer", "Memory", "Stores 6 snapshots (60 seconds) before batch processing")
    }

    Rel(sensor_hardware, processor, "Multi-sensor snapshot", "Every 10 seconds")
    UpdateRelStyle(sensor_hardware, processor, $offsetX="20")

    Rel(processor, reading_buffer, "Store snapshot", "Buffer fills with 6 readings")
    UpdateRelStyle(processor, reading_buffer, $offsetX="20")

    Rel(processor, sui_blockchain, "Submit encrypted batch + cumulative Merkle root", "Every 60 seconds via JSON-RPC")
    UpdateRelStyle(processor, sui_blockchain, $offsetY="-40")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```
