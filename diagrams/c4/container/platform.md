# IoT Sui Platform - Container Diagram

```mermaid
C4Container
    title Container diagram for IoT Sui Platform

    Person(iot_provider, "IoT Provider", "Device owner and data permissions manager", $tags="v1.0")
    Person(data_consumer, "Data Consumer", "Pays for IoT device data access", $tags="v1.0")

    System(iot_devices, "IoT Device", "Multi-sensor device", $tags="v1.0")
    System_Ext(sui_blockchain, "Sui Blockchain Network", "Stores encrypted batches and Merkle roots", $tags="v1.0")
    System_Ext(seal_key_servers, "SEAL Key Servers", "2-of-3 threshold key management", $tags="v1.0")

    Container_Boundary(c1, "IoT Sui Platform") {
        Container(web_app, "Web Application", "Next.js, React, Vercel", "Serverless Web3 dApp with direct blockchain integration via @mysten/sui SDK, @mysten/seal SDK, and Sui dApp Kit")
    }

    Rel(iot_provider, web_app, "Registers devices, manages whitelist access", "HTTPS with Sui Wallet")
    UpdateRelStyle(iot_provider, web_app, $offsetY="60", $offsetX="90")

    Rel(data_consumer, web_app, "Views devices, decrypts batches, verifies Merkle history", "HTTPS with Sui Wallet")
    UpdateRelStyle(data_consumer, web_app, $offsetY="-40")

    Rel(web_app, sui_blockchain, "Reads device data, submits transactions", "@mysten/sui SDK, JSON-RPC/HTTPS")
    UpdateRelStyle(web_app, sui_blockchain, $offsetY="-20", $offsetX="-40")

    Rel(web_app, seal_key_servers, "Decrypts batches with SessionKey", "@mysten/seal SDK, HTTPS")
    UpdateRelStyle(web_app, seal_key_servers, $offsetY="-60", $offsetX="60")

    Rel(iot_devices, sui_blockchain, "Submits encrypted batches every 60s", "JSON-RPC/HTTPS")
    UpdateRelStyle(iot_devices, sui_blockchain, $offsetX="-80", $offsetY="20")

    Rel(seal_key_servers, sui_blockchain, "Validates access via seal_approve", "JSON-RPC")
    UpdateRelStyle(seal_key_servers, sui_blockchain, $offsetX="-20")
```

