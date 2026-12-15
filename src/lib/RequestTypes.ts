import type {
    Currency,
    PaymentType,
    RequestType,
    CashlinkTheme,
    PolygonGaslessTransfer,
} from '../../client/PublicRequestTypes';
import type { ParsedPaymentOptions } from './paymentOptions/ParsedPaymentOptions';
import type { ParsedNimiqSpecifics, ParsedNimiqDirectPaymentOptions } from './paymentOptions/NimiqPaymentOptions';
import type { ParsedEtherSpecifics, ParsedEtherDirectPaymentOptions } from './paymentOptions/EtherPaymentOptions';
import type { ParsedBitcoinSpecifics, ParsedBitcoinDirectPaymentOptions } from './paymentOptions/BitcoinPaymentOptions';
import type { SwapAsset } from '@nimiq/fastspot-api';
import type { FiatCurrency } from '@nimiq/utils';
import type { PlainTransaction } from '@nimiq/core';

export interface ParsedBasicRequest {
    kind: RequestType;
    appName: string;
}

export interface ParsedSimpleRequest extends ParsedBasicRequest {
    walletId: string;
}

export interface ParsedOnboardRequest extends ParsedBasicRequest {
    disableBack: boolean;
}

export interface ParsedChooseAddressRequest extends ParsedBasicRequest {
    returnBtcAddress: boolean;
    returnUsdcAddress: boolean;
    minBalance: number;
    disableContracts: boolean;
    disableLegacyAccounts: boolean;
    disableBip39Accounts: boolean;
    disableLedgerAccounts: boolean;
    ui?: number;
}

// Note: the Keyguard additionally has 'checkout' and 'cashlink' layouts; those are separate Hub request types (CHECKOUT
// / CREATE_CASHLINK) and not part of SIGN_TRANSACTION. This also makes the additional check that multiple transactions
// are only supported for standard, switch-validator and unstaking layouts (SignTransactionApi.js parseRequest) a super-
// fluous check here, which doesn't hurt though.
export enum SignTransactionRequestLayout {
    STANDARD = 'standard',
    SWITCH_VALIDATOR = 'switch-validator',
    UNSTAKING = 'unstaking',
}

export interface ParsedSignTransactionRequest extends ParsedBasicRequest {
    // Request-level sender address which determines the signer for all transactions. For the legacy single-transaction
    // public request format, the sender's account type is not part of the request; the parsed transaction is then built
    // with senderType basic and the actual type (basic, or vesting / HTLC contract) is resolved from the WalletStore in
    // the views, which build the Keyguard request / Ledger transaction from the parsed transaction's fields plus the
    // resolved senderType.
    // The sender object form is currently only for internal use in RefundSwapLedger and can not be set in a public
    // request. Note that the object does not get exported to the history state in RpcApi and therefore does not
    // survive reloads. However, the RefundSwapLedger handler is built in a way that it starts over on reloads to
    // avoid the problem.
    sender: Nimiq.Address | {
        address: Nimiq.Address,
        label?: string,
        walletLabel?: string,
        type?: Nimiq.AccountType,
        signerKeyId: string,
        signerKeyPath: string,
    };
    layout: SignTransactionRequestLayout; // also triggers layout-specific validation
    transactions: Nimiq.Transaction[]; // a legacy single-transaction request is wrapped into a one-element array
    // For the standard layout, labels are only parsed when a single transaction is requested. For switch-validator,
    // senderLabel and recipientLabel name the (from- and to-)validators. For unstaking, senderLabel names the
    // validator, while recipientLabel is not parsed: the payout recipient is the user's own address, which
    // SignTransaction.vue labels from the user's account data.
    senderLabel?: string;
    recipientLabel?: string;
    // For switch-validator, derived from the signed update-staker transaction's newDelegation. For unstaking, parsed
    // from the request's required validatorAddress.
    validatorAddress?: Nimiq.Address;
    validatorImageUrl?: URL;
    // switch-validator only
    fromValidatorAddress?: Nimiq.Address;
    fromValidatorImageUrl?: URL;
}

export interface ParsedMultisigTransactionInfo {
    signer: Nimiq.Address;

    sender: Nimiq.Address;
    senderType: Nimiq.AccountType;
    senderData?: Uint8Array;
    recipient: Nimiq.Address;
    recipientType: Nimiq.AccountType;
    recipientLabel?: string;
    value: number;
    fee: number;
    data: Uint8Array;
    flags: number;
    validityStartHeight: number; // FIXME To be made optional when hub has its own network
}

export interface ParsedCreateMultisigCommitmentsRequest extends ParsedBasicRequest, ParsedMultisigTransactionInfo {
    senderLabel?: string;

    multisigConfig: {
        publicKeys: Uint8Array[];
        numberOfSigners: number;
        userName?: string;
    };
}

export interface ParsedMultisigInfo {
    publicKeys: Uint8Array[];
    signers: Array<{
        publicKey: Uint8Array;
        commitments: Uint8Array[];
    }>;
    state: Uint8Array;
    userName?: string;
}

