const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    hospital: {
      type: String,
      ref: 'Hospital',
      required: [true, 'Hospital reference is required.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Department name is required.'],
      trim: true,
      maxlength: [120, 'Department name cannot exceed 120 characters.'],
    },
    nameKn: {
      type: String,
      trim: true,
      default: '',
    },
    prefix: {
      type: String,
      required: [true, 'Token prefix is required.'],
      trim: true,
      uppercase: true,
      maxlength: [2, 'Prefix cannot exceed 2 characters.'],
    },
    room: {
      type: String,
      trim: true,
      default: '',
    },
    currentToken: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastIssuedToken: {
      type: Number,
      default: 0,
      min: 0,
    },
    avgServiceMins: {
      type: Number,
      default: 6,
      min: 1,
      max: 60,
    },
    status: {
      type: String,
      enum: ['open', 'paused', 'closed'],
      default: 'open',
    },
    recentServiceDurations: {
      type: [Number],
      default: [],
    },
    servedToday: {
      type: Number,
      default: 0,
      min: 0,
    },
    skippedToday: {
      type: Number,
      default: 0,
      min: 0,
    },
    servingStartedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

departmentSchema.index({ hospital: 1, prefix: 1 }, { unique: true });
departmentSchema.index({ hospital: 1, status: 1 });

module.exports = mongoose.model('Department', departmentSchema);
