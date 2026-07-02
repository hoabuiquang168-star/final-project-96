import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  studentCode: { type: String, required: true, unique: true },
  fullName: { type: String, required: true },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  dob: { type: Date },
  email: { type: String },
  phone: { type: String },
  className: { type: String },
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class' },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export default mongoose.model("Student", studentSchema);
