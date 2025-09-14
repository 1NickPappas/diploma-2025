# IoT Provider - Remove Device Flow

```mermaid
---
title: IoT Provider Remove Device
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  RemoveDevice[Remove Device]
  SelectDevice[Select Device to Remove]
  ConfirmRemoval{Confirm Removal?}
  RevokeAccess[Revoke All Access Permissions]
  RemoveFromBlockchain[Remove Device from Blockchain]
  DeviceRemoved[Device Removed Successfully]
  End[End]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- Yes --> RemoveDevice
  WalletConnected -- No --> End
  RemoveDevice --> SelectDevice
  SelectDevice --> ConfirmRemoval
  ConfirmRemoval -- Yes --> RevokeAccess
  ConfirmRemoval -- No --> End
  RevokeAccess --> RemoveFromBlockchain
  RemoveFromBlockchain --> DeviceRemoved
  DeviceRemoved --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px

  class DeployPolicy onChainAction
  class CreateAccessPolicy sealAction
  class ConnectWallet,DeviceInfo uiAction
  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px

  class RemoveFromBlockchain onChainAction
  class RevokeAccess sealAction
  class ConnectWallet,SelectDevice uiAction
```

