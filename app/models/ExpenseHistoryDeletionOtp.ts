import mongoose, { Schema } from "mongoose";

const ExpenseHistoryDeletionOtpSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true, index: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    issuedAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    verifiedAt: { type: Date, default: null },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const ExpenseHistoryDeletionOtp =
  mongoose.models.ExpenseHistoryDeletionOtp ||
  mongoose.model("ExpenseHistoryDeletionOtp", ExpenseHistoryDeletionOtpSchema);

export default ExpenseHistoryDeletionOtp;
