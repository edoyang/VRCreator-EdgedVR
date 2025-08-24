import React, { useState, useRef } from "react";
import api from "../config/api";
import "./EnvironmentGeneration.scss";

const EnvironmentGeneration = () => {
  const [environmentId, setEnvironmentId] = useState("");
  const [models, setModels] = useState([
    {
      name: "",
      file: null,
      description: [""],
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 }, // Changed to object with x, y, z
      meshCollider: false,
      gravity: false,
    },
  ]);

  const [currentModelIndex, setCurrentModelIndex] = useState(0);
  const [currentDescIndex, setCurrentDescIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Create refs for file inputs
  const fileInputRefs = useRef([]);

  const currentModel = models[currentModelIndex];

  const updateModel = (field, value) => {
    setModels((prev) =>
      prev.map((model, index) =>
        index === currentModelIndex ? { ...model, [field]: value } : model
      )
    );
  };

  const updatePosition = (axis, value) => {
    updateModel("position", {
      ...currentModel.position,
      [axis]: parseFloat(value) || 0,
    });
  };

  const updateRotation = (axis, value) => {
    updateModel("rotation", {
      ...currentModel.rotation,
      [axis]: parseFloat(value) || 0,
    });
  };

  // New function for scale
  const updateScale = (axis, value) => {
    updateModel("scale", {
      ...currentModel.scale,
      [axis]: parseFloat(value) || 1,
    });
  };

  const updateDescription = (value) => {
    const newDescriptions = [...currentModel.description];
    newDescriptions[currentDescIndex] = value;
    updateModel("description", newDescriptions);
  };

  const addDescription = () => {
    if (currentModel.description[currentDescIndex].trim()) {
      updateModel("description", [...currentModel.description, ""]);
      setCurrentDescIndex(currentDescIndex + 1);
    }
  };

  const prevDescription = () => {
    if (currentDescIndex > 0) setCurrentDescIndex(currentDescIndex - 1);
  };

  const addModel = () => {
    setModels([
      ...models,
      {
        name: "",
        file: null,
        description: [""],
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 }, // Changed to object
        meshCollider: false,
        gravity: false,
      },
    ]);

    // Add new ref for the new model
    fileInputRefs.current.push(null);

    setCurrentModelIndex(models.length);
    setCurrentDescIndex(0);
  };

  const removeModel = (index) => {
    if (models.length > 1) {
      setModels(models.filter((_, i) => i !== index));

      // Remove the ref for the deleted model
      fileInputRefs.current.splice(index, 1);

      if (currentModelIndex >= models.length - 1) {
        setCurrentModelIndex(Math.max(0, models.length - 2));
      }
    }
  };

  const toggleMeshCollider = () => {
    updateModel("meshCollider", !currentModel.meshCollider);
  };

  const toggleGravity = () => {
    updateModel("gravity", !currentModel.gravity);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    updateModel("file", file);
  };

  const switchToModel = (index) => {
    setCurrentModelIndex(index);
    setCurrentDescIndex(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validate that all models have files and names
      for (let i = 0; i < models.length; i++) {
        if (!models[i].file) {
          alert(`Please select a file for Model ${i + 1}`);
          setCurrentModelIndex(i); // Switch to the problematic model
          setIsSubmitting(false);
          return;
        }
        if (!models[i].name.trim()) {
          alert(`Please enter a name for Model ${i + 1}`);
          setCurrentModelIndex(i); // Switch to the problematic model
          setIsSubmitting(false);
          return;
        }
      }

      const formData = new FormData();

      const environmentData = {
        _id: environmentId,
        models: models.map((model) => ({
          model_name: model.name,
          description: model.description.filter((desc) => desc.trim()),
          position: model.position,
          rotation: model.rotation,
          scale: model.scale, // Now sends x, y, z values
          meshCollider: model.meshCollider,
          gravity: model.gravity,
        })),
      };

      formData.append("environment", JSON.stringify(environmentData));

      // Add files with proper naming
      models.forEach((model, index) => {
        if (model.file) {
          formData.append(`model_file_${index}`, model.file);
          console.log(`Added file for model ${index}:`, model.file.name);
        }
      });

      const response = await api.post("/environments/generate", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      console.log("Success:", response.data);
      alert("Environment generated successfully!");

      // Reset form after successful submission
      setEnvironmentId("");
      setModels([
        {
          name: "",
          file: null,
          description: [""],
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 1, y: 1, z: 1 }, // Reset to object
          meshCollider: false,
          gravity: false,
        },
      ]);

      // Reset file input refs
      fileInputRefs.current = [];

      setCurrentModelIndex(0);
      setCurrentDescIndex(0);
    } catch (error) {
      console.error("Error:", error);
      alert("Error generating environment");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="environment-generation">
      <h1>Environment Generation</h1>

      <div className="model-tabs">
        {models.map((model, index) => (
          <button
            key={index}
            type="button"
            className={`model-tab ${
              index === currentModelIndex ? "active" : ""
            }`}
            onClick={() => switchToModel(index)}>
            Model {index + 1}
            {model.name && ` (${model.name})`}
            {model.file && " ✓"}
            {models.length > 1 && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  removeModel(index);
                }}>
                ×
              </span>
            )}
          </button>
        ))}
        <button type="button" className="add-model-tab" onClick={addModel}>
          + Add Model
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Environment ID *</label>
          <input
            type="text"
            value={environmentId}
            onChange={(e) => setEnvironmentId(e.target.value)}
            placeholder="Enter unique environment ID"
            required
          />
        </div>

        <div className="form-group">
          <label>3D model name *</label>
          <input
            type="text"
            value={currentModel.name}
            onChange={(e) => updateModel("name", e.target.value)}
            placeholder="Enter model name"
            required
          />
        </div>

        <div className="form-group">
          <label>Input 3d model file *</label>
          <input
            ref={(el) => (fileInputRefs.current[currentModelIndex] = el)}
            type="file"
            accept=".glb,.gltf"
            onChange={handleFileChange}
          />
          {currentModel.file && (
            <p>
              Selected: {currentModel.file.name}
              <span style={{ color: "green", marginLeft: "10px" }}>✓</span>
            </p>
          )}
          {!currentModel.file && (
            <p style={{ color: "red", fontSize: "12px" }}>
              Please select a GLB or GLTF file for this model
            </p>
          )}
        </div>

        <div className="form-group">
          <label>
            Description (optional) - {currentDescIndex + 1} of{" "}
            {currentModel.description.length}
          </label>
          <textarea
            value={currentModel.description[currentDescIndex]}
            onChange={(e) => updateDescription(e.target.value)}
            placeholder="Enter description"
          />
          <div className="buttons">
            <button
              type="button"
              onClick={prevDescription}
              disabled={currentDescIndex === 0}>
              &lt;
            </button>
            <button type="button" onClick={addDescription}>
              &gt;
            </button>
          </div>
        </div>

        <div className="form-group">
          <label>Position *</label>
          <div className="position-inputs">
            <div>
              <label>X:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.position.x}
                onChange={(e) => updatePosition("x", e.target.value)}
              />
            </div>
            <div>
              <label>Y:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.position.y}
                onChange={(e) => updatePosition("y", e.target.value)}
              />
            </div>
            <div>
              <label>Z:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.position.z}
                onChange={(e) => updatePosition("z", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label>Rotation *</label>
          <div className="position-inputs">
            <div>
              <label>X:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.rotation.x}
                onChange={(e) => updateRotation("x", e.target.value)}
              />
            </div>
            <div>
              <label>Y:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.rotation.y}
                onChange={(e) => updateRotation("y", e.target.value)}
              />
            </div>
            <div>
              <label>Z:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.rotation.z}
                onChange={(e) => updateRotation("z", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label>Scale *</label>
          <div className="position-inputs">
            <div>
              <label>X:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.scale.x}
                onChange={(e) => updateScale("x", e.target.value)}
              />
            </div>
            <div>
              <label>Y:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.scale.y}
                onChange={(e) => updateScale("y", e.target.value)}
              />
            </div>
            <div>
              <label>Z:</label>
              <input
                type="number"
                step="0.1"
                value={currentModel.scale.z}
                onChange={(e) => updateScale("z", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-group" onClick={toggleMeshCollider}>
          <label>Mesh Collider *</label>
          <div className="toggle-switch">
            <div
              className={`switch ${currentModel.meshCollider ? "on" : "off"}`}>
              <div className="slider" />
            </div>
            <span>{currentModel.meshCollider ? "ON" : "OFF"}</span>
          </div>
        </div>

        <div className="form-group" onClick={toggleGravity}>
          <label>Gravity *</label>
          <div className="toggle-switch">
            <div className={`switch ${currentModel.gravity ? "on" : "off"}`}>
              <div className="slider" />
            </div>
            <span>{currentModel.gravity ? "ON" : "OFF"}</span>
          </div>
        </div>

        <button type="submit" className="submit-button" disabled={isSubmitting}>
          {isSubmitting ? "Generating..." : "Generate Environment"}
        </button>
      </form>
    </div>
  );
};

export default EnvironmentGeneration;
