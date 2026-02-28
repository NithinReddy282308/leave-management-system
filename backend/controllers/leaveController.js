const Leave = require('../models/Leave');
const User = require('../models/User');
const { sendEmail, emailTemplates } = require('../utils/email');

/*
 ┌──────────────────────────────────────────────────────────────────┐
 │  HELPER: Build the approval chain for an employee               │
 │                                                                  │
 │  Looks up the employee's managerId and assignedUserId,          │
 │  then builds an ordered array of approval steps.                │
 │  Skips steps where the approver doesn't exist.                  │
 │  Always ends with HR (approverId = null → any HR).              │
 └──────────────────────────────────────────────────────────────────┘
*/
async function buildApprovalChain(employee) {
  const chain = [];

  // Step 1: Manager (if assigned)
  if (employee.managerId) {
    const manager = await User.findById(employee.managerId);
    if (manager && manager.isActive) {
      chain.push({
        stage: 'MANAGER',
        approverId: manager._id,
        decision: null,
        decidedBy: null,
        comment: '',
        decidedAt: null,
      });
    }
  }

  // Step 2: Assigned User (if assigned)
  if (employee.assignedUserId) {
    const assigned = await User.findById(employee.assignedUserId);
    if (assigned && assigned.isActive) {
      chain.push({
        stage: 'ASSIGNED',
        approverId: assigned._id,
        decision: null,
        decidedBy: null,
        comment: '',
        decidedAt: null,
      });
    }
  }

  // Step 3: HR (always — approverId null means any HR can approve)
  chain.push({
    stage: 'HR',
    approverId: null,
    decision: null,
    decidedBy: null,
    comment: '',
    decidedAt: null,
  });

  return chain;
}

// ════════════════════════════════════════════════════════════════════
//  CREATE LEAVE
// ════════════════════════════════════════════════════════════════════

