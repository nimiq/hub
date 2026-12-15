import type * as Nimiq from '@nimiq/core';

import {
    NimiqSpecifics,
    NimiqDirectPaymentOptions,
    BitcoinSpecifics,
    BitcoinDirectPaymentOptions,
    EtherSpecifics,
    EtherDirectPaymentOptions,
} from './PublicPaymentOptions';

export enum RequestType {
    LIST = 'list',
    LIST_CASHLINKS = 'list-cashlinks',
    MIGRATE = 'migrate',
    CHECKOUT = 'checkout',
    SIGN_MESSAGE = 'sign-message',
    SIGN_TRANSACTION = 'sign-transaction',
    CREATE_MULTISIG_COMMITMENTS = 'create-multisig-commitments',
    SIGN_MULTISIG_TRANSACTION = 'sign-multisig-transaction',
    SIGN_STAKING = 'sign-staking',
    SIGN_BRIDGE_LOCK = 'sign-bridge-lock',
    SIGN_BRIDGE_RELEASE = 'sign-bridge-release',
    ONBOARD = 'onboard',
    SIGNUP = 'signup',
    LOGIN = 'login',
    EXPORT = 'export',
    CHANGE_PASSWORD = 'change-password',
    LOGOUT = 'logout',
    ADD_ADDRESS = 'add-address',
    RENAME = 'rename',
    ADD_VESTING_CONTRACT = 'add-vesting-contract',
    CHOOSE_ADDRESS = 'choose-address',
    CREATE_CASHLINK = 'create-cashlink',
    MANAGE_CASHLINK = 'manage-cashlink',
    SIGN_BTC_TRANSACTION = 'sign-btc-transaction',
    ADD_BTC_ADDRESSES = 'add-btc-addresses',
    SIGN_POLYGON_TRANSACTION = 'sign-polygon-transaction',
    ACTIVATE_BITCOIN = 'activate-bitcoin',
    ACTIVATE_POLYGON = 'activate-polygon',
    SETUP_SWAP = 'setup-swap',
    REFUND_SWAP = 'refund-swap',
    CONNECT_ACCOUNT = 'connect-account',
}

export type Bytes = Uint8Array | string;

type HexString = string;
type IntString = string;
type PolygonAddress = string;

export enum AccountType {
    LEGACY = 1,
    BIP39 = 2,
    LEDGER = 3,
}

export {
    /** @deprecated Use AccountType instead */
    AccountType as WalletType,
};

export interface BasicRequest {
    appName: string;
}

export interface SimpleRequest extends BasicRequest {
    accountId: string;
}

export interface SimpleResult {
    success: true;
}

export interface OnboardRequest extends BasicRequest {
    disableBack?: boolean;
}

export interface ChooseAddressRequest extends BasicRequest {
    returnBtcAddress?: boolean;
    returnUsdcAddress?: boolean;
    minBalance?: number;
    disableContracts?: boolean;
    disableLegacyAccounts?: boolean;
    disableBip39Accounts?: boolean;
    disableLedgerAccounts?: boolean;
    ui?: number;
}

export interface ChooseAddressResult extends Address {
    btcAddress?: string;
    usdcAddress?: string;
    meta: {
        account: {
            label: string;
            color: string;
        };
    };
}

/**
 * Info for a single transaction entry of a request's `transactions` array. Mirrors the Keyguard's TransactionInfo (see
 * Keyguard client/src/PublicRequest.ts), except that entries carry no sender address: the request-level `sender`
 * determines the signer for all transactions and is inherited by all entries. As in the Keyguard, entries carry no
 * labels; for requests with a single transaction, labels can be set at the request level.
 */
export interface TransactionInfo {
    senderType?: Nimiq.AccountType; // Defaults to Nimiq.AccountType.Basic
    senderData?: Bytes;
    recipient: string; // A user-friendly or hex address, or the pseudo recipient `'CONTRACT_CREATION'`
    recipientType?: Nimiq.AccountType; // Defaults to Nimiq.AccountType.Basic
    recipientData?: Bytes;
    value: number; // Luna
    fee?: number; // Luna, defaults to 0
    flags?: number;
    validityStartHeight: number; // FIXME To be made optional when hub has its own network
}

