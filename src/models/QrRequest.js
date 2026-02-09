import mongoose from "mongoose";

const qrRequestSchema = new mongoose.Schema(
  {
    merchantCustomerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "USD" },
    reference: { type: String, default: "" },
    expiresAt: { type: Date, required: true },
    status: { type: String, enum: ["PENDIENTE", "PAGADA", "EXPIRADA"], default: "PENDIENTE" },
    token: { type: String, required: true, unique: true }
  },
  { timestamps: true, collection: "solicitudes_qr" }
);

export default mongoose.model("QrRequest", qrRequestSchema);
