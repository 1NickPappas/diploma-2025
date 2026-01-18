# Smart Contract Package - Component Diagram

```mermaid
C4Component
    title Component diagram for Smart Contract Package

    Person(iot_provider, "IoT Provider", "Device owner")
    Person(data_consumer, "Data Consumer", "Data buyer")
    Container(iot_device, "IoT Device", "Firmware", "Sensor data collection")
    System_Ext(seal_servers, "SEAL Key Servers", "Threshold decryption")
    System_Ext(sui_blockchain, "Sui Blockchain", "Runtime, consensus")

    Container_Boundary(smart_contract, "Smart Contract Package [Move]") {
        Component(init_module, "init", "Move Module", "Package initialization, creates Registry")
        Component(registry_module, "registry", "Move Module", "Device management, access control, data submission")
        Component(device_history_module, "device_history", "Move Module", "Merkle roots, encrypted batch storage")
    }

    Rel(sui_blockchain, init_module, "Executes on publish")
    Rel(init_module, registry_module, "Creates Registry")
    Rel(registry_module, device_history_module, "Creates/updates DeviceHistory")

    Rel(iot_provider, registry_module, "add_device, grant/revoke_access")
    Rel(iot_device, registry_module, "submit_device_data")
    Rel(seal_servers, registry_module, "seal_approve")
    Rel(data_consumer, device_history_module, "Reads via RPC")

    UpdateLayoutConfig($c4ShapeInRow="3", $c4BoundaryInRow="1")
```
