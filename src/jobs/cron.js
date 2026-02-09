import cron from "node-cron";
import QrRequest from "../models/QrRequest.js";
import Transaction from "../models/Transaction.js";

export const startJobs = () => {
  cron.schedule("*/1 * * * *", async () => {
    const now = new Date();
    await QrRequest.updateMany(
      { status: "PENDIENTE", expiresAt: { $lte: now } },
      { $set: { status: "EXPIRADA" } }
    );

    const expireMinutes = Number(process.env.CRON_EXPIRE_MINUTES || 15);
    const cutoff = new Date(Date.now() - expireMinutes * 60 * 1000);
    await Transaction.updateMany(
      { status: "PENDIENTE", createdAt: { $lte: cutoff } },
      { $set: { status: "FALLIDA" } }
    );
  });
};
