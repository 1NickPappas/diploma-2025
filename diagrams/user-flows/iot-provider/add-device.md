# IoT Provider - Add Device Flow

```mermaid
---
title: IoT Provider Add Device
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  AddDevice[Add New Device]
  DeviceInfo[Enter Device Info & Sensors]
  CreateAccessPolicy[Create SEAL Access Policy]
  DeployPolicy[Deploy Policy to Sui Blockchain]
  DeviceRegistered[Device Registered Successfully]
  End[End]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- Yes --> AddDevice
  WalletConnected -- No --> End
  AddDevice --> DeviceInfo
  DeviceInfo --> CreateAccessPolicy
  CreateAccessPolicy --> DeployPolicy
  DeployPolicy --> DeviceRegistered
  DeviceRegistered --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px

  class DeployPolicy onChainAction
  class CreateAccessPolicy sealAction
  class ConnectWallet,DeviceInfo uiAction
```