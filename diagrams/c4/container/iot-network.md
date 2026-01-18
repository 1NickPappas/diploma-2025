# IoT Device - Container Diagram

```mermaid
C4Container
    title Container diagram for IoT Device

    System_Ext(seal_servers, "SEAL Key Servers", "Threshold encryption")
    System_Ext(sui_blockchain, "Sui Blockchain Network", "Stores encrypted batches and Merkle roots")

    Container_Boundary(c1, "IoT Device") {
        Container(sensor_hardware, "Multi-Sensor Hardware", "Physical Sensors", "Temperature, SpO2, CO2 sensors collecting data every 10s")
        Container(processor, "Device Processor", "Firmware", "Buffers readings, builds Merkle trees, encrypts via SEAL, submits to blockchain")
    }

    Rel(sensor_hardware, processor, "Sensor readings", "Every 10 seconds")
    Rel(processor, seal_servers, "Encrypts batch", "SEAL SDK")
    Rel(processor, sui_blockchain, "Submits encrypted batch", "JSON-RPC")

    UpdateLayoutConfig($c4ShapeInRow="2", $c4BoundaryInRow="1")
```
