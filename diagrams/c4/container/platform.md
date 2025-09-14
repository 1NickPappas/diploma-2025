# IoT Sui - Container Diagram

```mermaid
C4Container
    title Container diagram for IoT Sui Platform

    Person(iot_provider, "IoT Provider", "Device owner and data permissions manager", $tags="v1.0")
    Person(data_consumer, "Data Consumer", "Pays for IoT device data access", $tags="v1.0")

    System(iot_devices, "IoT Device", "Multi-sensor device", $tags="v1.0")
    System_Ext(sui_blockchain, "Sui Blockchain Network", "Decentralized blockchain with fullnode", $tags="v1.0")
    System_Ext(seal_key_servers, "SEAL Key Servers", "Distributed key management servers", $tags="v1.0")

    Container_Boundary(c1, "IoT Sui Platform") {
        Container(web_app, "Web Application", "React, Next.js", "Delivers the web interface with SEAL integration for device management and data visualization")
        Container(api_app, "API Application", "Server Technology TBD", "Provides IoT data functionality via API, manages SEAL encryption and Merkle trees")
        ContainerDb(database, "Database", "Database Technology TBD", "Stores encrypted sensor data, device configs, user permissions")
    }

    Rel(iot_provider, web_app, "Manages devices and permissions", "HTTPS")
    UpdateRelStyle(iot_provider, web_app, $offsetY="60", $offsetX="90")

    Rel(data_consumer, web_app, "Requests access and views data", "HTTPS")
    UpdateRelStyle(data_consumer, web_app, $offsetY="-40")

    Rel(web_app, api_app, "API calls", "async, JSON/HTTPS")
    UpdateRelStyle(web_app, api_app, $offsetX="130")

    Rel_Back(database, api_app, "Reads from and writes to", "sync, encrypted")

    Rel(api_app, sui_blockchain, "Submit transactions", "JSON-RPC/HTTPS")
    UpdateRelStyle(api_app, sui_blockchain, $offsetY="-60")

    Rel(web_app, seal_key_servers, "Request decryption keys for device data", "HTTPS")
    UpdateRelStyle(web_app, seal_key_servers, $offsetY="-80", $offsetX="60")

    Rel(iot_devices, api_app, "Sends SEAL-encrypted sensor data", "IoT Protocol, every 10s")
    UpdateRelStyle(iot_devices, api_app, $offsetX="-45")
```

