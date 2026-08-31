# Just2More Devnet Contract Security Review

Date: 2026-08-31

Scope: `programs/gaming-stars` on the isolated Telegram Devnet branch. This is a focused source review and test pass, not a substitute for an independent pre-mainnet audit.

## Hardening branch status

The separate `codex/contract-hardening` branch now contains source-level remediations for J2M-01, J2M-02, J2M-03, J2M-05, J2M-06, and the non-zero/duplicate configuration portion of J2M-07. These changes have not been deployed to Devnet or Mainnet.

- Forfeit and insured-expiry treasury legs must terminate at a token account owned by the factory `dev_wallet`.
- Payout totals are derived from the recorded ticket principal and instance payout ratio.
- Refund mint and amount must match the recorded entry mint and ticket principal.
- Every single and batch settlement is bound to the recorded instance and ticket ID.
- Settlement and resolution kinds must form a valid pair.
- Instance deployment rejects zero prices, ratios, durations, and duplicate mint lists.
- The same checks are present in single and batch settlement paths.

J2M-04 remains open because correctly reserving insurance liabilities requires an account-layout/state migration rather than a safe local validation change. Ratio policy bounds from J2M-07 also remain a business-rule decision; the branch prevents zero/invalid arithmetic without imposing an arbitrary maximum.

## Executive summary

The ticket-purchase path has strong mint, vault, amount, signer, nonce, and operator-proof checks. A normal player cannot choose a cheaper ticket amount, reuse the same active-entry PDA, substitute a payment mint, or redirect the entry fee.

The main risk in the deployed contract is the settlement trust model. The hardening branch addresses the direct settlement-drain paths, but production use should remain blocked until that branch is integration-tested, J2M-04 is designed and implemented, and an independent audit is completed.

## Findings

### J2M-01 — Critical — Forfeit settlement can redirect treasury funds

`settle_forfeit` passes `None` as the expected beneficiary to `execute_treasury_legs`. The helper validates the source treasury PDA and token mint, but does not validate the owner of the destination token account when no beneficiary is supplied.

Impact: a compromised operator can use one active ticket to transfer an arbitrary amount, up to the treasury balance, to an attacker-controlled token account.

Required remediation:

- Define the only valid forfeit destination on-chain, such as the master or a dedicated protocol vault.
- Validate the destination owner/PDA for every forfeit transfer.
- Derive or cap the transferable amount from the ticket's recorded principal and the instance rules.

### J2M-02 — Critical — Settlement amounts are operator-controlled

Payout transfer legs and refund amounts are accepted from instruction arguments. The contract checks vault balances but does not derive the expected payout from `principal_amount`, `payout_ratio_num`, and `payout_ratio_den`. Refunds are not capped to the ticket principal.

Impact: a compromised operator can overpay one valid beneficiary and drain treasury or global insurance liquidity.

Required remediation:

- Calculate the exact payout on-chain using checked integer arithmetic.
- Require the payout mint to match the ticket entry mint unless an explicit, deterministic cross-mint rule exists.
- Require refunds to equal the permitted amount recorded by the ticket/instance rules.
- Reject extra transfer legs and totals that do not exactly match the calculated amount.

### J2M-03 — High — Insured-expiry treasury legs have no fixed destination

`settle_insured_expiry` also executes treasury legs with no expected beneficiary. Although the liquidity refund is beneficiary-checked, treasury legs can target arbitrary token-account owners.

Impact: a compromised operator may redirect remaining treasury funds during an insured expiry.

Required remediation: remove unnecessary treasury legs or enforce a single protocol-owned destination and exact amount.

### J2M-04 — High — Global insurance liquidity can be withdrawn without liability checks

The master wallet can withdraw any available amount from the global liquidity vault. The contract does not reserve funds for active insured tickets.

Impact: legitimate insured refunds can become insolvent even when the UI previously showed insurance as available.

Required remediation:

- Track reserved insurance liability per mint on-chain.
- Permit withdrawal only from `vault_balance - reserved_liability`.
- Decrease the reserve exactly once when an insured ticket settles.

### J2M-05 — Medium — Settlement `ticket_id` is not bound to the ticket record

Settlement handlers write `args.ticket_id` into the receipt but do not require it to equal `ticket_record.ticket_id`.

Impact: funds are still protected by the owner-derived ticket PDA, but receipts and backend reconciliation can contain an incorrect ticket ID.

Required remediation: add an equality check in every single and batch settlement path.

### J2M-06 — Medium — Resolution kind is not constrained by settlement kind

The operator can record combinations such as a payout with `Loss` or a forfeit with `Win`.

Impact: inconsistent on-chain history can break analytics, disputes, and reconciliation.

Required remediation: enforce an explicit settlement-kind/resolution-kind matrix on-chain.

### J2M-07 — Medium — Deployment accepts economically unsafe zero/invalid values

Instance deployment verifies a non-zero payout denominator, but permits zero ticket price, zero durations, zero payout numerator, duplicate mints, and potentially nonsensical ratios.

Impact: an authorized admin mistake can deploy a pool that is unusable or economically incorrect.

Required remediation: enforce non-zero prices and durations, unique mint lists, and bounded payout ratios.

## Positive controls observed

- Ticket amounts use checked integer arithmetic and atomic token units.
- Payment mint must be accepted by the instance and match all token accounts.
- Treasury and global-liquidity vaults are PDA-derived and checked.
- The user owns the debited token account and signs the transaction.
- Operator entry proofs are domain-separated, short-lived, bound to user/game/mint/amount, and replay-protected by a nonce PDA.
- One active ticket per user and instance is enforced by PDA initialization.
- Settlement receipt PDAs prevent reuse of the same settlement ID.
- Ticket state transitions prevent resolving the same live ticket twice.
- Token transfers use `transfer_checked` with the mint decimals.

## Verification completed

- `cargo test --workspace`: 5/5 passed on the hardening branch, including focused settlement-binding, arithmetic-overflow, resolution-matrix, payout-calculation, and duplicate-mint tests.
- Isolated Devnet program deployment and authority verification: passed.
- Sponsored zero-SOL ticket entry on the application instance: passed.
- Telegram frontend tests: 52/52 passed.
- Backend tests: 379/379 passed after retrying one known timing-sensitive Swagger test.

## Release recommendation

The currently deployed contract remains suitable only for isolated Devnet UX testing with valueless test tokens. The hardening branch is not approved for Mainnet or real user funds until it is integration-tested, J2M-04 is addressed, and an independent review is completed.
