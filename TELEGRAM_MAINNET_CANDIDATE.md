# Separate Telegram-linked Mainnet contract candidate

This branch prepares a new, independent Gaming Stars program deployment for
the Telegram-linked Solana web application. It must never upgrade, reuse, or
change the existing Just2More Mainnet program.

## Source and isolation

- Branch: `codex/telegram-mainnet-contract-candidate`
- Source baseline: `codex/contract-hardening` at `37b826a`
- Existing Mainnet program (read-only reference only):
  `5X2xYZ1oAebuc8NNMHa3LNgATow8QoFPuFraji93psJp`
- The new deployment requires a newly generated program keypair, new Program
  ID, new upgrade authority, new factory state, new vaults, and new lookup
  table.
- Never use the existing Mainnet program keypair, authority, factory, vaults,
  database, or operator keys.

## Player-facing behavior

The hardening changes preserve the intended ticket, referral, payout, refund,
forfeit, pause, and game-over rules. They add strict checks for settlement
amounts, beneficiaries, ticket identity, resolution kinds, and pool
configuration.

For the first Mainnet candidate, administrative withdrawals from global
insurance liquidity are disabled. This does not change a player's ticket or
refund flow. It prevents insurance funds from being withdrawn while an active
refund liability may exist. Re-enabling withdrawals requires an audited
per-mint liability-reserve design.

## Release blockers

Do not deploy or accept real funds until all items are complete:

1. Generate and securely custody a brand-new program keypair and upgrade
   authority outside Git.
2. Replace `declare_id!` and the Anchor Mainnet program entry with the new
   Program ID, then rebuild the IDL from that exact source.
3. Restore the TypeScript LiteSVM test harness and obtain a fully green test
   run. The current local dependency installation does not provide a usable
   program binary to the harness; Rust unit tests pass, but that is not enough.
4. Add an adversarial test proving global-liquidity withdrawals always fail.
5. Run all payout, refund, forfeit, insured-expiry, replay, beneficiary,
   operator-rotation, and batch-settlement tests against the exact release
   binary.
6. Obtain an independent Solana security audit of the exact binary and IDL.
7. Verify the deployed bytecode hash against the audited local artifact.
8. Initialize only new factory/vault accounts and perform a capped private
   Mainnet canary before public access.

No Mainnet deployment has been performed from this branch.
