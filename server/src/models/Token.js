const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    number: {
      type: Number,
      required: [true, 'Token sequence number is required.'],
      min: 1,
    },
    label: {
      type: String,
      required: [true, 'Token label is required.'],
      trim: true,
    },
    patient: {
      type: String,
      ref: 'User',
      required: [true, 'Patient reference is required.'],
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required.'],
      trim: true,
    },
    patientPhone: {
      type: String,
      trim: true,
      default: '',
    },
    hospital: {
      type: String,
      ref: 'Hospital',
      required: [true, 'Hospital reference is required.'],
    },
    department: {
      type: String,
      ref: 'Department',
      required: [true, 'Department reference is required.'],
    },
    status: {
      type: String,
      enum: ['waiting', 'serving', 'done', 'skipped', 'cancelled'],
      default: 'waiting',
    },
    issuedAt: {
      type: Date,
      default: Date.now,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    skippedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Fast live queue & peopleAhead queries
tokenSchema.index({ department: 1, status: 1, number: 1 });
// Fast patient history queries
tokenSchema.index({ patient: 1, issuedAt: -1 });
// Fast hospital & daily analytics queries
tokenSchema.index({ hospital: 1, issuedAt: -1 });
tokenSchema.index({ issuedAt: -1, status: 1 });
// Database-level guarantee: at most one active (waiting/serving) token per patient per department
tokenSchema.index(
  { patient: 1, department: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['waiting', 'serving'] } },
  }
);

module.exports = mongoose.model('Token', tokenSchema);