// Single transaction request (backward compatible - inline fields)
export interface SignTransactionRequestSingle extends BasicRequest {
    sender: string;
    recipient: string;
    recipientType?: Nimiq.AccountType;
    recipientLabel?: string;
    value: number;
    fee?: number;
    extraData?: Bytes;
    flags?: number;
    validityStartHeight: number; // FIXME To be made optional when hub has its own network
}

export interface SignTransactionRequestStandard extends BasicRequest {
    layout?: 'standard';
    sender: string; // inherited for all TransactionInfo entries
    transactions: Array<TransactionInfo | Uint8Array>;
    // Only applied for requests with a single transaction; for multiple transactions, plain addresses are displayed
    // (same as in the Keyguard). Note that there is no senderLabel: the sender is the user's own account, for which the
    // label is taken from the user's account data.
    recipientLabel?: string;
}

// `'switch-validator'` is a simplified multi-transaction request representing a switch from an old validator to a new
// validator that is rendered via a special layout in the Keyguard. It requires exactly two transactions in order:
// set-active-stake, update-staker (enforced at parse time).
export interface SignTransactionRequestSwitchValidator extends BasicRequest {
    layout: 'switch-validator';
    sender: string;
    transactions: Array<TransactionInfo | Uint8Array>;
    // senderLabel and recipientLabel name the validators being switched between.
    senderLabel?: string;
    recipientLabel?: string;
    // No validatorAddress: the validator being switched to is derived from the signed update-staker
    // transaction's newDelegation, so that what is displayed is what gets signed.
    validatorImageUrl?: string;
    fromValidatorAddress: string;
    fromValidatorImageUrl?: string;
}

// `'unstaking'` is a simplified multi-transaction request representing unstaking of staked funds to the user's address
// that is rendered via a special layout in the Keyguard. It requires exactly three transactions in order:
// set-active-stake, retire-stake, remove-stake (enforced at parse time).
export interface SignTransactionRequestUnstaking extends BasicRequest {
    layout: 'unstaking';
    sender: string;
    transactions: Array<TransactionInfo | Uint8Array>;
    senderLabel?: string; // labels the validator
    validatorAddress: string;
    validatorImageUrl?: string;
}

export type SignTransactionRequest = SignTransactionRequestSingle
    | SignTransactionRequestStandard
    | SignTransactionRequestSwitchValidator
    | SignTransactionRequestUnstaking;

export interface SignStakingRequest extends BasicRequest {
    senderLabel?: string;
    recipientLabel?: string;
    transaction: Uint8Array | Uint8Array[];
    validatorAddress?: string;
    fromValidatorAddress?: string;
    validatorImageUrl?: string;
    fromValidatorImageUrl?: string;
    amount?: number;
}

/**
 * Lock NIM in a bridge contract, to mint them as wrapped NIM on an EVM chain. The signed transaction is returned to the
 * caller, which has to send it.
 *
 * The bridge can only mint a lock which has the next nonce of the evmRecipient. NIM locked with a wrong nonce can be
 * lost, and neither the Hub nor the Keyguard can check it.
 */
export interface SignBridgeLockRequest extends BasicRequest {
    sender: string; // Userfriendly address of the user, or of a vesting contract they own
    bridge: string; // Userfriendly address of the bridge contract, which must be known to the Keyguard
    evmChainId: number;
    evmBridge: string; // Address of the bridge contract on the EVM chain
    evmRecipient: string; // The address to mint the wrapped NIM for, which is also the only one that can mint them
    nonce: number; // The next mint nonce of the evmRecipient
    value: number; // Luna
    fee?: number; // Luna
    validityStartHeight: number;
}

/**
 * Release NIM from a bridge contract, against the proof that the wrapped NIM were burned on an EVM chain. The signed
 * transaction is returned to the caller, which has to send it.
 *
 * The released value is the burned amount minus the fee.
 */
export interface SignBridgeReleaseRequest extends BasicRequest {
    bridge: string; // Userfriendly address of the bridge contract, which must be known to the Keyguard
    recipient: string; // Userfriendly address of the user which the NIM were burned for
    burnRecord: Uint8Array; // The EVM bridge contract's address followed by the data of the burn, 156 bytes
    merkleProof: Uint8Array; // Serialized AnyMerkleProof of the burn
    oracleStateIndex: number; // Index of the oracle state which the merkleProof is for
    fee?: number; // Luna, deducted from the burned amount
    validityStartHeight: number;
}

