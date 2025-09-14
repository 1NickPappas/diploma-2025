# IoT Provider - Remove User Permission Flow

```mermaid
---
title: IoT Provider Remove User Permission
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  RemoveUser[Remove User Access]
  SelectDevice[Select Device]
  SelectExistingUser[Select User to Remove]
  ConfirmRemoval{Confirm Removal?}
  RevokeUserAccess[Revoke User Access from Policy]
  UserRemoved[User Access Revoked]
  End[End]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- Yes --> RemoveUser
  WalletConnected -- No --> End
  RemoveUser --> SelectDevice
  SelectDevice --> SelectExistingUser
  SelectExistingUser --> ConfirmRemoval
  ConfirmRemoval -- Yes --> RevokeUserAccess
  ConfirmRemoval -- No --> End
  RevokeUserAccess --> UserRemoved
  UserRemoved --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px

  class RevokeUserAccess onChainAction
  class SelectExistingUser sealAction
  class ConnectWallet uiAction
```