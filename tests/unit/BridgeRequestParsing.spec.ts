import { setup } from './_setup';
import {
    bridgeResultToSignedTransaction,
    parseSignBridgeLockRequest,
    parseSignBridgeReleaseRequest,
    rawSignBridgeLockRequest,
    rawSignBridgeReleaseRequest,
} from '@/lib/BridgeRequestParsing';
import { RequestType } from '../../client/PublicRequestTypes';
import type { SignBridgeLockRequest, SignBridgeReleaseRequest } from '../../client/PublicRequestTypes';

setup();

const BRIDGE = 'NQ14 9A8H KP90 QAB9 C0U3 FE4D 7B61 YRDL S6DA';
const USER = 'NQ89 4K8G Y6PD 8VCJ 2FCC L0H3 53NH QCNB X76H';

// The signed release of python-bridge-tool/tests/vectors/burn-vectors.json in github.com/nimiq/interoperability
const RELEASE_TRANSACTION = (
    '014a9119dd20c2969603837b88d3acc1fe5b4d19aa05a6039c01b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b224d1'
    + '0f9aed4759213d8ca022328ed1c32cbf1cd1000000000000000000000000000000000000000000000000000000000000'
    + '000100000000000000000000000000000000000000000000000000000000002625a00000000000000000000000000000'
    + '0000000000000000000000000000000138824a9119dd20c2969603837b88d3acc1fe5b4d19aa0305010805636b8179c1'
    + 'f023b1af823cb4b0dc93b63611d5fa9c7fd0938dfddee5f9b653d036ff4999d6f6c4f94957aec7bb420556c4bb9ace76'
    + '9eca720f8a58f7de679a592b8d6add21f55d3c06ade19d3f889127fe1e5d3433c069dee51a21e080b335fe45655a8ffc'
    + '4ab08b0fb41ba71c7e0eddeabf026cf44dadbda32148cd71383f7ae460d942f611c03084907913a6fb82aee81fcadf08'
    + 'ebaa307a3f7af1ff2fd11508000d4db02fdb8fce98d4cac996d58f0bf9492b3d6b5694996db5be40372536524d009e1c'
    + 'e61dee7c843de5807526f62756f39c02a3e6aac361d03550ce8a2b03c64ce0e45c30556593374fdf8aa1161a226de72c'
    + '211debc0fa0ec2e9b1d966fc0a0124d10f9aed4759213d8ca022328ed1c32cbf1cd1000000000000002621b800000000'
    + '000003e800000009050000'
);
const RELEASE_HASH = '592849c7b1993a4f09f90d50f4f45a797a1e4ae52e53a4b7a5a359335eccafa6';
const RELEASE_PUBLIC_KEY = '0d4db02fdb8fce98d4cac996d58f0bf9492b3d6b5694996db5be40372536524d';
const RELEASE_SIGNATURE = (
    '9e1ce61dee7c843de5807526f62756f39c02a3e6aac361d03550ce8a2b03c64ce0e45c30556593374fdf8aa1161a226d'
    + 'e72c211debc0fa0ec2e9b1d966fc0a01'
);

const LOCK: SignBridgeLockRequest = {
    appName: 'Test App',
    sender: USER,
    bridge: BRIDGE,
    evmChainId: 80002,
    evmBridge: '0xb2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2',
    evmRecipient: '0x8ba1f109551bD432803012645Ac136ddd64DBA72',
    nonce: 1,
    value: 1e5,
    fee: 138,
    validityStartHeight: 1,
};

const RELEASE: SignBridgeReleaseRequest = {
    appName: 'Test App',
    bridge: BRIDGE,
    recipient: USER,
    burnRecord: new Uint8Array(156).fill(1),
    merkleProof: new Uint8Array(172).fill(2),
    oracleStateIndex: 8,
    fee: 1000,
    validityStartHeight: 9,
};

describe('Bridge request parsing', () => {
    it('parses locks, and restores them from the history state', () => {
        const parsed = parseSignBridgeLockRequest(LOCK);
        expect(parsed.kind).toBe(RequestType.SIGN_BRIDGE_LOCK);
        expect(parsed.sender.toUserFriendlyAddress()).toBe(USER);
        expect(parsed.bridge.toUserFriendlyAddress()).toBe(BRIDGE);
        expect(rawSignBridgeLockRequest(parsed)).toEqual(LOCK);
    });

    it('parses releases, and restores them from the history state', () => {
        const parsed = parseSignBridgeReleaseRequest(RELEASE);
        expect(parsed.kind).toBe(RequestType.SIGN_BRIDGE_RELEASE);
        expect(parsed.recipient.toUserFriendlyAddress()).toBe(USER);
        expect(parsed.bridge.toUserFriendlyAddress()).toBe(BRIDGE);
        expect(rawSignBridgeReleaseRequest(parsed)).toEqual(RELEASE);
    });

    it('defaults to no fee', () => {
        expect(parseSignBridgeLockRequest({ ...LOCK, fee: undefined }).fee).toBe(0);
        expect(parseSignBridgeReleaseRequest({ ...RELEASE, fee: undefined }).fee).toBe(0);
    });

    it('rejects invalid addresses and bytes', () => {
        expect(() => parseSignBridgeLockRequest({ ...LOCK, sender: 'NQ00' })).toThrow('sender');
        expect(() => parseSignBridgeLockRequest({ ...LOCK, bridge: undefined as any })).toThrow('bridge');
        expect(() => parseSignBridgeReleaseRequest({ ...RELEASE, recipient: LOCK.evmRecipient })).toThrow('recipient');
        expect(() => parseSignBridgeReleaseRequest({ ...RELEASE, burnRecord: '00' as any })).toThrow('burnRecord');
        expect(() => parseSignBridgeReleaseRequest({ ...RELEASE, merkleProof: undefined as any }))
            .toThrow('merkleProof');
    });

    it('converts a signed release, which has an empty proof', () => {
        const signedTransaction = bridgeResultToSignedTransaction({
            serializedTx: Nimiq.BufferUtils.fromHex(RELEASE_TRANSACTION),
            publicKey: Nimiq.BufferUtils.fromHex(RELEASE_PUBLIC_KEY),
            signature: Nimiq.BufferUtils.fromHex(RELEASE_SIGNATURE),
        });
        expect(signedTransaction.serializedTx).toBe(RELEASE_TRANSACTION);
        expect(signedTransaction.hash).toBe(RELEASE_HASH);
        const { raw } = signedTransaction;
        expect(raw.sender).toBe(BRIDGE);
        expect(raw.senderType).toBe(Nimiq.AccountType.Bridge);
        expect(raw.recipient).toBe(USER);
        expect(raw.value).toBe(2499000);
        expect(raw.fee).toBe(1000);
        expect(raw.proof.length).toBe(0);
        expect(Nimiq.BufferUtils.toHex(raw.signerPublicKey)).toBe(RELEASE_PUBLIC_KEY);
        expect(Nimiq.BufferUtils.toHex(raw.signature)).toBe(RELEASE_SIGNATURE);
    });
});
