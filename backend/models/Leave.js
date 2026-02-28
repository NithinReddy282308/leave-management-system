const mongoose = require('mongoose');

/*
 ┌──────────────────────────────────────────────────────────────────┐
 │  LEAVE SCHEMA — REDESIGNED                                      │
 │                                                                  │
 │  KEY DESIGN DECISIONS:                                          │
 │                                                                  │
 │  1. Each leave stores its FULL approval chain at creation time.  │
 │     approvalChain = [                                            │
 │       { stage: 'MANAGER',  approverId: <managerId>,  ... },     │
 │       { stage: 'ASSIGNED', approverId: <assignedId>, ... },     │
 │       { stage: 'HR',       approverId: null (any HR), ... }     │
 │     ]                                                            │
 │                                                                  │
 │  2. currentStep (0, 1, 2...) tracks which step we're on.        │
 │     No ambiguity — step 0 = first approver, step 1 = second.   │
 │                                                                  │
 │  3. status is ONE of: PENDING | APPROVED | REJECTED | CANCELLED │
 │     Once APPROVED or REJECTED, the leave is DONE. No re-asking. │
 │                                                                  │
 │  4. Each chain entry has its own decision + timestamp.           │
 │     A step with decision=null means "waiting for action."        │
 │     A step with decision=APPROVED means "this person approved." │
 │     A step with decision=REJECTED means "this person rejected." │
 │                                                                  │
 │  QUERY LOGIC:                                                    │
 │     "Show me pending for Manager X":                             │
 │     { status: PENDING,                                           │
 │       approvalChain: { $elemMatch: {                             │
 │         approverId: X, decision: null                            │
 │       }},                                                        │
 │       currentStep matches the index where approverId = X        │
 │     }                                                            │
 │     Simplified: we use a flat field `currentApproverId`          │
 └──────────────────────────────────────────────────────────────────┘
*/

const approvalStepSchema = new mongoose.Schema(
  {
    stage: {
      type: String,
      enum: ['MANAGER', 'ASSIGNED', 'HR'],
      required: true,
    },
    approverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null = any user with that role can approve (e.g., any HR)
    },
    decision: {
      type: String,
      enum: ['APPROVED', 'REJECTED', null],
      default: null, // null = not yet acted upon
    },
    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    comment: {
      type: String,
      default: '',
    },
    decidedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: false }
);

const leaveSchema = new mongoose.Schema(
  {
    // Who applied
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Leave details
    leaveType: {
      type: String,
      enum: ['SICK', 'CASUAL', 'ANNUAL', 'MATERNITY', 'PATERNITY', 'UNPAID', 'OTHER'],
      required: [true, 'Leave type is required'],
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
      maxlength: 500,
    },
    totalDays: {
      type: Number,
      default: 0,
    },

    // ── Overall status ──────────────────────────────────────────
    // PENDING  = still in approval pipeline
    // APPROVED = all steps passed → fully approved
    // REJECTED = rejected at any step → done
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },

    // ── Approval pipeline ───────────────────────────────────────
    // Ordered list: step 0 acts first, then step 1, etc.
    approvalChain: [approvalStepSchema],

    // Which step index are we currently on (0-based)
    currentStep: {
      type: Number,
      default: 0,
    },

    // ── Denormalized fields for fast queries ────────────────────
    // Who needs to act RIGHT NOW. Updated on every approve/reject.
    // null when status != PENDING (i.e., the leave is done).
    currentApproverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },

    // What stage are we at right now (for HR where approverId is null)
    currentStage: {
      type: String,
      enum: ['MANAGER', 'ASSIGNED', 'HR', 'COMPLETED'],
      default: 'MANAGER',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Calculate total days before saving
leaveSchema.pre('save', function (next) {
  if (this.startDate && this.endDate) {
    const diffTime = Math.abs(this.endDate - this.startDate);
    this.totalDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  }
  next();
});

// Compound index for the most common query: "pending leaves I need to approve"
leaveSchema.index({ status: 1, currentApproverId: 1 });
leaveSchema.index({ status: 1, currentStage: 1 });
leaveSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Leave', leaveSchema);