import authService from '../services/auth.service.js';
import { sendSuccess, sendError } from '../utils/response.js';
import asyncHandler from '../middlewares/asyncHandler.js';

/**
 * Controller for user login
 */
const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return sendError(res, "Please provide username and password", null, 400);
  }

  try {
    const result = await authService.login(username, password);
    return sendSuccess(res, result, "Login successful");
  } catch (error) {
    return sendError(res, error.message, null, 401);
  }
});

export {
  login
};
export default {
  login
};