export interface NimiqCheckoutRequest extends BasicRequest {
    version?: 1;
    shopLogoUrl?: string;
    sender?: string;
    forceSender?: boolean;
    recipient: string;
    recipientType?: Nimiq.AccountType;
    value: number;
    fee?: number;
    extraData?: Bytes;
    flags?: number;
    validityDuration?: number;
    disableDisclaimer?: boolean; // only allowed for privileged origins
}

export enum PaymentType {
    DIRECT,
    OASIS,
}

export enum Currency {
    NIM = 'nim',
    BTC = 'btc',
    ETH = 'eth',
}

export type ProtocolSpecificsForCurrency<C extends Currency> =
    C extends Currency.NIM ? NimiqSpecifics
    : C extends Currency.BTC ? BitcoinSpecifics
    : C extends Currency.ETH ? EtherSpecifics
    : undefined;

export enum PaymentState {
    NOT_FOUND = 'NOT_FOUND',
    PAID = 'PAID',
    UNDERPAID = 'UNDERPAID',
    OVERPAID = 'OVERPAID',
}

export interface PaymentOptions<C extends Currency, T extends PaymentType> {
    type: T;
    currency: C;
    expires?: number;
    /**
     * Amount in the smallest unit of the currency specified as `currency`.
     * i.e Luna for Currency.NIM and Satoshi for Currency.BTC
     */
    amount: string;
    /**
     * Crypto payment markup contained in `amount` that the vendor charges. Relative value, e.g. .01 for 1%.
     * Can be negative to describe a discount.
     */
    vendorMarkup?: number;
    protocolSpecific: ProtocolSpecificsForCurrency<C>;
}

export type AvailablePaymentOptions = NimiqDirectPaymentOptions
                                    | EtherDirectPaymentOptions
                                    | BitcoinDirectPaymentOptions;

export type PaymentOptionsForCurrencyAndType<C extends Currency, T extends PaymentType> =
    T extends PaymentType.DIRECT ?
        C extends Currency.NIM ? NimiqDirectPaymentOptions
        : C extends Currency.BTC ? BitcoinDirectPaymentOptions
        : C extends Currency.ETH ? EtherDirectPaymentOptions
        : PaymentOptions<C, T>
    : PaymentOptions<C, T>;

export interface MultiCurrencyCheckoutRequest extends BasicRequest {
    version: 2;
    /**
     * Must be located on the same origin as the one the request is sent from.
     */
    shopLogoUrl: string;
    /**
     * TODO description of the api the callback needs to provide.
     * Input is {currency, type} alongside the order identifying parameters in the url.
     * the called url must return a PaymentOptions<currency, type> object
     */
    callbackUrl?: string;
    /**
     * A CSRF token, that will be transmitted in all requests to the callback url.
     */
    csrf?: string;
    /**
     * The data to be included in the transaction. Ignored for `Currency.BTC` and `Currency.ETH`.
     * @deprecated use NimiqDirectPaymentOptions.protocolSpecific.extraData instead.
     */
    extraData?: Bytes;
    /**
     * Current time in seconds or milliseconds
     */
    time: number;
    /**
     * ISO 4217 Code (three letters) of the fiat currency used on the calling site.
     */
    fiatCurrency: string;
    /**
     * Amount in the currency specified by `fiatCurrency`
     */
    fiatAmount: number;
    /**
     * Array of available payment options.
     * Each currency can only be present once, and a Currency.NIM option must exist.
     */
    paymentOptions: AvailablePaymentOptions[];
    /**
     * Enable UI adaptions for the use as point of sale. Paying directly from logged-in hub accounts and buttons to open
     * local wallets get disabled.
     */
    isPointOfSale?: boolean;
    /**
     * Option to disable the disclaimer at the bottom of the checkout page. Only allowed for privileged origins.
     */
    disableDisclaimer?: boolean; // only allowed for privileged origins
}

export type CheckoutRequest = NimiqCheckoutRequest | MultiCurrencyCheckoutRequest;

