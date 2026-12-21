import Config from 'config';
import { setup } from './_setup';
import { deriveAddressesFromXPub, parseXPub } from '../../src/lib/bitcoin/BitcoinUtils';
import {
    BTC_NETWORK_MAIN,
    BTC_NETWORK_TEST,
    NESTED_SEGWIT,
    NATIVE_SEGWIT,
    EXTERNAL_INDEX,
    INTERNAL_INDEX,
} from '../../src/lib/bitcoin/BitcoinConstants';

setup();

// Account extended public keys of the mnemonic "abandon abandon abandon abandon abandon abandon abandon abandon abandon
// abandon abandon about", with SLIP-132 version bytes. The expected addresses match the test vectors of BIP49 and BIP84
// and were also computed with the Hub's previous implementation on bip32 2.0.6 and bitcoinjs-lib 5.2.0, to ensure that
// the migration to @scure/bip32 and bitcoinjs-lib 7 did not change the derivation.
/* eslint-disable @stylistic/max-len */
const VECTORS = [{
    network: BTC_NETWORK_MAIN,
    addressType: NATIVE_SEGWIT,
    xpub: 'zpub6rFR7y4Q2AijBEqTUquhVz398htDFrtymD9xYYfG1m4wAcvPhXNfE3EfH1r1ADqtfSdVCToUG868RvUUkgDKf31mGDtKsAYz2oz2AGutZYs',
    external: ['bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu', 'bc1qnjg0jd8228aq7egyzacy8cys3knf9xvrerkf9g', 'bc1qp59yckz4ae5c4efgw2s5wfyvrz0ala7rgvuz8z'],
    internal: ['bc1q8c6fshw2dlwun7ekn9qwf37cu2rn755upcp6el', 'bc1qggnasd834t54yulsep6fta8lpjekv4zj6gv5rf', 'bc1qn8alfh45rlsj44pcdt0f2cadtztgnz4gq3h3uf'],
}, {
    network: BTC_NETWORK_MAIN,
    addressType: NESTED_SEGWIT,
    xpub: 'ypub6Ww3ibxVfGzLrAH1PNcjyAWenMTbbAosGNB6VvmSEgytSER9azLDWCxoJwW7Ke7icmizBMXrzBx9979FfaHxHcrArf3zbeJJJUZPf663zsP',
    external: ['37VucYSaXLCAsxYyAPfbSi9eh4iEcbShgf', '3LtMnn87fqUeHBUG414p9CWwnoV6E2pNKS', '3B4cvWGR8X6Xs8nvTxVUoMJV77E4f7oaia'],
    internal: ['34K56kSjgUCUSD8GTtuF7c9Zzwokbs6uZ7', '3516F2wmK51jVRrggEJsTUBNWMSLLjzvJ2', '3Grd7y95JEDTSh9uiVF5q7z2qGzmkP19CV'],
}, {
    network: BTC_NETWORK_TEST,
    addressType: NATIVE_SEGWIT,
    xpub: 'vpub5Y6cjg78GGuNLsaPhmYsiw4gYX3HoQiRBiSwDaBXKUafCt9bNwWQiitDk5VZ5BVxYnQdwoTyXSs2JHRPAgjAvtbBrf8ZhDYe2jWAqvZVnsc',
    external: ['tb1q6rz28mcfaxtmd6v789l9rrlrusdprr9pqcpvkl', 'tb1qd7spv5q28348xl4myc8zmh983w5jx32cjhkn97', 'tb1qxdyjf6h5d6qxap4n2dap97q4j5ps6ua8sll0ct'],
    internal: ['tb1q9u62588spffmq4dzjxsr5l297znf3z6j5p2688', 'tb1qkwgskuzmmwwvqajnyr7yp9hgvh5y45kg8wvdmd', 'tb1q2vma00td2g9llw8hwa8ny3r774rtt7aenfn5zu'],
}, {
    network: BTC_NETWORK_TEST,
    addressType: NESTED_SEGWIT,
    xpub: 'upub5EFU65HtV5TeiSHmZZm7FUffBGy8UKeqp7vw43jYbvZPpoVsgU93oac7Wk3u6moKegAEWtGNF8DehrnHtv21XXEMYRUocHqguyjknFHYfgY',
    external: ['2Mww8dCYPUpKHofjgcXcBCEGmniw9CoaiD2', '2N55m54k8vr95ggehfUcNkdbUuQvaqG2GxK', '2N9LKph9TKtv1WLDfaUJp4D8EKwsyASYnGX'],
    internal: ['2MvdUi5o3f2tnEFh9yGvta6FzptTZtkPJC8', '2NCtHHE9TjYrYnUWfZv79w9ktk1f2uPUzqu', '2N9vVCnXmavTBmxRjoPjoHZ9q9ujEKXXGXe'],
}];
/* eslint-enable @stylistic/max-len */

