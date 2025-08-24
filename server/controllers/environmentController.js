const { cloudinary } = require("../config/cloudinary");
const Environment = require("../models/Environments");

const extractPublicId = (cloudinaryUrl) => {
  try {
    const urlParts = cloudinaryUrl.split("/");
    const uploadIndex = urlParts.findIndex((part) => part === "upload");
    if (uploadIndex !== -1 && uploadIndex + 2 < urlParts.length) {
      const pathParts = urlParts.slice(uploadIndex + 2);
      const fullPath = pathParts.join("/");
      return fullPath.replace(/\.[^/.]+$/, "");
    }
    return null;
  } catch (error) {
    return null;
  }
};

const deleteFromCloudinary = async (cloudinaryUrl, modelName) => {
  try {
    const publicId = extractPublicId(cloudinaryUrl);
    if (publicId) {
      const deleteResult = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
      });

      if (deleteResult.result === "ok") {
        console.log(`File deleted from Cloudinary: ${modelName}`);
        return { success: true };
      }
    }

    const imageSearch = await cloudinary.api.resources({
      type: "upload",
      resource_type: "image",
      prefix: "3d_models/",
      max_results: 500,
    });

    const foundAsset = imageSearch.resources.find(
      (asset) =>
        asset.secure_url === cloudinaryUrl ||
        asset.secure_url.toLowerCase().includes(modelName.toLowerCase())
    );

    if (foundAsset) {
      const deleteResult = await cloudinary.uploader.destroy(
        foundAsset.public_id,
        {
          resource_type: "image",
        }
      );
      if (deleteResult.result === "ok") {
        console.log(`File deleted from Cloudinary: ${modelName}`);
        return { success: true };
      }
    }

    return { success: false, error: "File not found" };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

const uploadToCloudinary = (fileBuffer, modelName) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "3d_models",
        public_id: `${Date.now()}_${modelName.toLowerCase()}`,
        format: "glb",
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    uploadStream.end(fileBuffer);
  });
};

// GET all environments
// const getAllEnvironments = async (req, res) => {
//   try {
//     const environments = await Environment.find();
//     res.json(environments);
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// GET all environments with preview image
const getAllEnvironments = async (req, res) => {
  try {
    const environments = await Environment.find({}, "_id");

    // Add preview property to each environment
    const environmentsWithPreview = environments.map((env) => ({
      ...env.toObject(),
      preview:
        "https://c4.wallpaperflare.com/wallpaper/410/867/750/vector-forest-sunset-forest-sunset-forest-wallpaper-preview.jpg",
    }));

    res.json(environmentsWithPreview);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET environment by ID
const getEnvironmentById = async (req, res) => {
  try {
    const environment = await Environment.findById(req.params.id);
    if (!environment) {
      return res.status(404).json({ message: "Environment not found" });
    }
    res.json(environment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST - Create new environment
const createEnvironment = async (req, res) => {
  try {
    const environmentData = JSON.parse(req.body.environment);
    console.log(`Creating new environment: ${environmentData._id}`);

    const modelsWithUrls = [];

    if (req.files && req.files.length > 0) {
      for (let i = 0; i < environmentData.models.length; i++) {
        const modelData = environmentData.models[i];
        const file = req.files.find((f) => f.fieldname === `model_file_${i}`);

        if (file) {
          try {
            const uploadResult = await uploadToCloudinary(
              file.buffer,
              modelData.model_name
            );

            modelsWithUrls.push({
              model_name: modelData.model_name,
              cloudinary_url: uploadResult.secure_url,
              description: modelData.description,
              position: modelData.position,
              rotation: modelData.rotation || { x: 0, y: 0, z: 0 },
              scale: modelData.scale || { x: 1, y: 1, z: 1 },
            });

            console.log(
              `File uploaded to Cloudinary: ${uploadResult.secure_url}`
            );
          } catch (uploadError) {
            return res.status(400).json({
              message: `Failed to upload file for model: ${modelData.model_name}`,
            });
          }
        } else {
          return res.status(400).json({
            message: `No file found for model: ${modelData.model_name}`,
          });
        }
      }
    } else {
      return res.status(400).json({ message: "No files uploaded" });
    }

    const newEnvironment = new Environment({
      _id: environmentData._id,
      models: modelsWithUrls,
    });

    const savedEnvironment = await newEnvironment.save();
    console.log("MongoDB updated successfully");

    res.status(200).json({
      success: true,
      message: "Environment created successfully",
      environment: savedEnvironment,
    });
  } catch (error) {
    console.error("Error creating environment:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        message: "Environment ID already exists. Please use a different ID.",
      });
    }

    res.status(500).json({
      message: "Error creating environment",
      error: error.message,
    });
  }
};

// PUT - Update environment
const updateEnvironment = async (req, res) => {
  try {
    const environmentId = req.params.id;
    let requestData = JSON.parse(req.body.data || "{}");

    const existingEnvironment = await Environment.findById(environmentId);
    if (!existingEnvironment) {
      return res.status(404).json({ message: "Environment not found" });
    }

    if (requestData.addition_models && requestData.addition_models.length > 0) {
      for (let i = 0; i < requestData.addition_models.length; i++) {
        const additionModel = requestData.addition_models[i];
        const file = req.files[i];

        if (file) {
          try {
            const uploadResult = await uploadToCloudinary(
              file.buffer,
              additionModel.model_name
            );

            additionModel.cloudinary_url = uploadResult.secure_url;
            console.log(
              `File uploaded to Cloudinary: ${uploadResult.secure_url}`
            );
          } catch (uploadError) {
            return res.status(400).json({
              message: `Failed to upload ${additionModel.model_name}`,
            });
          }
        } else {
          return res.status(400).json({
            message: `Model file missing for ${additionModel.model_name}`,
          });
        }
      }

      requestData.models = [
        ...requestData.models,
        ...requestData.addition_models,
      ];
      delete requestData.addition_models;
    }

    const existingModelNames = existingEnvironment.models.map(
      (m) => m.model_name
    );
    const newModelNames = requestData.models.map((m) => m.model_name);
    const removedModels = existingEnvironment.models.filter(
      (existingModel) => !newModelNames.includes(existingModel.model_name)
    );

    if (removedModels.length > 0) {
      for (const removedModel of removedModels) {
        await deleteFromCloudinary(
          removedModel.cloudinary_url,
          removedModel.model_name
        );
      }
    }

    const updatedEnvironment = await Environment.findByIdAndUpdate(
      environmentId,
      requestData,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedEnvironment) {
      return res.status(404).json({ message: "Environment not found" });
    }

    console.log("MongoDB updated successfully");

    res.json({
      message: "Environment updated successfully",
      environment: updatedEnvironment,
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getAllEnvironments,
  getEnvironmentById,
  createEnvironment,
  updateEnvironment,
};
