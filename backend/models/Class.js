import mongoose from 'mongoose';

const classSchema = new mongoose.Schema({
  className: { type: String, required: true, unique: true },
  grade: { type: Number, required: true },
  homeroomTeacher: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
  totalStudents: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model("Class", classSchema);
