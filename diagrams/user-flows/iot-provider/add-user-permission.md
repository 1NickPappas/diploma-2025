# IoT Provider - Add User Permission Flow

```mermaid
---
title: IoT Provider Add User Permission
---

flowchart TD
  Start[Start]
  ConnectWallet[Connect Sui Wallet]
  WalletConnected{Wallet Connected?}
  AddUser[Add User Access]
  SelectDevice[Select Device]
  EnterUserAddress[Enter User Wallet Address]
  SetPermissions[Set Permission Level]
  UpdateAccessPolicy[Update SEAL Access Policy]
  UserAdded[User Access Granted]
  End[End]

  Start --> ConnectWallet
  ConnectWallet --> WalletConnected
  WalletConnected -- Yes --> AddUser
  WalletConnected -- No --> End
  AddUser --> SelectDevice
  SelectDevice --> EnterUserAddress
  EnterUserAddress --> SetPermissions
  SetPermissions --> UpdateAccessPolicy
  UpdateAccessPolicy --> UserAdded
  UserAdded --> End

  classDef onChainAction fill:#8470FF,stroke:#333,stroke-width:1px
  classDef sealAction fill:#FF6B6B,stroke:#333,stroke-width:1px
  classDef uiAction fill:#4ECDC4,stroke:#333,stroke-width:1px

  class UpdateAccessPolicy onChainAction
  class SetPermissions sealAction
  class ConnectWallet,EnterUserAddress uiAction
```