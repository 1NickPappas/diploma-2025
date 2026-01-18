# IoT Sui Platform - Container Diagram

```mermaid
C4Container
    title Container diagram for IoT Sui Platform

    Person(provider, "IoT Provider", "Device owner")
    Person(consumer, "Data Consumer", "Data buyer")

    Container_Boundary(c1, "IoT Sui Platform") {
        Container(web_app, "Web Application", "Next.js, React, Vercel", "Serverless Web3 dApp with SDK integration")
        ContainerDb(smart_contract, "Smart Contract Package", "Move", "Access control, Merkle roots, encrypted batches")
    }

    System_Ext(sui_blockchain, "Sui Blockchain Network", "On-chain storage, consensus")
    System_Ext(seal_servers, "SEAL Key Servers", "Threshold decryption")

    Rel(provider, web_app, "Uses", "HTTPS")
    Rel(consumer, web_app, "Uses", "HTTPS")
    Rel(web_app, sui_blockchain, "SDK calls", "JSON-RPC")
    Rel(web_app, seal_servers, "Decrypts", "HTTPS")
    Rel(smart_contract, sui_blockchain, "Deployed to", "Move bytecode")

    UpdateLayoutConfig($c4ShapeInRow="3")
```
