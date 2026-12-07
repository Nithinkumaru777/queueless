const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: () => new mongoose.Types.ObjectId().toString(),
    },
    name: {
      type: String,
      required: [true, 'Hospital name is required.'],
      trim: true,
      maxlength: [160, 'Hospital name cannot exceed 160 characters.'],
    },
    nameKn: {
      type: String,
      trim: true,
      default: '',
    },
    code: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    area: {
      type: String,
      required: [true, 'Bengaluru area is required.'],
      trim: true,
      index: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    established: {
      type: Number,
    },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  {
    timestamps: true,
  }
);

hospitalSchema.index({ name: 'text', area: 'text', address: 'text' });

module.exports = mongoose.model('Hospital', hospitalSchema);
