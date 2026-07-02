import mongoose from 'mongoose';

const teacherSchema = new mongoose.Schema({
  teacherCode: { type: String, required: true, unique: true },
  fullName: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  email: { type: String },
  phone: { type: String },
  specialization: { type: String },
  subjectCode: { type: String },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model("Teacher", teacherSchema);
