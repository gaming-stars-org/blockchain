# Isolated Creator Revenue Devnet Deployment

Date: 2026-09-15

This deployment is a separate Solana Devnet test environment for creator games and the 90/10 creator revenue split. It does not replace or modify the Just2More Mainnet program, the Telegram Devnet program, or the earlier hardening deployment.

## On-chain identifiers

- Program ID: `59PxgpDXdKNDLWLz6bL8KkQupwCv5BybJSB1KSNmpaPj`
- ProgramData account: `7naGdAqAWhBRVYX42d88wGhZgGJ66aKkVaGHtvaZoCM1`
- Upgrade authority: `F1uEvQfG4ALSbVr6TMCkn7nnxsVcjYVH8WTqpe5Moq6A`
- Deployment transaction: `53iYgvGwMfo9fsyLmQ7iSEgVhhnRPTcYo1ahKJobXNtq6n4P5oVawwumV56GHGUfVQbvctXxjvkBpzBjwx3mRwXh`
- Test instance ID: `920000001`
- Test instance PDA: `6eCNvytCUe5tWi7o7uCRPoDoqTn1GqFumhwbmdAktBBj`
- Entry lookup table: `96dKihGKJVfSpxB6yfVijqfvHQQF21mhUMoCaNioZ1n`
- Test mint A: `YDPEfyMwNczpF8UkHq5rCzGXJPMyTuEianZW6HDWMyx`
- Test mint B: `8cFqV34zWsWuZ3KdfL3LDJatAKZRY3jqbAUxPtF5R3u6`

Private signing material is stored outside the repository.

## Revenue rules under test

- Creator game entry fees: 90% to the creator and 10% to Just2More.
- Lost creator-game ticket principal: 90% to the creator and 10% to Just2More.
- Insured creator-game expiry principal: 90% to the creator and 10% to Just2More while the player refund is paid from global insurance liquidity.
- Insurance premiums remain in the global insurance-liquidity pool because they fund the refund liability.
- Standard Just2More games retain their existing settlement behavior.

## Verification completed

- Anchor SBF build completed successfully.
- Local binary SHA-256: `41782d75baced5b04a660a7a74aaf0310d804ae7a58bbed546b46a6cdfe2f821`.
- The dumped on-chain binary matches the local binary byte-for-byte.
- Factory, instance, treasury vaults, and global liquidity vaults were initialized independently under the new Program ID.
- Focused contract tests: 12/12 passed.
- Native Rust tests: 5/5 passed.

## Isolation

- Mainnet Program ID remains unchanged: `5X2xYZ1oAebuc8NNMHa3LNgATow8QoFPuFraji93psJp`.
- Existing Telegram Devnet Program ID remains unchanged: `4UWTDFzrjkXNFsmmnwjiDRi8TFmHJewCRtn76tRBmSgQ`.
- Hardened Devnet Program ID remains unchanged: `J2qw8a3eVWyfpaKhugKSCszEbMwudatPv9M29dauR1qK`.
- Only the Railway environment `creator-revenue-devnet` is intended to point to this deployment.

## Remaining release blockers

- Run the complete creator-game entry and expiry flow against this deployment and verify both 90/10 token balance deltas.
- Complete an independent security review before considering any Mainnet deployment.
- Keep insurance liability reservation tracked as a separate Mainnet blocker.
