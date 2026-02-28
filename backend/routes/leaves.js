const express = require('express');
const router = express.Router();
const {
  createLeave,
  getMyLeaves,
  getPendingLeaves,
  getAllLeaves,
  approveLeave,
  rejectLeave,
  getLeaveStats,
} = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.get('/stats', getLeaveStats);
router.get('/my', getMyLeaves);
router.get('/pending', getPendingLeaves);
router.get('/', authorize('HR'), getAllLeaves);
router.post('/', createLeave);
router.put('/:id/approve', authorize('MANAGER', 'ASSIGNED', 'HR'), approveLeave);
router.put('/:id/reject', authorize('MANAGER', 'ASSIGNED', 'HR'), rejectLeave);

module.exports = router;