exports.createLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;

    if (new Date(startDate) > new Date(endDate)) {
      return res.status(400).json({ message: 'Start date cannot be after end date' });
    }

    // Build the approval chain for this employee
    const employee = await User.findById(req.user._id);
    const chain = await buildApprovalChain(employee);

    if (chain.length === 0) {
      return res.status(400).json({ message: 'No approval chain could be built. Contact HR.' });
    }

    const firstStep = chain[0];

    const leave = await Leave.create({
      userId: req.user._id,
      leaveType,
      startDate,
      endDate,
      reason,
      status: 'PENDING',
      approvalChain: chain,
      currentStep: 0,
      currentApproverId: firstStep.approverId, // null for HR
      currentStage: firstStep.stage,
    });

    // Send notification to the first approver
    if (firstStep.approverId) {
      const approver = await User.findById(firstStep.approverId);
      if (approver) {
        const tmpl = emailTemplates.leaveCreated(employee.name, leaveType, startDate, endDate, reason);
        sendEmail({ to: approver.email, ...tmpl });
      }
    } else {
      // First step is HR — notify all HR users
      const hrUsers = await User.find({ role: 'HR', isActive: true });
      hrUsers.forEach((hr) => {
        const tmpl = emailTemplates.leaveCreated(employee.name, leaveType, startDate, endDate, reason);
        sendEmail({ to: hr.email, ...tmpl });
      });
    }

    const populated = await Leave.findById(leave._id).populate('userId', 'name email department');
    res.status(201).json({ message: 'Leave request submitted successfully', leave: populated });
  } catch (error) {
    console.error('Create leave error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ════════════════════════════════════════════════════════════════════
//  GET MY LEAVES (the logged-in user's own leaves)
// ════════════════════════════════════════════════════════════════════

exports.getMyLeaves = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let query = { userId: req.user._id };
    if (status) query.status = status;

    const leaves = await Leave.find(query)
      .populate('userId', 'name email department')
      .populate('approvalChain.approverId', 'name email role')
      .populate('approvalChain.decidedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Leave.countDocuments(query);

    res.json({
      leaves,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ════════════════════════════════════════════════════════════════════
//  GET PENDING LEAVES (leaves the logged-in user needs to approve)
// ════════════════════════════════════════════════════════════════════

exports.getPendingLeaves = async (req, res) => {
  try {
    const user = req.user;
    let query = { status: 'PENDING' };

    if (user.role === 'HR') {
      // HR sees ALL pending leaves (they are the final authority)
      // No additional filter — just status: PENDING
    } else {
      // Manager or Assigned — look for leaves where I am the currentApproverId
      query.currentApproverId = user._id;
    }

    const leaves = await Leave.find(query)
      .populate('userId', 'name email department role')
      .populate('approvalChain.approverId', 'name email role')
      .populate('approvalChain.decidedBy', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ leaves });
  } catch (error) {
    console.error('Get pending error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ════════════════════════════════════════════════════════════════════
//  GET ALL LEAVES (HR only)
// ════════════════════════════════════════════════════════════════════

exports.getAllLeaves = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let query = {};
    if (status) query.status = status;

    const leaves = await Leave.find(query)
      .populate('userId', 'name email department role')
      .populate('approvalChain.approverId', 'name email role')
      .populate('approvalChain.decidedBy', 'name email role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Leave.countDocuments(query);

    res.json({
      leaves,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ════════════════════════════════════════════════════════════════════
//  APPROVE LEAVE
// ════════════════════════════════════════════════════════════════════

exports.approveLeave = async (req, res) => {
  try {
    const { comment } = req.body;
    const user = req.user;
    const leave = await Leave.findById(req.params.id).populate('userId', 'name email');

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    // Guard 1: Already processed
    if (leave.status !== 'PENDING') {
      return res.status(400).json({ message: `This leave is already ${leave.status}. No action needed.` });
    }

    // Guard 2: Is this user authorized for the CURRENT step?
    const step = leave.approvalChain?.[leave.currentStep];
    
    // Handle old leaves that don't have approvalChain
    if (!step || !leave.approvalChain || leave.approvalChain.length === 0) {
      // If HR, just approve it directly
      if (user.role === 'HR') {
        leave.status = 'APPROVED';
        leave.currentStage = 'COMPLETED';
        leave.currentApproverId = null;
        if (!leave.approvalChain) leave.approvalChain = [];
        leave.approvalChain.push({
          stage: 'HR',
          approverId: null,
          decision: 'APPROVED',
          decidedBy: user._id,
          comment: comment || '',
          decidedAt: new Date(),
        });
        await leave.save();
        const updated = await Leave.findById(leave._id)
          .populate('userId', 'name email department')
          .populate('approvalChain.decidedBy', 'name email role');
        return res.json({ message: 'Leave approved successfully', leave: updated });
      }
      return res.status(400).json({ message: 'Invalid approval step. This leave may need to be re-created.' });
    }

    // HR can approve at ANY stage (they are the super-admin)
    const isAuthorized =
      (user.role === 'HR') || // HR can always approve
      (step.approverId && step.approverId.toString() === user._id.toString()); // Specific approver

    if (!isAuthorized) {
      return res.status(403).json({
        message: `You cannot approve this leave. It is waiting for ${step.stage} approval.`,
      });
    }

    // Guard 3: Already decided this step (double-click protection)
    if (step.decision !== null) {
      return res.status(400).json({ message: 'This step has already been decided.' });
    }

    // ── Record the decision ─────────────────────────────────────
    step.decision = 'APPROVED';
    step.decidedBy = user._id;
    step.comment = comment || '';
    step.decidedAt = new Date();

    // ── Move to next step or complete ───────────────────────────
    // Special case: HR approved at a non-HR stage → skip remaining steps, fully approve
    if (user.role === 'HR' && step.stage !== 'HR') {
      // Mark all remaining steps as approved by HR
      for (let i = leave.currentStep + 1; i < leave.approvalChain.length; i++) {
        leave.approvalChain[i].decision = 'APPROVED';
        leave.approvalChain[i].decidedBy = user._id;
        leave.approvalChain[i].comment = 'Auto-approved (HR override)';
        leave.approvalChain[i].decidedAt = new Date();
      }
      leave.status = 'APPROVED';
      leave.currentStage = 'COMPLETED';
      leave.currentStep = leave.approvalChain.length - 1;
      leave.currentApproverId = null;

      const tmpl = emailTemplates.leaveStatusUpdate(leave.userId.name, 'APPROVED', leave.leaveType, comment);
      sendEmail({ to: leave.userId.email, ...tmpl });
    } else {
      // Normal flow: move to next step
      const nextStepIndex = leave.currentStep + 1;

    if (nextStepIndex < leave.approvalChain.length) {
      // More steps to go
      leave.currentStep = nextStepIndex;
      const nextStep = leave.approvalChain[nextStepIndex];
      leave.currentApproverId = nextStep.approverId; // null for HR
      leave.currentStage = nextStep.stage;

      // Notify next approver
      if (nextStep.approverId) {
        const nextApprover = await User.findById(nextStep.approverId);
        if (nextApprover) {
          const tmpl = emailTemplates.stageAdvanced(user.name, leave.leaveType, leave.userId.name, nextStep.stage);
          sendEmail({ to: nextApprover.email, ...tmpl });
        }
      } else {
        // HR stage — notify all HR
        const hrUsers = await User.find({ role: 'HR', isActive: true });
        hrUsers.forEach((hr) => {
          const tmpl = emailTemplates.stageAdvanced(user.name, leave.leaveType, leave.userId.name, 'HR');
          sendEmail({ to: hr.email, ...tmpl });
        });
      }
    } else {
      // All steps done → APPROVED
      leave.status = 'APPROVED';
      leave.currentStage = 'COMPLETED';
      leave.currentApproverId = null;

      // Notify employee
      const tmpl = emailTemplates.leaveStatusUpdate(leave.userId.name, 'APPROVED', leave.leaveType, comment);
      sendEmail({ to: leave.userId.email, ...tmpl });
    }
    } // close the normal-flow else block

    await leave.save();

    const updated = await Leave.findById(leave._id)
      .populate('userId', 'name email department')
      .populate('approvalChain.approverId', 'name email role')
      .populate('approvalChain.decidedBy', 'name email role');

    res.json({ message: 'Leave approved successfully', leave: updated });
  } catch (error) {
    console.error('Approve error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ════════════════════════════════════════════════════════════════════
//  REJECT LEAVE
// ════════════════════════════════════════════════════════════════════

exports.rejectLeave = async (req, res) => {
  try {
    const { comment } = req.body;
    const user = req.user;
    const leave = await Leave.findById(req.params.id).populate('userId', 'name email');

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    if (leave.status !== 'PENDING') {
      return res.status(400).json({ message: `This leave is already ${leave.status}. No action needed.` });
    }

    const step = leave.approvalChain?.[leave.currentStep];
    
    // Handle old leaves without approvalChain
    if (!step || !leave.approvalChain || leave.approvalChain.length === 0) {
      if (user.role === 'HR') {
        leave.status = 'REJECTED';
        leave.currentApproverId = null;
        if (!leave.approvalChain) leave.approvalChain = [];
        leave.approvalChain.push({
          stage: 'HR',
          approverId: null,
          decision: 'REJECTED',
          decidedBy: user._id,
          comment: comment || '',
          decidedAt: new Date(),
        });
        await leave.save();
        const updated = await Leave.findById(leave._id)
          .populate('userId', 'name email department')
          .populate('approvalChain.decidedBy', 'name email role');
        return res.json({ message: 'Leave rejected', leave: updated });
      }
      return res.status(400).json({ message: 'Invalid approval step. This leave may need to be re-created.' });
    }

    // HR can reject at ANY stage
    const isAuthorized =
      (user.role === 'HR') ||
      (step.approverId && step.approverId.toString() === user._id.toString());

    if (!isAuthorized) {
      return res.status(403).json({
        message: `You cannot reject this leave. It is waiting for ${step.stage} approval.`,
      });
    }

    if (step.decision !== null) {
      return res.status(400).json({ message: 'This step has already been decided.' });
    }

    // ── Record rejection — immediately terminates the pipeline ──
    step.decision = 'REJECTED';
    step.decidedBy = user._id;
    step.comment = comment || '';
    step.decidedAt = new Date();

    leave.status = 'REJECTED';
    leave.currentApproverId = null;
    // currentStage stays where it was rejected

    // Notify employee
    const tmpl = emailTemplates.leaveStatusUpdate(leave.userId.name, 'REJECTED', leave.leaveType, comment);
    sendEmail({ to: leave.userId.email, ...tmpl });

    await leave.save();

    const updated = await Leave.findById(leave._id)
      .populate('userId', 'name email department')
      .populate('approvalChain.approverId', 'name email role')
      .populate('approvalChain.decidedBy', 'name email role');

    res.json({ message: 'Leave rejected', leave: updated });
  } catch (error) {
    console.error('Reject error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ════════════════════════════════════════════════════════════════════
//  DASHBOARD STATS
// ════════════════════════════════════════════════════════════════════

exports.getLeaveStats = async (req, res) => {
  try {
    const user = req.user;
    let stats = {};

    if (user.role === 'EMPLOYEE') {
      const myLeaves = await Leave.find({ userId: user._id });
      stats = {
        total: myLeaves.length,
        pending: myLeaves.filter((l) => l.status === 'PENDING').length,
        approved: myLeaves.filter((l) => l.status === 'APPROVED').length,
        rejected: myLeaves.filter((l) => l.status === 'REJECTED').length,
        totalDaysUsed: myLeaves.filter((l) => l.status === 'APPROVED').reduce((s, l) => s + l.totalDays, 0),
      };
    } else if (user.role === 'HR') {
      const allLeaves = await Leave.find();
      const totalUsers = await User.countDocuments({ isActive: true });
      stats = {
        total: allLeaves.length,
        pending: allLeaves.filter((l) => l.status === 'PENDING').length,
        approved: allLeaves.filter((l) => l.status === 'APPROVED').length,
        rejected: allLeaves.filter((l) => l.status === 'REJECTED').length,
        pendingMyApproval: allLeaves.filter((l) => l.status === 'PENDING').length,
        totalUsers,
      };
    } else {
      // Manager or Assigned — pending where I'm the currentApproverId
      const pendingForMe = await Leave.countDocuments({ status: 'PENDING', currentApproverId: user._id });
      const myLeaves = await Leave.find({ userId: user._id });

      // Also count team leaves (employees under me)
      const employeeField = user.role === 'MANAGER' ? 'managerId' : 'assignedUserId';
      const employees = await User.find({ [employeeField]: user._id }).select('_id');
      const employeeIds = employees.map((e) => e._id);
      const teamLeaves = await Leave.find({ userId: { $in: employeeIds } });

      const all = [...teamLeaves, ...myLeaves];
      // Deduplicate (manager might also be an employee)
      const seen = new Set();
      const unique = all.filter((l) => {
        const id = l._id.toString();
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      stats = {
        total: unique.length,
        pending: unique.filter((l) => l.status === 'PENDING').length,
        approved: unique.filter((l) => l.status === 'APPROVED').length,
        rejected: unique.filter((l) => l.status === 'REJECTED').length,
        pendingMyApproval: pendingForMe,
        teamSize: employees.length,
      };
    }

    res.json(stats);
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};