export interface SignedTransaction {
    transaction: Uint8Array;
    serializedTx: string; // HEX
    hash: string; // HEX

    raw: {
        signerPublicKey: Uint8Array;
        signature: Uint8Array;

        sender: string; // Userfriendly address
        senderType: Nimiq.AccountType;
        recipient: string; // Userfriendly address
        recipientType: Nimiq.AccountType;
        value: number; // Luna
        fee: number; // Luna
        validityStartHeight: number;
        extraData: Uint8Array;
        flags: number;
        networkId: number;
        proof: Uint8Array;
    };
}

export interface MultisigTransactionInfo {
    sender: string; // The multisig address
    senderType?: Nimiq.AccountType;
    senderData?: Bytes;
    recipient: string;
    recipientType?: Nimiq.AccountType;
    recipientLabel?: string;
    value: number;
    fee?: number;
    extraData?: Bytes;
    flags?: number;
    validityStartHeight: number; // FIXME To be made optional when hub has its own network
}

/**
 * Round 1 of signing a multisig transaction: creates the signer's commitments for the given transaction, see
 * HubApi.createMultisigCommitments. The transaction and the multisig's publicKeys and numberOfSigners must be identical
 * in round 2, which is the SignMultisigTransactionRequest.
 */
export interface CreateMultisigCommitmentsRequest extends BasicRequest, MultisigTransactionInfo {
    signer: string; // Address of the user's key which is one of the multisig's public keys
    senderLabel?: string;

    multisigConfig: {
        publicKeys: Bytes[]; // The public keys of all n potential signers of the k of n multisig
        numberOfSigners: number; // k
        userName?: string;
    };
}

export interface MultisigCommitments {
    signer: string; // Userfriendly address
    signerPublicKey: Uint8Array;
    commitments: Uint8Array[]; // To share with the co-signers
    /**
     * Opaque, non-secret state to pass back in the SignMultisigTransactionRequest's multisigConfig. It expires after 7
     * days and can only be used to sign once. Repeating the identical SignMultisigTransactionRequest returns the same
     * signature, while a request with different inputs is rejected. In that case, or if the state expired, start over
     * with new commitments.
     */
    state: Uint8Array;
}

export interface MultisigInfo {
    publicKeys: Bytes[];
    signers: Array<{
        publicKey: Bytes;
        commitments: Bytes[];
    }>;
    state: Bytes; // The state returned for the signer by createMultisigCommitments
    userName?: string;
}

/**
 * Round 2 of signing a multisig transaction, with the commitments of all signers, see HubApi.signMultisigTransaction.
 */
export interface SignMultisigTransactionRequest extends BasicRequest, MultisigTransactionInfo {
    signer: string; // Address

    senderLabel: string;

    multisigConfig: MultisigInfo;
}

export interface NimiqHtlcCreationInstructions {
    type: 'NIM';
    sender: string; // My address, must be redeem address of HTLC, or if contract, its owner must be redeem address
    value: number; // Luna
    fee: number; // Luna
    validityStartHeight: number;
}

export interface BitcoinHtlcCreationInstructions {
    type: 'BTC';
    inputs: Array<{
        address: string,
        transactionHash: string,
        outputIndex: number,
        outputScript: string,
        value: number, // Sats
        sequence?: number,
    }>;
    output: {
        value: number, // Sats
    };
    changeOutput?: {
        address: string,
        value: number, // Sats
    };
    refundAddress: string;
    locktime?: number;
}

/**
 * NOT SUPPORTED YET: swaps of USDC and USDT are rejected until they are signed as gasless HTLCs.
 */
export interface PolygonHtlcCreationInstructions {
    type: 'USDC_MATIC' | 'USDT_MATIC';
    request: {
        from: PolygonAddress; // My address
        amount: IntString;
        fee: IntString;
    };
}

export interface EuroHtlcCreationInstructions {
    type: 'EUR';
    value: number; // Eurocents
    fee: number; // Eurocents
    bankLabel?: string;
}

export interface NimiqHtlcSettlementInstructions {
    type: 'NIM';
    recipient: string; // My address, must be redeem address of HTLC
    value: number; // Luna
    fee: number; // Luna
    extraData?: Bytes;
    validityStartHeight: number;
}

