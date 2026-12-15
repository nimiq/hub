<template></template>

<script lang="ts">
import { Component, Vue } from 'vue-property-decorator';
import { State } from 'vuex-class';
import KeyguardClient from '@nimiq/keyguard-client';
import { bridgeResultToSignedTransaction } from '../lib/BridgeRequestParsing';

@Component({})
export default class SignBridgeTransactionSuccess extends Vue {
    @State private keyguardResult!: KeyguardClient.SignTransactionResult;

    private mounted() {
        this.$rpc.resolve(bridgeResultToSignedTransaction(this.keyguardResult));
    }
}
</script>
