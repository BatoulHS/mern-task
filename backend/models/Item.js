const mongoose = require('mongoose');

const itemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    mobileNumber: { type: String, trim: true },
    mobileDetails: {
      countryCode: String,
      dialingCode: String,
      countryName: String,
      operatorName: String,
    },
    
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Item', itemSchema);