export interface BitcoinHtlcSettlementInstructions {
    type: 'BTC';
    input: {
        // transactionHash: string,
        // outputIndex: number,
        // outputScript: string,
        value: number, // Sats
    };
    output: {
        address: string, // My address, must be redeem address of HTLC
        value: number, // Sats
    };
}

/**
 * NOT SUPPORTED YET: swaps of USDC and USDT are rejected until they are signed as gasless HTLCs.
 */
export interface PolygonHtlcSettlementInstructions {
    type: 'USDC_MATIC' | 'USDT_MATIC';
    request: {
        from: PolygonAddress; // My address
        fee: IntString;
    };
    amount: number; // The amount I receive: the HTLC amount minus the fee
}

export interface EuroHtlcSettlementInstructions {
    type: 'EUR';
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
}

export interface NimiqHtlcRefundInstructions {
    type: 'NIM';
    sender: string; // HTLC address
    recipient: string; // My address, must be refund address of HTLC
    value: number; // Luna
    fee: number; // Luna
    extraData?: Bytes;
    validityStartHeight: number;
}

export interface BitcoinHtlcRefundInstructions {
    type: 'BTC';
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
}

export type HtlcCreationInstructions =
    NimiqHtlcCreationInstructions
    | BitcoinHtlcCreationInstructions
    | PolygonHtlcCreationInstructions
    | EuroHtlcCreationInstructions;

export type HtlcSettlementInstructions =
    NimiqHtlcSettlementInstructions
    | BitcoinHtlcSettlementInstructions
    | PolygonHtlcSettlementInstructions
    | EuroHtlcSettlementInstructions;

export type HtlcRefundInstructions =
    NimiqHtlcRefundInstructions
    | BitcoinHtlcRefundInstructions;

export interface SetupSwapRequest extends SimpleRequest {
    swapId: string;
    fund: HtlcCreationInstructions;
    redeem: HtlcSettlementInstructions;

    // Data needed for display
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
    layout?: 'standard' | 'slider';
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

export interface SetupSwapResult {
    nim?: SignedTransaction;
    nimProxy?: SignedTransaction;
    btc?: SignedBtcTransaction;
    usdc?: SignedPolygonTransaction;
    usdt?: SignedPolygonTransaction;
    eur?: string; // When funding EUR: empty string, when redeeming EUR: JWS of the settlement instructions
    refundTx?: string;
}

export interface RefundSwapRequest extends SimpleRequest {
    refund: HtlcRefundInstructions;
}

export interface SignMessageRequest extends BasicRequest {
    signer?: string;
    message: string | Uint8Array;
}

export interface SignedMessage {
    signer: string; // Userfriendly address
    signerPublicKey: Uint8Array;
    signature: Uint8Array;
}

export type PartialSignature = SignedMessage;

export interface Address {
    address: string; // Userfriendly address
    label: string;
}

export interface VestingContract {
    type: Nimiq.AccountType.Vesting;
    address: string; // Userfriendly address
    label: string;

    owner: string; // Userfriendly address
    startTime: number;
    stepAmount: number;
    timeStep: number;
    totalAmount: number;
}

export interface HashedTimeLockedContract {
    type: Nimiq.AccountType.HTLC;
    address: string; // Userfriendly address
    label: string;

