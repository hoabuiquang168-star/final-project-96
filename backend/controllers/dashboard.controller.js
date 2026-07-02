import dashboardService from '../services/dashboard.service.js';
import { sendSuccess } from '../utils/response.js';
import asyncHandler from '../middlewares/asyncHandler.js';

/**
 * Controller to get dashboard statistics
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await dashboardService.getDashboardStats();
  return sendSuccess(res, stats, "Dashboard statistics retrieved successfully");
});

export {
  getDashboardStats
};
export default {
  getDashboardStats
};
