import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, required: true },
    documentId: { type: String, required: true, unique: true },
    passwordHash: { type: String, default: "" },
    status: { type: String, enum: ["ACTIVE", "BLOCKED"], default: "ACTIVE" }
  },
  { timestamps: true, collection: "clientes" }
);

export default mongoose.model("Customer", customerSchema);