    sender: string;  // Userfriendly address
    recipient: string;  // Userfriendly address
    hashRoot: string; // HEX
    hashCount: number;
    timeout: number;
    totalAmount: number;
}

export type Contract = VestingContract | HashedTimeLockedContract;

export interface Account {
    accountId: string;
    label: string;
    type: AccountType;
    fileExported: boolean;
    wordsExported: boolean;
    backupCodesExported: boolean;
    addresses: Address[];
    contracts: Contract[];
    btcAddresses: {
        internal: string[],
        external: string[],
    };
    polygonAddresses: string[];
    uid: string;
    requestType: RequestType;
}

export interface ExportRequest extends SimpleRequest {
    fileOnly?: boolean;
    wordsOnly?: boolean;
    backupCodesOnly?: boolean;
}

export interface ExportResult {
    fileExported: boolean;
    wordsExported: boolean;
    backupCodesExported: boolean;
}

export interface RenameRequest extends SimpleRequest {
    address?: string; // Userfriendly address
}

export enum CashlinkTheme {
    UNSPECIFIED, // Equivalent to theme being omitted
    STANDARD,
    CHRISTMAS,
    LUNAR_NEW_YEAR,
    EASTER,
    GENERIC,
    BIRTHDAY,
    // Temporary themes that might be retracted in the future should be listed counting down from 255
}

export enum CashlinkCurrency {
    NIM = 'nim',
    // not supported yet
    // BTC = 'btc',
    // USDC = 'usdc', // on Polygon network
    // USDT = 'usdt', // on Polygon network
}

export interface Cashlink {
    currency: CashlinkCurrency;
    address: string; // normalized address
    message: string;
    value: number;
    theme: CashlinkTheme;
    link?: string;
}

export type CreateCashlinkRequest = BasicRequest & {
    value?: number,
    theme?: CashlinkTheme,
    fiatCurrency?: string,
} & (
    {} | {
        message: string,
        autoTruncateMessage?: boolean,
    }
) & (
    {} | {
        senderAddress: string,
        senderBalance?: number,
    }
) & ({
        returnLink?: false,
    } | {
        returnLink: true,
        skipSharing?: boolean,
    }
);

export interface ManageCashlinkRequest extends BasicRequest {
    cashlinkAddress: string;
}

export interface ConnectAccountRequest extends BasicRequest {
    appLogoUrl: string;
    permissions: RequestType[];
    requestedKeyPaths: string[];
    challenge: string;
}

export interface ConnectedAccount {
    signatures: SignedMessage[];
    account: {
        label: string;
        type: string;
        // permissions: RequestType[];
    };
}

/**
 * Bitcoin
 */

export interface SignBtcTransactionRequest extends SimpleRequest {
    inputs: Array<{
        address: string,
        transactionHash: string,
        outputIndex: number,
        outputScript: string, // hex or base64
        value: number,
        witnessScript?: string, // Custom witness script for p2wsh input. hex or base64.
        sequence?: number,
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

export interface SignedBtcTransaction {
    serializedTx: string; // HEX
    hash: string; // HEX
}

export interface AddBtcAddressesRequest extends SimpleRequest {
    chain: 'internal' | 'external';
    firstIndex: number;
}

export interface AddBtcAddressesResult {
    addresses: string[];
}

/**
 * Polygon
 */

/**
 * A gasless USDC or USDT0 transfer on Polygon through the GaslessTransfer contract and the Nimiq relay,
 * see https://github.com/NimiqToolbox/gas-abstraction. Amounts are in the token's smallest unit (6 decimals). Amounts
 * and fees must not be above `Number.MAX_SAFE_INTEGER`.
 */
export interface PolygonGaslessTransfer {
    token: PolygonAddress;
    from: PolygonAddress;
    to: PolygonAddress;
    amount: IntString;
    fee: IntString; // The relay's fee quote
    relay: PolygonAddress; // The relay address of the fee quote
    /**
     * The intent nonce. It identifies the payment: every version of a payment keeps it, so that at most one version
     * can execute. For a new payment, it is the sender's current `nonces(from)` in the GaslessTransfer contract, read
     * on-chain right before, and only once the sender's previous payment is decided. The Hub and the Keyguard do not
     * know about earlier versions of a payment. To sign a new version, keep its `nonce`, `token` and `to`, request it
     * only after checking on-chain that the nonce is still unused (`nonces(from)` is not above it), and before using
     * the result check that its deadline is not earlier than the previous version's, for example with
     * `checkCorrection` of `@nimiq/gasless-sdk`.
     */
    nonce: IntString;
}

/**
 * A signed transfer intent.
 */
export interface PolygonGaslessTransferRequest extends PolygonGaslessTransfer {
    deadline: IntString; // Unix seconds
}

export interface PolygonTokenPermit { // A signed permit, v is 27 or 28
    mode: 'permit';
    v: number;
    r: HexString;
    s: HexString;
}

export interface SignPolygonGaslessTransferRequest extends BasicRequest {
    operation?: 'transfer';
    request: PolygonGaslessTransfer;
    /**
     * The sender's current permit nonce in the token contract (`nonces(from)`).
     */
    tokenNonce: number;
    recipientLabel?: string;
}

/**
 * The signed transfer in the shape of the relay's POST /v1/transfer body. It contains a token permit, so do not
 * persist or log it.
 */
export interface SignedPolygonGaslessTransfer {
    request: PolygonGaslessTransferRequest;
    signature: HexString; // Over the GaslessTransfer typed data, which includes the authorization
    authorization: PolygonTokenPermit;
}

export type SignPolygonTransactionRequest = SignPolygonGaslessTransferRequest;
export type SignedPolygonTransaction = SignedPolygonGaslessTransfer;

export type RpcRequest = SignTransactionRequest
                       | CreateMultisigCommitmentsRequest
                       | SignMultisigTransactionRequest
                       | SignStakingRequest
                       | SignBridgeLockRequest
                       | SignBridgeReleaseRequest
                       | CreateCashlinkRequest
                       | ManageCashlinkRequest
                       | CheckoutRequest
                       | BasicRequest
                       | SimpleRequest
                       | ChooseAddressRequest
                       | OnboardRequest
                       | RenameRequest
                       | SignMessageRequest
                       | ExportRequest
                       | SignBtcTransactionRequest
                       | AddBtcAddressesRequest
                       | SignPolygonTransactionRequest
                       | SetupSwapRequest
                       | RefundSwapRequest
                       | ConnectAccountRequest;

export type RpcResult = SignedTransaction
                      | SignedTransaction[] // Can be returned by SIGN_TRANSACTION (multi-tx) or SIGN_STAKING
                      | MultisigCommitments
                      | PartialSignature
                      | Account
                      | Account[]
                      | SimpleResult
                      | ChooseAddressResult
                      | Address
                      | Cashlink
                      | Cashlink[]
                      | SignedMessage
                      | ExportResult
                      | SignedBtcTransaction
                      | AddBtcAddressesResult
                      | SignedPolygonTransaction
                      | SetupSwapResult
                      | ConnectedAccount;

export type ResultByRequestType<T> =
    T extends RequestType.RENAME ? Account :
    T extends RequestType.ONBOARD | RequestType.SIGNUP | RequestType.LOGIN
            | RequestType.MIGRATE | RequestType.LIST ? Account[] :
    T extends RequestType.LIST_CASHLINKS ? Cashlink[] :
    T extends RequestType.CHOOSE_ADDRESS ? ChooseAddressResult :
    T extends RequestType.ADD_ADDRESS ? Address :
    // SIGN_TRANSACTION returns a single SignedTransaction iff a single transaction was signed (also for a
    // one-element transactions array), and an array for multiple transactions.
    T extends RequestType.SIGN_TRANSACTION ? SignedTransaction | SignedTransaction[] :
    T extends RequestType.CREATE_MULTISIG_COMMITMENTS ? MultisigCommitments :
    T extends RequestType.SIGN_MULTISIG_TRANSACTION ? PartialSignature :
    T extends RequestType.SIGN_STAKING ? SignedTransaction[] :
    T extends RequestType.SIGN_BRIDGE_LOCK | RequestType.SIGN_BRIDGE_RELEASE ? SignedTransaction :
    T extends RequestType.CHECKOUT ? SignedTransaction | SimpleResult :
    T extends RequestType.SIGN_MESSAGE ? SignedMessage :
    T extends RequestType.LOGOUT | RequestType.CHANGE_PASSWORD ? SimpleResult :
    T extends RequestType.EXPORT ? ExportResult :
    T extends RequestType.CREATE_CASHLINK | RequestType.MANAGE_CASHLINK ? Cashlink :
    T extends RequestType.SIGN_BTC_TRANSACTION ? SignedBtcTransaction :
    T extends RequestType.SIGN_POLYGON_TRANSACTION ? SignedPolygonTransaction :
    T extends RequestType.ACTIVATE_BITCOIN ? Account :
    T extends RequestType.ACTIVATE_POLYGON ? Account :
    T extends RequestType.ADD_BTC_ADDRESSES ? AddBtcAddressesResult :
    T extends RequestType.SETUP_SWAP ? SetupSwapResult :
    T extends RequestType.CONNECT_ACCOUNT ? ConnectedAccount :
    never;
