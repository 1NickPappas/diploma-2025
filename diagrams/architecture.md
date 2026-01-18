# System Architecture Diagram

This diagram shows the high-level architecture of the IoT Data Marketplace using Mermaid's architecture-beta syntax.

```mermaid
architecture-beta
    group iot_layer(cloud)[IoT Layer]
    group platform_layer(cloud)[Platform Layer]
    group blockchain_layer(cloud)[Blockchain Layer]
    group key_layer(cloud)[Key Management]

    service iot_device(server)[IoT Device] in iot_layer
    service web_app(internet)[Web Application] in platform_layer
    service sui_blockchain(database)[Sui Blockchain] in blockchain_layer
    service seal_servers(server)[SEAL Key Servers] in key_layer

    iot_device:R --> L:sui_blockchain
    iot_device:B --> T:seal_servers
    web_app:B --> T:sui_blockchain
    web_app:R --> L:seal_servers
    seal_servers:B --> T:sui_blockchain
```

## Components

- **IoT Layer**: Contains IoT devices that collect sensor data and submit encrypted batches
- **Platform Layer**: Web application (Next.js) for device management and data access
- **Blockchain Layer**: Sui blockchain for on-chain storage and access control
- **Key Management**: SEAL threshold key servers for decentralized decryption
