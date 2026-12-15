---
title: Bridge
layout: default
parent: API Reference
nav_order: 45
permalink: /api-reference/bridge
---

# Bridge
{: .no_toc }

Nimiq bridge contracts lock NIM on the Nimiq blockchain while wrapped NIM exist for them on an EVM chain. The
`signBridgeLock()` and `signBridgeRelease()` methods let the user sign the two Nimiq transactions for this. Like
[signTransaction](/hub/api-reference/sign-transaction), they do not connect to any blockchain: you have to provide all
data, and send the signed transaction yourself.

Only bridges known to the Nimiq Keyguard are supported, all others are rejected. Ledger accounts and HTLCs are not
supported.

## Table of Contents
{: .no_toc .text-delta }

1. TOC
{:toc}

## Lock NIM

```javascript
const signedTransaction = await hubApi.signBridgeLock({
  appName: 'Hub API Docs',
  sender: 'NQ...',
  bridge: 'NQ...',
  evmChainId: 80002,
  evmBridge: '0x...',
  evmRecipient: '0x...',
  nonce: 1,
  value: 100 * 1e5, /* 100 NIM */
  validityStartHeight: 500000,
});
```

| Option | Type | Required? | Description |
|:-------|:-----|:----------|:------------|
| `appName` | string | **yes** | The name of your app, should be as short as possible. |
| `sender` | string | **yes** | The human-readable address of the user, or of a vesting contract they own. |
| `bridge` | string | **yes** | The human-readable address of the bridge contract on the Nimiq blockchain. |
| `evmChainId` | number | **yes** | The id of the EVM chain. |
| `evmBridge` | string | **yes** | The address of the bridge contract on the EVM chain. |
| `evmRecipient` | string | **yes** | The address to mint the wrapped NIM for. Only this address can mint them. |
| `nonce` | number | **yes** | The next mint nonce of the `evmRecipient`, see the warning below. |
| `value` | number | **yes** | The amount to lock, in Luna. |
| `fee` | number | no | Transaction fee in Luna, paid in addition to the value. Default: 0 |
| `validityStartHeight` | number | **yes** | The transaction's validity start height. |

**Warning:** NIM locked with a wrong `nonce` can be lost. The Hub can not check it. Take other locks for the same
`evmRecipient` into account which are not minted yet.

## Release NIM

After the user burned wrapped NIM on the EVM chain, and the bridge's oracle committed to the burn, the user can release
the NIM again.

```javascript
const signedTransaction = await hubApi.signBridgeRelease({
  appName: 'Hub API Docs',
  bridge: 'NQ...',
  recipient: 'NQ...',
  burnRecord: new Uint8Array([/* 156 bytes */]),
  merkleProof: new Uint8Array([/* ... */]),
  oracleStateIndex: 8,
  validityStartHeight: 500000,
});
```

| Option | Type | Required? | Description |
|:-------|:-----|:----------|:------------|
| `appName` | string | **yes** | The name of your app, should be as short as possible. |
| `bridge` | string | **yes** | The human-readable address of the bridge contract on the Nimiq blockchain. |
| `recipient` | string | **yes** | The human-readable address which the NIM were burned for. It has to be the user's, as it signs the transaction. |
| `burnRecord` | Uint8Array | **yes** | The record of the burn (156 bytes): the address of the EVM bridge contract, followed by the data of the burn. |
| `merkleProof` | Uint8Array | **yes** | The serialized `AnyMerkleProof` that the oracle state includes the burn. |
| `oracleStateIndex` | number | **yes** | The index of the oracle state the `merkleProof` is for. |
| `fee` | number | no | Transaction fee in Luna, deducted from the burned amount. Default: 0 |
| `validityStartHeight` | number | **yes** | The transaction's validity start height. |

The released amount is the burned amount minus the fee.

## Result

Both methods return a [`SignedTransaction`](/hub/api-reference/sign-transaction#result).
