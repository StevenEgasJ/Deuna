import Account from "../models/Account.js";

export const getAccountOrThrow = async (accountId) => {
  const account = await Account.findById(accountId);
  if (!account) {
    const err = new Error("Account not found");
    err.status = 404;
    throw err;
  }
  if (account.status !== "ACTIVE") {
    const err = new Error("Account is not active");
    err.status = 409;
    throw err;
  }
  return account;
};

export const resetDailyLimitIfNeeded = (account) => {
  const today = new Date().toISOString().slice(0, 10);
  if (account.limits.dailyTransferDate !== today) {
    account.limits.dailyTransferDate = today;
    account.limits.dailyTransferUsed = 0;
  }
};

export const applyDefaultLimitIfNeeded = (account) => {
  if (!account.limits.dailyTransferLimit) {
    const defaultLimit = Number(process.env.DAILY_LIMIT_DEFAULT || 0);
    account.limits.dailyTransferLimit = defaultLimit;
  }
};

export const ensureDailyLimit = (account, amount) => {
  const limit = account.limits.dailyTransferLimit || 0;
  if (limit > 0 && account.limits.dailyTransferUsed + amount > limit) {
    const err = new Error("Daily transfer limit exceeded");
    err.status = 409;
    throw err;
  }
};
