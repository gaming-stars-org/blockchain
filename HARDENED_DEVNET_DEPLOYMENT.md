# Isolated Hardening Devnet Deployment

Date: 2026-09-01

This deployment is a separate Solana Devnet test environment. It does not replace or modify the Just2More Mainnet program or the earlier Telegram Devnet program.

## On-chain identifiers

- Program ID: `J2qw8a3eVWyfpaKhugKSCszEbMwudatPv9M29dauR1qK`
- Upgrade authority: `F1uEvQfG4ALSbVr6TMCkn7nnxsVcjYVH8WTqpe5Moq6A`
- Test instance ID: `910000001`
- Test instance PDA: `53CRiDNSRKjxf6s4EeqEjyCVJL2TgEov2DY4dLTSXwcb`
- Entry lookup table: `3aNK6Qq7ZzsVuz6G34sQCrKxZeDmcGTfpo8nKCyHw8TV`
- Test mint A: `YDPEfyMwNczpF8UkHq5rCzGXJPMyTuEianZW6HDWMyx`
- Test mint B: `8cFqV34zWsWuZ3KdfL3LDJatAKZRY3jqbAUxPtF5R3u6`

Private signing material is stored outside the repository.

## Verification

- Anchor SBF build completed successfully.
- Native Rust tests: 5/5 passed.
- The latest local binary matches the on-chain program byte-for-byte; the on-chain account retains only 64 trailing zero-padding bytes from its original deployment capacity.
- Factory, instance, treasury vaults, and global liquidity vaults were initialized independently under the new Program ID.
- Two real sponsored entries succeeded from fresh players that started with zero SOL.
- Single settlement checks rejected an attacker-controlled destination and an oversized amount, then accepted the valid protocol destination and exact amount.
- Batch settlement checks rejected the same attacks without changing ticket state, then accepted the valid settlement.
- No temporary deployment buffers remain open.

## Isolation

- Mainnet Program ID remains unchanged: `5X2xYZ1oAebuc8NNMHa3LNgATow8QoFPuFraji93psJp`.
- Previous Telegram Devnet Program ID remains unchanged: `4UWTDFzrjkXNFsmmnwjiDRi8TFmHJewCRtn76tRBmSgQ`.
- No production or existing staging application currently points to this hardening deployment.

## Remaining release blocker

Insurance liability reservation (J2M-04) still requires an explicit account-layout migration and an independent security review before any Mainnet deployment.