const ACCOUNT_PATHS = {
    [NESTED_SEGWIT]: { [BTC_NETWORK_MAIN]: `m/49'/0'/0'`, [BTC_NETWORK_TEST]: `m/49'/1'/0'` },
    [NATIVE_SEGWIT]: { [BTC_NETWORK_MAIN]: `m/84'/0'/0'`, [BTC_NETWORK_TEST]: `m/84'/1'/0'` },
};

describe('BitcoinUtils', () => {
    const originalNetwork = Config.bitcoinNetwork;
    const originalAddressType = Config.bitcoinAddressType;

    afterEach(() => {
        Config.bitcoinNetwork = originalNetwork;
        Config.bitcoinAddressType = originalAddressType;
    });

    for (const { network, addressType, xpub, external, internal } of VECTORS) {
        describe(`${addressType} on ${network}`, () => {
            const accountPath = ACCOUNT_PATHS[addressType][network];

            beforeEach(() => {
                Config.bitcoinNetwork = network;
                // Address type the Hub is configured with, which differs from the requested address type for
                // half of the vectors, to check that the requested address type is used.
                Config.bitcoinAddressType = NATIVE_SEGWIT;
            });

            it('parses the xpub', async () => {
                const hdKey = await parseXPub(xpub, addressType);
                expect(hdKey.depth).toBe(3);
                expect(hdKey.privateKey).toBeNull();
                expect(hdKey.publicExtendedKey).toBe(xpub);
            });

            it('derives external and internal addresses', async () => {
                const [externalAddresses, internalAddresses] = await Promise.all([
                    deriveAddressesFromXPub(xpub, [EXTERNAL_INDEX], 0, 3, addressType),
                    deriveAddressesFromXPub(xpub, [INTERNAL_INDEX], 0, 3, addressType),
                ]);
                expect(externalAddresses.map(({ path, address, used }) => ({ path, address, used }))).toEqual(
                    external.map((address, i) => ({ path: `${accountPath}/0/${i}`, address, used: false })));
                expect(internalAddresses.map(({ path, address, used }) => ({ path, address, used }))).toEqual(
                    internal.map((address, i) => ({ path: `${accountPath}/1/${i}`, address, used: false })));
            });

            it('derives addresses from a start index and from a parsed xpub', async () => {
                const hdKey = await parseXPub(xpub, addressType);
                const addresses = await deriveAddressesFromXPub(hdKey, [EXTERNAL_INDEX], 1, 2, addressType);
                expect(addresses.map(({ path, address }) => ({ path, address }))).toEqual([
                    { path: `${accountPath}/0/1`, address: external[1] },
                    { path: `${accountPath}/0/2`, address: external[2] },
                ]);
            });

            it('rejects an xpub of another address type or network', async () => {
                const otherAddressType = addressType === NATIVE_SEGWIT ? NESTED_SEGWIT : NATIVE_SEGWIT;
                await expect(parseXPub(xpub, otherAddressType)).rejects.toThrow();
                Config.bitcoinNetwork = network === BTC_NETWORK_MAIN ? BTC_NETWORK_TEST : BTC_NETWORK_MAIN;
                await expect(parseXPub(xpub, addressType)).rejects.toThrow();
            });
        });
    }
});
