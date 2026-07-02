import Student from '../models/Student.js';
import Teacher from '../models/Teacher.js';

/**
 * Get dashboard statistics
 * @returns {Object} { totalStudents, totalTeachers }
 */
const getDashboardStats = async () => {
  const [totalStudents, totalTeachers] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments()
  ]);

  return {
    totalStudents,
    totalTeachers
  };
};

export {
  getDashboardStats
};
export default {
  getDashboardStats
};
