import Config from 'config';
import { ERROR_INVALID_NETWORK, NETWORK_DEV, NETWORK_MAIN, NETWORK_TEST, NetworkType } from './Constants';

/**
 * The Nimiq network to connect to and to sign transactions for. It's determined by the network id, as Config.network is
 * the environment of the Hub, which is the test environment for public devnets, too.
 */
export function getNimiqNetwork(): NetworkType {
    switch (Config.nimiqNetworkId as number) {
        case 24: return NETWORK_MAIN;
        case 5: return NETWORK_TEST;
        case 6: return NETWORK_DEV;
        default: throw new Error(`${ERROR_INVALID_NETWORK}: ${Config.nimiqNetworkId}`);
    }
}