export interface ParsedSignMultisigTransactionRequest extends ParsedBasicRequest, ParsedMultisigTransactionInfo {
    senderLabel: string;

    multisigConfig: ParsedMultisigInfo;
}

export interface ParsedSignStakingRequest extends ParsedBasicRequest {
    senderLabel?: string;
    recipientLabel?: string;
    transactions: PlainTransaction[];
    validatorAddress?: string;
    fromValidatorAddress?: string;
    validatorImageUrl?: string;
    fromValidatorImageUrl?: string;
    amount?: number;
}

export interface ParsedSignBridgeLockRequest extends ParsedBasicRequest {
    sender: Nimiq.Address;
    bridge: Nimiq.Address;
    evmChainId: number;
    evmBridge: string;
    evmRecipient: string;
    nonce: number;
    value: number;
    fee: number;
    validityStartHeight: number;
}

export interface ParsedSignBridgeReleaseRequest extends ParsedBasicRequest {
    bridge: Nimiq.Address;
    recipient: Nimiq.Address;
    burnRecord: Uint8Array;
    merkleProof: Uint8Array;
    oracleStateIndex: number;
    fee: number;
    validityStartHeight: number;
}

export type ParsedProtocolSpecificsForCurrency<C extends Currency> =
    C extends Currency.NIM ? ParsedNimiqSpecifics
    : C extends Currency.BTC ? ParsedBitcoinSpecifics
    : C extends Currency.ETH ? ParsedEtherSpecifics
    : undefined;

export type AvailableParsedPaymentOptions = ParsedNimiqDirectPaymentOptions
                                          | ParsedEtherDirectPaymentOptions
                                          | ParsedBitcoinDirectPaymentOptions;

export type ParsedPaymentOptionsForCurrencyAndType<C extends Currency, T extends PaymentType> =
    T extends PaymentType.DIRECT ?
        C extends Currency.NIM ? ParsedNimiqDirectPaymentOptions
        : C extends Currency.BTC ? ParsedBitcoinDirectPaymentOptions
        : C extends Currency.ETH ? ParsedEtherDirectPaymentOptions
        : ParsedPaymentOptions<C, T>
    : ParsedPaymentOptions<C, T>;

export interface ParsedCheckoutRequest extends ParsedBasicRequest {
    version: number;
    shopLogoUrl?: string;
    callbackUrl?: string;
    csrf?: string;
    time: number;
    fiatCurrency?: string;
    fiatAmount?: number;
    paymentOptions: AvailableParsedPaymentOptions[];
    isPointOfSale: boolean;
    disableDisclaimer: boolean;
}

export interface ParsedSignMessageRequest extends ParsedBasicRequest {
    signer?: Nimiq.Address;
    message: string | Uint8Array;
}

export interface ParsedRenameRequest extends ParsedSimpleRequest {
    address?: string;
}

export interface ParsedExportRequest extends ParsedSimpleRequest {
    fileOnly?: boolean;
    wordsOnly?: boolean;
    backupCodesOnly?: boolean;
}

export interface ParsedCreateCashlinkRequest extends ParsedBasicRequest {
    senderAddress?: Nimiq.Address;
    senderBalance?: number;
    value?: number;
    message?: string;
    theme: CashlinkTheme;
    fiatCurrency?: FiatCurrency;
    returnLink: boolean;
    skipSharing: boolean;
}

export interface ParsedManageCashlinkRequest extends ParsedBasicRequest {
    cashlinkAddress: Nimiq.Address;
}

/**
 * Bitcoin
 */

export interface ParsedSignBtcTransactionRequest extends ParsedSimpleRequest {
    inputs: Array<{
        address: string,
        transactionHash: string,
        outputIndex: number,
        outputScript: string, // hex
        witnessScript?: string, // Custom witness script for p2wsh input. hex.
        value: number,
        sequence?: number,
        // Currently only for internal use in RefundSwapLedger. Can not be set in public request.
        // Note that the keyPath gets lost on re-parsing in RequestParser and therefore does not survive reloads.
        // However, the RefundSwapLedger handler is built in a way that it starts over on reloads to avoid the problem.
        keyPath?: string,
    }>;
    output: {
        address: string,
        value: number,
        label?: string,
    };
    changeOutput?: {
        address: string,
        value: number,
    };
    locktime?: number;
}

export interface ParsedAddBtcAddressesRequest extends ParsedSimpleRequest {
    chain: 'internal' | 'external';
    firstIndex: number;
}

/**
 * Polygon
 */

export interface ParsedSignPolygonGaslessTransferRequest extends ParsedBasicRequest {
    request: PolygonGaslessTransfer;
    tokenNonce: number;
    recipientLabel?: string;
}

export type ParsedSignPolygonTransactionRequest = ParsedSignPolygonGaslessTransferRequest;

/**
 * Swap
 */

export interface ParsedSetupSwapRequest extends ParsedSimpleRequest {
    swapId: string;

