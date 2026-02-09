import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["TRANSFER", "RECARGA", "QR_PAYMENT"], required: true },
    status: {
      type: String,
      enum: ["PENDIENTE", "CONFIRMADA", "FALLIDA", "REVERSADA"],
      default: "PENDIENTE"
    },
    amount: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    fee: { type: Number, default: 0 },
    totalDebit: { type: Number, default: 0 },
    reference: { type: String, default: "" },
    fromAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
    toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
    externalDestination: {
      bankCode: { type: String, default: "" },
      accountNumber: { type: String, default: "" },
      beneficiaryName: { type: String, default: "" }
    },
    trace: {
      createdBy: { type: String, default: "system" },
      channel: { type: String, default: "api" },
      ip: { type: String, default: "" },
      device: { type: String, default: "" }
    }
  },
  { timestamps: true, collection: "transacciones" }
);

export default mongoose.model("Transaction", transactionSchema);
