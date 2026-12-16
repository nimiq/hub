import type { NimiqVersion as LedgerApiNimiqVersion } from '@nimiq/ledger-api'; // import type only to avoid bundling
import { NETWORK_TEST } from '../lib/Constants';
import { BTC_NETWORK_TEST, NATIVE_SEGWIT } from '../lib/bitcoin/BitcoinConstants';
import { POLYGON_NETWORK_TEST } from '../lib/polygon/PolygonConstants';

// On this branch, the testnet config is for the public devnet of the NIM bridge, which runs the albatross-next-devnet
// branch of core-rs-albatross. Only NIM is enabled, as in the Wallet.
export default {
    keyguardEndpoint: 'https://keyguard.bridge.nimiq-testnet.com',
    ledgerApiNimiqVersion: 'albatross' as LedgerApiNimiqVersion.ALBATROSS,
    network: NETWORK_TEST,
    nimiqNetworkId: 6,
    // See https://github.com/nimiq/core-rs-albatross/blob/albatross-next-devnet/genesis/src/genesis/dev-albatross.toml
    genesisDate: new Date('2026-12-15T22:04:43Z'),
    seedNodes: [
        '/dns4/seed1.bridge.nimiq-testnet.com/tcp/8443/wss',
        '/dns4/seed2.bridge.nimiq-testnet.com/tcp/8443/wss',
        '/dns4/seed3.bridge.nimiq-testnet.com/tcp/8443/wss',
        '/dns4/seed4.bridge.nimiq-testnet.com/tcp/8443/wss',
    ],
    privilegedOrigins: [
        'https://wallet.bridge.nimiq-testnet.com',
        'https://hub.bridge.nimiq-testnet.com', // For testing with the deployed demos.html page
    ],
    redirectTarget: 'https://wallet.bridge.nimiq-testnet.com',
    reportToSentry: false,
    checkoutWithoutNimOrigins: [
        'https://checkout-service-staging-0.web.app',
    ],

    enableBitcoin: false,
    bitcoinNetwork: BTC_NETWORK_TEST,
    bitcoinAddressType: NATIVE_SEGWIT,

    // enablePolygon: true,
    polygonNetwork: POLYGON_NETWORK_TEST,

    fastspot: {
        apiEndpoint: 'https://api.test.fastspot.io/fast/v1',
        apiKey: 'd011aeea-41cf-4c05-a31d-436495bed9b7',
    },

    oasis: {
        apiEndpoint: 'https://api-sandbox.nimiqoasis.com/v1',
    },
};