    fund: {
        type: SwapAsset.NIM,
        sender: Nimiq.Address,
        value: number, // Luna
        fee: number, // Luna
        // extraData: Uint8Array, // HTLC data
        validityStartHeight: number,
    } | {
        type: SwapAsset.BTC,
        inputs: Array<{
            address: string,
            transactionHash: string,
            outputIndex: number,
            outputScript: string,
            value: number, // Sats
            sequence?: number,
        }>;
        output: {
            // address: string, // HTLC address
            value: number, // Sats
        };
        changeOutput?: {
            address: string,
            value: number, // Sats
        };
        locktime?: number,
        // htlcScript: Uint8Array,
        refundAddress: string,
    } | {
        type: SwapAsset.USDC_MATIC | SwapAsset.USDT_MATIC,
        request: {
            from: string,
            amount: string,
            fee: string,
        },
    } | {
        type: SwapAsset.EUR,
        value: number, // Eurocents
        fee: number, // Eurocents
        bankLabel?: string,
    };

    redeem: {
        type: SwapAsset.NIM,
        // sender: Nimiq.Address, // HTLC address
        recipient: Nimiq.Address, // My address, must be redeem address of HTLC
        value: number, // Luna
        fee: number, // Luna
        extraData?: Uint8Array,
        validityStartHeight: number,
        // htlcData: Uint8Array,
    } | {
        type: SwapAsset.BTC,
        input: {
            // transactionHash: string,
            // outputIndex: number,
            // outputScript: string,
            value: number, // Sats
            // witnessScript: string,
        };
        output: {
            address: string, // My address, must be redeem address of HTLC
            value: number, // Sats
        };
    } | {
        type: SwapAsset.USDC_MATIC | SwapAsset.USDT_MATIC,
        request: {
            from: string,
            fee: string,
        },
        amount: number, // The amount I receive: the HTLC amount minus the fee
    } | {
        type: SwapAsset.EUR,
        value: number; // Eurocents
        fee: number; // Eurocents
        bankLabel?: string;
        settlement: {
            type: 'sepa',
            recipient: {
                name: string,
                iban: string,
                bic: string,
            },
        } | {
            type: 'mock',
        };
    };

    // Data needed for display
    layout: 'standard' | 'slider';
    fiatCurrency: string;
    fundingFiatRate: number;
    redeemingFiatRate: number;
    fundFees: { // In the currency that gets funded
        processing: number,
        redeeming: number,
    };
    redeemFees: { // In the currency that gets redeemed
        funding: number,
        processing: number,
    };
    serviceSwapFee: number; // Luna or Sats, depending which one gets funded
    direction?: 'left-to-right' | 'right-to-left';
    nimiqAddresses?: Array<{
        address: string,
        balance: number, // Luna
    }>;
    bitcoinAccount?: {
        balance: number, // Sats
    };
    polygonAddresses?: Array<{
        address: string,
        usdcBalance: number, // In USDC's smallest unit
        usdtBalance: number, // In USDT's smallest unit
    }>;

    // Optional KYC info for swapping at higher limits
    kyc?: {
        provider: 'TEN31 Pass',
        userId: string,
        s3GrantToken: string,
        oasisGrantToken?: string,
    };
}

export interface ParsedRefundSwapRequest extends ParsedSimpleRequest {
    refund: {
        type: SwapAsset.NIM;
        sender: Nimiq.Address; // HTLC address
        recipient: Nimiq.Address; // My address, must be refund address of HTLC
        value: number; // Luna
        fee: number; // Luna
        extraData?: Uint8Array;
        validityStartHeight: number;
    } | {
        type: SwapAsset.BTC;
        input: {
            transactionHash: string,
            outputIndex: number,
            outputScript: string,
            value: number, // Sats
            witnessScript: string,
        };
        output: {
            address: string, // My address
            value: number, // Sats
        };
        refundAddress: string; // My address, must be refund address of HTLC
    };
}

export interface ParsedConnectAccountRequest extends ParsedBasicRequest {
    appLogoUrl: URL;
    permissions: RequestType[];
    requestedKeyPaths: string[];
    challenge: string;
}

// Discriminated Unions
export type ParsedRpcRequest = ParsedSignTransactionRequest
                             | ParsedCreateMultisigCommitmentsRequest
                             | ParsedSignMultisigTransactionRequest
                             | ParsedSignStakingRequest
                             | ParsedSignBridgeLockRequest
                             | ParsedSignBridgeReleaseRequest
                             | ParsedCreateCashlinkRequest
                             | ParsedManageCashlinkRequest
                             | ParsedCheckoutRequest
                             | ParsedBasicRequest
                             | ParsedSimpleRequest
                             | ParsedOnboardRequest
                             | ParsedRenameRequest
                             | ParsedSignMessageRequest
                             | ParsedExportRequest
                             | ParsedSignBtcTransactionRequest
                             | ParsedAddBtcAddressesRequest
                             | ParsedSignPolygonTransactionRequest
                             | ParsedSetupSwapRequest
                             | ParsedRefundSwapRequest
                             | ParsedConnectAccountRequest;
