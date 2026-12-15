<template></template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator';
import { Getter } from 'vuex-class';
import KeyguardClient from '@nimiq/keyguard-client';
import { ParsedSignBridgeLockRequest } from '../lib/RequestTypes';
import { Static } from '../lib/StaticStore';
import { WalletInfo } from '../lib/WalletInfo';

@Component
export default class SignBridgeLock extends Vue {
    @Static private request!: ParsedSignBridgeLockRequest;
    @Getter private findWalletByAddress!: (address: string, includeContracts: boolean) => WalletInfo | undefined;

    public created() {
        // Forward user through Hub to Keyguard
        const { sender } = this.request;
        const account = this.findWalletByAddress(sender.toUserFriendlyAddress(), true)!; // existence checked in RpcApi
        const contract = account.findContractByAddress(sender);
        if (contract && contract.type !== Nimiq.AccountType.Vesting) {
            this.$rpc.reject(new Error('Of the contracts, only vesting contracts can lock NIM in a bridge'));
            return;
        }
        const signer = account.findSignerForAddress(sender);
        if (!signer) {
            // The vesting contract's owner is not in the account.
            this.$rpc.reject(new Error('Address not found'));
            return;
        }

        const request: KeyguardClient.SignBridgeLockRequest = {
            appName: this.request.appName,

            keyId: account.keyId,
            keyPath: signer.path,
            keyLabel: account.labelForKeyguard,

            sender: sender.serialize(),
            senderType: contract ? Nimiq.AccountType.Vesting : Nimiq.AccountType.Basic,
            senderLabel: (contract || signer).label,
            bridge: this.request.bridge.serialize(),
            evmChainId: this.request.evmChainId,
            evmBridge: this.request.evmBridge,
            evmRecipient: this.request.evmRecipient,
            nonce: this.request.nonce,
            value: this.request.value,
            fee: this.request.fee,
            validityStartHeight: this.request.validityStartHeight,
        };

        const client = this.$rpc.createKeyguardClient(true);
        client.signBridgeLock(request);
    }
}
</script>
