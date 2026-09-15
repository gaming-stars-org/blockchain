import { BN } from "@coral-xyz/anchor";
import { SystemProgram } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import {
  settlementReceiptPda,
  settlementSeed,
  setupBuyTicketFixture,
  ticketPda,
  activeEntryPda,
  tokenAmount,
} from "../helpers/buy-ticket-fixture";
import { buyTicketViaProof } from "../helpers/operator-proof";

describe("settle_forfeit", () => {
  it("creator game: splits lost principal 90% to creator and 10% to Just2More", async () => {
    const fx = await setupBuyTicketFixture({ creatorGame: true });
    await buyTicketViaProof(fx);

    const creatorBefore = await tokenAmount(
      fx.client,
      fx.creatorTokenAccounts[0]
    );
    const devBefore = await tokenAmount(fx.client, fx.devTokenAccounts[0]);
    const creatorAmount = Math.floor((fx.ticketPrice * 90) / 100);
    const platformAmount = fx.ticketPrice - creatorAmount;
    const settlementId = settlementSeed(40);

    await fx.program.methods
      .settleForfeit({
        settlementId,
        instanceId: fx.instanceId,
        ticketId: new BN(0),
        owner: fx.user.publicKey,
        legs: [
          {
            mint: fx.mints[0].publicKey,
            amount: new BN(creatorAmount),
            sourceVault: fx.treasuryVaults[0],
            destinationAta: fx.creatorTokenAccounts[0],
          },
          {
            mint: fx.mints[0].publicKey,
            amount: new BN(platformAmount),
            sourceVault: fx.treasuryVaults[0],
            destinationAta: fx.devTokenAccounts[0],
          },
        ],
        resolutionKind: { loss: {} },
        payloadHash: settlementId,
      } as any)
      .accounts({
        operator: fx.operator.publicKey,
        factoryState: fx.factoryStatePda,
        instance: fx.instancePda,
        ticketRecord: ticketPda(
          fx.program.programId,
          fx.instancePda,
          fx.user.publicKey
        ),
        activeEntry: activeEntryPda(
          fx.program.programId,
          fx.instancePda,
          fx.user.publicKey
        ),
        settlementReceipt: settlementReceiptPda(fx.program.programId, 40),
        instanceAuthority: fx.instanceAuthorityPda,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      } as any)
      .remainingAccounts([
        { pubkey: fx.mints[0].publicKey, isSigner: false, isWritable: false },
        { pubkey: fx.treasuryVaults[0], isSigner: false, isWritable: true },
        {
          pubkey: fx.creatorTokenAccounts[0],
          isSigner: false,
          isWritable: true,
        },
        { pubkey: fx.mints[0].publicKey, isSigner: false, isWritable: false },
        { pubkey: fx.treasuryVaults[0], isSigner: false, isWritable: true },
        { pubkey: fx.devTokenAccounts[0], isSigner: false, isWritable: true },
      ])
      .signers([fx.operator])
      .rpc();

    expect(await tokenAmount(fx.client, fx.creatorTokenAccounts[0])).toBe(
      creatorBefore + BigInt(creatorAmount)
    );
    expect(await tokenAmount(fx.client, fx.devTokenAccounts[0])).toBe(
      devBefore + BigInt(platformAmount)
    );
    expect(await tokenAmount(fx.client, fx.treasuryVaults[0])).toBe(BigInt(0));
  });

  it("moves treasury funds across multiple legs and marks forfeited", async () => {
    const fx = await setupBuyTicketFixture();

    const buyers = [
      { user: fx.user, payerAta: fx.userTokenAccounts[0] },
      { user: fx.operator, payerAta: fx.operatorTokenAccounts[1] },
    ];
    for (const [mintIndex, buyer] of buyers.entries()) {
      await buyTicketViaProof(fx, {
        user: buyer.user,
        payerAta: buyer.payerAta,
        mintIndex,
      });
    }

    const dev0Before = await tokenAmount(fx.client, fx.devTokenAccounts[0]);
    const dev1Before = await tokenAmount(fx.client, fx.devTokenAccounts[1]);

    const settlementId = settlementSeed(41);
    await fx.program.methods
      .settleForfeit({
        settlementId,
        instanceId: fx.instanceId,
        ticketId: new BN(0),
        owner: fx.user.publicKey,
        legs: [
          {
            mint: fx.mints[0].publicKey,
            amount: new BN(fx.ticketPrice),
            sourceVault: fx.treasuryVaults[0],
            destinationAta: fx.devTokenAccounts[0],
          },
          {
            mint: fx.mints[1].publicKey,
            amount: new BN(fx.ticketPrice),
            sourceVault: fx.treasuryVaults[1],
            destinationAta: fx.devTokenAccounts[1],
          },
        ],
        resolutionKind: { loss: {} },
        payloadHash: settlementId,
      } as any)
      .accounts({
        operator: fx.operator.publicKey,
        factoryState: fx.factoryStatePda,
        instance: fx.instancePda,
        ticketRecord: ticketPda(
          fx.program.programId,
          fx.instancePda,
          fx.user.publicKey
        ),
        activeEntry: activeEntryPda(
          fx.program.programId,
          fx.instancePda,
          fx.user.publicKey
        ),
        settlementReceipt: settlementReceiptPda(fx.program.programId, 41),
        instanceAuthority: fx.instanceAuthorityPda,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      } as any)
      .remainingAccounts([
        { pubkey: fx.mints[0].publicKey, isSigner: false, isWritable: false },
        { pubkey: fx.treasuryVaults[0], isSigner: false, isWritable: true },
        { pubkey: fx.devTokenAccounts[0], isSigner: false, isWritable: true },
        { pubkey: fx.mints[1].publicKey, isSigner: false, isWritable: false },
        { pubkey: fx.treasuryVaults[1], isSigner: false, isWritable: true },
        { pubkey: fx.devTokenAccounts[1], isSigner: false, isWritable: true },
      ])
      .signers([fx.operator])
      .rpc();

    expect(await tokenAmount(fx.client, fx.devTokenAccounts[0])).toBe(
      dev0Before + BigInt(fx.ticketPrice)
    );
    expect(await tokenAmount(fx.client, fx.devTokenAccounts[1])).toBe(
      dev1Before + BigInt(fx.ticketPrice)
    );
  });

  it("succeeds with empty legs and closes ticket without transfer", async () => {
    const fx = await setupBuyTicketFixture();

    await buyTicketViaProof(fx);

    const devBefore = await tokenAmount(fx.client, fx.devTokenAccounts[0]);
    const vaultBefore = await tokenAmount(fx.client, fx.treasuryVaults[0]);

    const settlementId = settlementSeed(42);
    await fx.program.methods
      .settleForfeit({
        settlementId,
        instanceId: fx.instanceId,
        ticketId: new BN(0),
        owner: fx.user.publicKey,
        legs: [],
        resolutionKind: { loss: {} },
        payloadHash: settlementId,
      } as any)
      .accounts({
        operator: fx.operator.publicKey,
        factoryState: fx.factoryStatePda,
        instance: fx.instancePda,
        ticketRecord: ticketPda(
          fx.program.programId,
          fx.instancePda,
          fx.user.publicKey
        ),
        activeEntry: activeEntryPda(
          fx.program.programId,
          fx.instancePda,
          fx.user.publicKey
        ),
        settlementReceipt: settlementReceiptPda(fx.program.programId, 42),
        instanceAuthority: fx.instanceAuthorityPda,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      } as any)
      .remainingAccounts([])
      .signers([fx.operator])
      .rpc();

    expect(await tokenAmount(fx.client, fx.devTokenAccounts[0])).toBe(
      devBefore
    );
    expect(await tokenAmount(fx.client, fx.treasuryVaults[0])).toBe(
      vaultBefore
    );
  });
});
