const express = require("express");
const multer = require("multer");
const {
  getAllEnvironments,
  getEnvironmentById,
  createEnvironment,
  updateEnvironment,
} = require("../controllers/environmentController");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype === "model/gltf-binary" ||
      file.originalname.endsWith(".glb") ||
      file.originalname.endsWith(".gltf")
    ) {
      cb(null, true);
    } else {
      cb(new Error("Only .glb and .gltf files are allowed"), false);
    }
  },
});

// GET all environments
router.get("/", getAllEnvironments);

// GET environment by ID
router.get("/:id", getEnvironmentById);

// POST - Create new environment
router.post("/generate", upload.any(), createEnvironment);

// PUT - Update environment
router.put("/:id", upload.array("model_files"), updateEnvironment);

module.exports = router;
