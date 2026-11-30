import Config from 'config';
import { setup } from './_setup';
import { decodeBtcScript } from '../../src/lib/bitcoin/BitcoinHtlcUtils';
import { BTC_NETWORK_MAIN } from '../../src/lib/bitcoin/BitcoinConstants';

setup();

// The expected values were computed with the Hub's previous implementation of decodeBtcScript on bitcoinjs-lib 5.2.0,
// to ensure that the migration to bitcoinjs-lib 7 did not change the decoding.
const HASH_ROOT = '6c6e5ef5b6a6d41ff0b2d4a5a8a33ccdcd1d5b09f5a0a1e3e1c9a6c96fe6e3e1';
const REDEEM_PUBKEY_HASH = '751e76e8199196d454941c45d1b3a323f1433bd6';
const REFUND_PUBKEY_HASH = '1d0f172a0ecb48aee1be1f2687d2963ae33f71a1';
const TIMEOUT = 1700000000; // as encoded in the script, i.e. 1 hour before the actual timeout

/* eslint-disable @stylistic/max-len */
// OP_IF OP_SIZE 32 OP_EQUALVERIFY OP_SHA256 <hash> OP_EQUALVERIFY OP_DUP OP_HASH160 <redeem pubkey hash>
// OP_ELSE <timeout> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <refund pubkey hash>
// OP_ENDIF OP_EQUALVERIFY OP_CHECKSIG
const HTLC_SHARED_VERIFICATION = `6382012088a820${HASH_ROOT}8876a914${REDEEM_PUBKEY_HASH}670400f15365b17576a914${REFUND_PUBKEY_HASH}6888ac`;
// OP_IF OP_SIZE 32 OP_EQUALVERIFY OP_SHA256 <hash> OP_EQUALVERIFY OP_DUP OP_HASH160 <redeem pubkey hash> OP_EQUALVERIFY OP_CHECKSIG
// OP_ELSE <timeout> OP_CHECKLOCKTIMEVERIFY OP_DROP OP_DUP OP_HASH160 <refund pubkey hash> OP_EQUALVERIFY OP_CHECKSIG
// OP_ENDIF
const HTLC_INDIVIDUAL_VERIFICATION = `6382012088a820${HASH_ROOT}8876a914${REDEEM_PUBKEY_HASH}88ac670400f15365b17576a914${REFUND_PUBKEY_HASH}88ac68`;
/* eslint-enable @stylistic/max-len */

describe('decodeBtcScript', () => {
    it('decodes an HTLC that verifies the signature after both branches', async () => {
        expect(await decodeBtcScript(HTLC_SHARED_VERIFICATION)).toEqual({
            refundAddress: 'tb1qr583w2swedy2acd7rung055k8t3n7udp52l3lm',
            redeemAddress: 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx',
            hashRoot: HASH_ROOT,
            timeoutTimestamp: TIMEOUT + 60 * 60,
        });
    });

    it('decodes an HTLC that verifies the signature in each branch', async () => {
        expect(await decodeBtcScript(HTLC_INDIVIDUAL_VERIFICATION)).toEqual({
            refundAddress: 'tb1qr583w2swedy2acd7rung055k8t3n7udp52l3lm',
            redeemAddress: 'tb1qw508d6qejxtdg4y5r3zarvary0c5xw7kxpjzsx',
            hashRoot: HASH_ROOT,
            timeoutTimestamp: TIMEOUT + 60 * 60,
        });
    });

    it('encodes the addresses for the configured network', async () => {
        const originalNetwork = Config.bitcoinNetwork;
        Config.bitcoinNetwork = BTC_NETWORK_MAIN;
        try {
            expect(await decodeBtcScript(HTLC_SHARED_VERIFICATION)).toEqual({
                refundAddress: 'bc1qr583w2swedy2acd7rung055k8t3n7udp7vyzyg',
                redeemAddress: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
                hashRoot: HASH_ROOT,
                timeoutTimestamp: TIMEOUT + 60 * 60,
            });
        } finally {
            Config.bitcoinNetwork = originalNetwork;
        }
    });

    it('rejects invalid scripts', async () => {
        const invalidScripts = [
            '', // empty
            'zz', // not hex
            HTLC_SHARED_VERIFICATION.slice(0, -2), // truncated, missing OP_CHECKSIG
            `${HTLC_SHARED_VERIFICATION}75`, // additional OP_DROP at the end
            HTLC_SHARED_VERIFICATION.replace('6382', '6482'), // OP_NOTIF instead of OP_IF
            HTLC_SHARED_VERIFICATION.replace('b175', 'b275'), // OP_CHECKSEQUENCEVERIFY instead of CHECKLOCKTIMEVERIFY
            `76a914${REDEEM_PUBKEY_HASH}88ac`, // P2PKH script
        ];
        for (const script of invalidScripts) {
            // eslint-disable-next-line no-await-in-loop
            await expect(decodeBtcScript(script)).rejects.toThrow('Invalid BTC HTLC script');
        }
    });
});
