import type KeyguardClient from '@nimiq/keyguard-client';
import { RequestType } from '../../client/PublicRequestTypes';
import type {
    SignBridgeLockRequest,
    SignBridgeReleaseRequest,
    SignedTransaction,
} from '../../client/PublicRequestTypes';
import type { ParsedSignBridgeLockRequest, ParsedSignBridgeReleaseRequest } from './RequestTypes';

/**
 * Parsing of the bridge requests, SIGN_BRIDGE_LOCK and SIGN_BRIDGE_RELEASE, their inverse mapping for the history
 * state, and the conversion of their result.
 *
 * The Hub mostly converts types. The fields are validated by the Keyguard, which also knows the valid bridges.
 *
 * This module is deliberately kept free of imports of the app graph (RpcApi, router, views), such that unit tests can
 * import it standalone.
 */

export function parseSignBridgeLockRequest(request: SignBridgeLockRequest): ParsedSignBridgeLockRequest {
    return {
        kind: RequestType.SIGN_BRIDGE_LOCK,
        appName: request.appName,
        sender: parseAddress(request.sender, 'sender'),
        bridge: parseAddress(request.bridge, 'bridge'),
        evmChainId: request.evmChainId,
        evmBridge: request.evmBridge,
        evmRecipient: request.evmRecipient,
        nonce: request.nonce,
        value: request.value,
        fee: request.fee || 0,
        validityStartHeight: request.validityStartHeight,
    };
}

export function rawSignBridgeLockRequest(request: ParsedSignBridgeLockRequest): SignBridgeLockRequest {
    return {
        appName: request.appName,
        sender: request.sender.toUserFriendlyAddress(),
        bridge: request.bridge.toUserFriendlyAddress(),
        evmChainId: request.evmChainId,
        evmBridge: request.evmBridge,
        evmRecipient: request.evmRecipient,
        nonce: request.nonce,
        value: request.value,
        fee: request.fee,
        validityStartHeight: request.validityStartHeight,
    };
}

export function parseSignBridgeReleaseRequest(request: SignBridgeReleaseRequest): ParsedSignBridgeReleaseRequest {
    return {
        kind: RequestType.SIGN_BRIDGE_RELEASE,
        appName: request.appName,
        bridge: parseAddress(request.bridge, 'bridge'),
        recipient: parseAddress(request.recipient, 'recipient'),
        burnRecord: parseByteArray(request.burnRecord, 'burnRecord'),
        merkleProof: parseByteArray(request.merkleProof, 'merkleProof'),
        oracleStateIndex: request.oracleStateIndex,
        fee: request.fee || 0,
        validityStartHeight: request.validityStartHeight,
    };
}

export function rawSignBridgeReleaseRequest(request: ParsedSignBridgeReleaseRequest): SignBridgeReleaseRequest {
    return {
        appName: request.appName,
        bridge: request.bridge.toUserFriendlyAddress(),
        recipient: request.recipient.toUserFriendlyAddress(),
        burnRecord: request.burnRecord,
        merkleProof: request.merkleProof,
        oracleStateIndex: request.oracleStateIndex,
        fee: request.fee,
        validityStartHeight: request.validityStartHeight,
    };
}

export function bridgeResultToSignedTransaction(result: KeyguardClient.SignTransactionResult): SignedTransaction {
    const tx = Nimiq.Transaction.deserialize(result.serializedTx);
    return {
        transaction: result.serializedTx,
        serializedTx: tx.toHex(),
        hash: tx.hash(),
        raw: {
            // Not read from the proof, which is empty for releases. They are signed in their sender data.
            signerPublicKey: result.publicKey,
            signature: result.signature,
            sender: tx.sender.toUserFriendlyAddress(),
            senderType: tx.senderType,
            recipient: tx.recipient.toUserFriendlyAddress(),
            recipientType: tx.recipientType,
            value: Number(tx.value),
            fee: Number(tx.fee),
            validityStartHeight: tx.validityStartHeight,
            extraData: tx.data,
            flags: tx.flags,
            networkId: tx.networkId,
            proof: tx.proof,
        },
    };
}

function parseAddress(address: unknown, name: string): Nimiq.Address {
    if (typeof address !== 'string') throw new Error(`${name} must be a string`);
    try {
        return Nimiq.Address.fromString(address);
    } catch (error) {
        throw new Error(`${name} must be a valid Nimiq address (${error.message || error})`);
    }
}

function parseByteArray(bytes: unknown, name: string): Uint8Array {
    if (!(bytes instanceof Uint8Array)) throw new Error(`${name} must be a Uint8Array`);
    return bytes;
}
