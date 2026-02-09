import mongoose from "mongoose";
import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";
import QrRequest from "../models/QrRequest.js";
import {
  getAccountOrThrow,
  resetDailyLimitIfNeeded,
  applyDefaultLimitIfNeeded,
  ensureDailyLimit
} from "./accountService.js";

const transferFeeRate = 0.005;

const withOptionalSession = async (fn) => {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => fn(session));
  } catch (err) {
    const message = err?.message || "";
    if (message.includes("Transaction numbers") || message.includes("replica set")) {
      return fn(null);
    }
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw err;
  } finally {
    session.endSession();
  }
};

export const createTransfer = async ({
  fromAccountId,
  toAccountId,
  externalDestination,
  amount,
  reference,
  trace
}) => {
  const fee = Number((amount * transferFeeRate).toFixed(2));
  const totalDebit = amount + fee;

  return withOptionalSession(async (session) => {
    const sessionOpts = session ? { session } : undefined;
    const fromAccount = await getAccountOrThrow(fromAccountId);
    resetDailyLimitIfNeeded(fromAccount);
    applyDefaultLimitIfNeeded(fromAccount);
    ensureDailyLimit(fromAccount, amount);

    if (fromAccount.balance < totalDebit) {
      const err = new Error("Insufficient funds");
      err.status = 409;
      throw err;
    }

    let toAccount = null;
    if (toAccountId) {
      toAccount = await getAccountOrThrow(toAccountId);
    }

    fromAccount.balance -= totalDebit;
    fromAccount.limits.dailyTransferUsed += amount;

    if (toAccount) {
      toAccount.balance += amount;
    }

    const transaction = await Transaction.create([
      {
        type: "TRANSFER",
        status: "CONFIRMADA",
        amount,
        fee,
        totalDebit,
        reference,
        fromAccountId,
        toAccountId: toAccount ? toAccount._id : null,
        externalDestination: toAccount ? undefined : externalDestination,
        trace
      }
    ], sessionOpts);

    await fromAccount.save(sessionOpts);
    if (toAccount) {
      await toAccount.save(sessionOpts);
    }

    return transaction[0];
  });
};

export const createTopup = async ({ toAccountId, amount, reference, trace }) => {
  return withOptionalSession(async (session) => {
    const sessionOpts = session ? { session } : undefined;
    const toAccount = await getAccountOrThrow(toAccountId);
    toAccount.balance += amount;

    const transaction = await Transaction.create([
      {
        type: "RECARGA",
        status: "CONFIRMADA",
        amount,
        fee: 0,
        totalDebit: 0,
        reference,
        toAccountId,
        trace
      }
    ], sessionOpts);

    await toAccount.save(sessionOpts);
    return transaction[0];
  });
};

export const createQrRequest = async ({
  merchantCustomerId,
  accountId,
  amount,
  currency,
  reference,
  expiresAt,
  token
}) => {
  return QrRequest.create({
    merchantCustomerId,
    accountId,
    amount,
    currency,
    reference,
    expiresAt,
    token
  });
};

export const payQrRequest = async ({ qrId, payerAccountId, trace }) => {
  return withOptionalSession(async (session) => {
    const sessionOpts = session ? { session } : undefined;
    const qrRequestQuery = QrRequest.findById(qrId);
    const qrRequest = session ? await qrRequestQuery.session(session) : await qrRequestQuery;
    if (!qrRequest) {
      const err = new Error("QR request not found");
      err.status = 404;
      throw err;
    }
    if (qrRequest.status !== "PENDIENTE") {
      const err = new Error("QR request is not pending");
      err.status = 409;
      throw err;
    }
    if (qrRequest.expiresAt <= new Date()) {
      qrRequest.status = "EXPIRADA";
      await qrRequest.save(sessionOpts);
      const err = new Error("QR request expired");
      err.status = 409;
      throw err;
    }

    const payer = await getAccountOrThrow(payerAccountId);
    const merchant = await getAccountOrThrow(qrRequest.accountId);

    if (payer.balance < qrRequest.amount) {
      const err = new Error("Insufficient funds");
      err.status = 409;
      throw err;
    }

    payer.balance -= qrRequest.amount;
    merchant.balance += qrRequest.amount;

    const transaction = await Transaction.create([
      {
        type: "QR_PAYMENT",
        status: "CONFIRMADA",
        amount: qrRequest.amount,
        fee: 0,
        totalDebit: qrRequest.amount,
        reference: qrRequest.reference,
        fromAccountId: payerAccountId,
        toAccountId: merchant._id,
        trace
      }
    ], sessionOpts);

    qrRequest.status = "PAGADA";

    await payer.save(sessionOpts);
    await merchant.save(sessionOpts);
    await qrRequest.save(sessionOpts);

    return transaction[0];
  });
};
