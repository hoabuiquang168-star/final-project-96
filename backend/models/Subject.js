import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema({
  subjectCode: { type: String, required: true, unique: true },
  subjectName: { type: String, required: true },
  credit: { type: Number, required: true }
}, { timestamps: true });

export default mongoose.model("Subject", subjectSchema);
