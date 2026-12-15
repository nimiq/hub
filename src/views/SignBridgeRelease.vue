<template></template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator';
import { Getter } from 'vuex-class';
import KeyguardClient from '@nimiq/keyguard-client';
import { ParsedSignBridgeReleaseRequest } from '../lib/RequestTypes';
import { Static } from '../lib/StaticStore';
import { WalletInfo } from '../lib/WalletInfo';

@Component
export default class SignBridgeRelease extends Vue {
    @Static private request!: ParsedSignBridgeReleaseRequest;
    @Getter private findWalletByAddress!: (address: string, includeContracts: boolean) => WalletInfo | undefined;

    public created() {
        // Forward user through Hub to Keyguard
        const { recipient } = this.request;
        // existence checked in RpcApi
        const account = this.findWalletByAddress(recipient.toUserFriendlyAddress(), false)!;
        const signer = account.findSignerForAddress(recipient)!;

        const request: KeyguardClient.SignBridgeReleaseRequest = {
            appName: this.request.appName,

            keyId: account.keyId,
            keyPath: signer.path,
            keyLabel: account.labelForKeyguard,

            bridge: this.request.bridge.serialize(),
            recipient: recipient.serialize(),
            recipientLabel: signer.label,
            burnRecord: this.request.burnRecord,
            merkleProof: this.request.merkleProof,
            oracleStateIndex: this.request.oracleStateIndex,
            fee: this.request.fee,
            validityStartHeight: this.request.validityStartHeight,
        };

        const client = this.$rpc.createKeyguardClient(true);
        client.signBridgeRelease(request);
    }
}
</script>
