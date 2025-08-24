const mongoose = require("mongoose");

const ModelSchema = new mongoose.Schema({
  model_name: {
    type: String,
    required: true,
  },
  cloudinary_url: {
    type: String,
    required: true,
  },
  description: [
    {
      type: String,
    },
  ],
  position: {
    x: {
      type: Number,
      default: 0,
    },
    y: {
      type: Number,
      default: 0,
    },
    z: {
      type: Number,
      default: 0,
    },
  },
  rotation: {
    x: {
      type: Number,
      default: 0,
    },
    y: {
      type: Number,
      default: 0,
    },
    z: {
      type: Number,
      default: 0,
    },
  },
  scale: {
    x: {
      type: Number,
      default: 1,
    },
    y: {
      type: Number,
      default: 1,
    },
    z: {
      type: Number,
      default: 1,
    },
  },
});

const EnvironmentSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    models: [ModelSchema],
    created_at: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: false, // Since we're using custom _id
    versionKey: "__v",
  }
);

module.exports = mongoose.model(
  "Environments",
  EnvironmentSchema,
  "environments"
);
