import { useState, useEffect } from "react";

const EnvironmentEdit = () => {
  const [environments, setEnvironments] = useState([]);
  const [selectedEnvironment, setSelectedEnvironment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [showAddModel, setShowAddModel] = useState(false);
  const [newModel, setNewModel] = useState({
    model_name: "",
    description: [""],
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
    meshCollider: false,
    gravity: false,
  });
  const [modelFile, setModelFile] = useState(null);
  const [modelFiles, setModelFiles] = useState([]); // Store multiple files

  useEffect(() => {
    fetchEnvironments();
  }, []);

  const fetchEnvironments = async () => {
    try {
      const response = await fetch("http://localhost:3000/environments");
      const data = await response.json();
      setEnvironments(data);
    } catch (error) {
      console.error("Error fetching environments:", error);
      setMessage("Error fetching environments");
    }
  };

  const handleEnvironmentSelect = async (environmentId) => {
    try {
      const response = await fetch(
        `http://localhost:3000/environments/${environmentId}`
      );
      const data = await response.json();
      setSelectedEnvironment(data);
      // Reset addition models when selecting new environment
      setModelFiles([]);
    } catch (error) {
      console.error("Error fetching environment:", error);
      setMessage("Error fetching environment details");
    }
  };

  const handleModelPropertyChange = (modelIndex, property, value) => {
    const updatedEnvironment = { ...selectedEnvironment };
    if (property.includes(".")) {
      const [parentProp, childProp] = property.split(".");
      updatedEnvironment.models[modelIndex][parentProp][childProp] =
        parseFloat(value) || 0;
    } else {
      if (property === "meshCollider" || property === "gravity") {
        updatedEnvironment.models[modelIndex][property] = value === "true";
      } else {
        updatedEnvironment.models[modelIndex][property] = value;
      }
    }
    setSelectedEnvironment(updatedEnvironment);
  };

  const handleDeleteModel = (modelIndex) => {
    if (window.confirm("Are you sure you want to delete this model?")) {
      const updatedEnvironment = { ...selectedEnvironment };
      updatedEnvironment.models.splice(modelIndex, 1);
      setSelectedEnvironment(updatedEnvironment);
    }
  };

  const handleNewModelChange = (property, value) => {
    if (property.includes(".")) {
      const [parentProp, childProp] = property.split(".");
      setNewModel((prev) => ({
        ...prev,
        [parentProp]: {
          ...prev[parentProp],
          [childProp]: parseFloat(value) || 0,
        },
      }));
    } else {
      if (property === "meshCollider" || property === "gravity") {
        setNewModel((prev) => ({ ...prev, [property]: value }));
      } else if (property === "description") {
        setNewModel((prev) => ({ ...prev, [property]: [value] }));
      } else {
        setNewModel((prev) => ({ ...prev, [property]: value }));
      }
    }
  };

  const handleAddModel = () => {
    if (!newModel.model_name.trim()) {
      setMessage("Model name is required");
      return;
    }
    if (!modelFile) {
      setMessage("Model file is required");
      return;
    }

    const updatedEnvironment = { ...selectedEnvironment };

    if (!updatedEnvironment.addition_models) {
      updatedEnvironment.addition_models = [];
    }
    updatedEnvironment.addition_models.push({ ...newModel });

    // Store the file for this model
    setModelFiles((prev) => [...prev, modelFile]);

    setSelectedEnvironment(updatedEnvironment);

    setNewModel({
      model_name: "",
      description: [""],
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
      meshCollider: false,
      gravity: false,
    });
    setModelFile(null);
    setShowAddModel(false);
    setMessage("Model added to queue. Click Save Changes to upload.");
  };

  const handleSave = async () => {
    if (!selectedEnvironment) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("data", JSON.stringify(selectedEnvironment));

      // Add all model files in the correct order
      if (
        selectedEnvironment.addition_models &&
        selectedEnvironment.addition_models.length > 0
      ) {
        modelFiles.forEach((file, index) => {
          formData.append("model_files", file);
        });
      }

      const response = await fetch(
        `http://localhost:3000/environments/${selectedEnvironment._id}`,
        {
          method: "PUT",
          body: formData,
        }
      );

      if (response.ok) {
        const result = await response.json();
        setMessage("Environment updated successfully!");
        setModelFiles([]); // Clear the files array
        handleEnvironmentSelect(selectedEnvironment._id); // Refresh environment
      } else {
        const error = await response.json();
        setMessage(`Error: ${error.message}`);
      }
    } catch (error) {
      console.error("Error updating environment:", error);
      setMessage("Error updating environment");
    }
    setLoading(false);
  };

  return (
    <div style={{ padding: "20px" }}>
      <h1>Environment Editor</h1>

      {message && (
        <div
          style={{
            padding: "10px",
            marginBottom: "20px",
            backgroundColor: message.includes("Error") ? "#ffebee" : "#e8f5e8",
            color: message.includes("Error") ? "#c62828" : "#2e7d32",
            borderRadius: "4px",
          }}>
          {message}
        </div>
      )}

      <div style={{ marginBottom: "30px" }}>
        <h2>Select Environment:</h2>
        {environments.map((env) => (
          <button
            key={env._id}
            onClick={() => handleEnvironmentSelect(env._id)}
            style={{
              margin: "5px",
              padding: "10px 15px",
              backgroundColor:
                selectedEnvironment?._id === env._id ? "#007bff" : "#f8f9fa",
              color: selectedEnvironment?._id === env._id ? "white" : "black",
              border: "1px solid #dee2e6",
              borderRadius: "4px",
              cursor: "pointer",
            }}>
            {env._id}
          </button>
        ))}
      </div>

      {selectedEnvironment && (
        <div>
          <h2>Editing: {selectedEnvironment._id}</h2>

          <div
            style={{
              marginBottom: "30px",
              padding: "20px",
              backgroundColor: "#e3f2fd",
              borderRadius: "8px",
              textAlign: "center",
            }}>
            <button
              onClick={() => setShowAddModel(!showAddModel)}
              style={{
                padding: "15px 30px",
                backgroundColor: "#007bff",
                color: "white",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontSize: "16px",
                fontWeight: "bold",
              }}>
              {showAddModel ? "❌ Cancel Add Model" : "➕ Add New Model"}
            </button>
          </div>

          {showAddModel && (
            <div
              style={{
                border: "2px solid #007bff",
                padding: "20px",
                margin: "20px 0",
                borderRadius: "8px",
                backgroundColor: "#f8f9fa",
              }}>
              <h3>Add New Model</h3>

              <div style={{ marginBottom: "15px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}>
                  Model Name:
                </label>
                <input
                  type="text"
                  value={newModel.model_name}
                  onChange={(e) =>
                    handleNewModelChange("model_name", e.target.value)
                  }
                  style={{
                    padding: "8px",
                    width: "200px",
                    borderRadius: "4px",
                    border: "1px solid #ddd",
                  }}
                  placeholder="Enter model name"
                />
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}>
                  Description:
                </label>
                <input
                  type="text"
                  value={newModel.description[0] || ""}
                  onChange={(e) =>
                    handleNewModelChange("description", e.target.value)
                  }
                  style={{
                    padding: "8px",
                    width: "300px",
                    borderRadius: "4px",
                    border: "1px solid #ddd",
                  }}
                  placeholder="Enter model description"
                />
              </div>

              <div style={{ marginBottom: "15px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                  }}>
                  Model File (.glb):
                </label>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={(e) => setModelFile(e.target.files[0])}
                  style={{
                    padding: "8px",
                    borderRadius: "4px",
                    border: "1px solid #ddd",
                  }}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "20px",
                  marginBottom: "15px",
                }}>
                <div>
                  <h4 style={{ marginBottom: "10px" }}>Position</h4>
                  <div style={{ marginBottom: "8px" }}>
                    <label>X: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.position.x}
                      onChange={(e) =>
                        handleNewModelChange("position.x", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: "8px" }}>
                    <label>Y: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.position.y}
                      onChange={(e) =>
                        handleNewModelChange("position.y", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                  <div>
                    <label>Z: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.position.z}
                      onChange={(e) =>
                        handleNewModelChange("position.z", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <h4 style={{ marginBottom: "10px" }}>Rotation</h4>
                  <div style={{ marginBottom: "8px" }}>
                    <label>X: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.rotation.x}
                      onChange={(e) =>
                        handleNewModelChange("rotation.x", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: "8px" }}>
                    <label>Y: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.rotation.y}
                      onChange={(e) =>
                        handleNewModelChange("rotation.y", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                  <div>
                    <label>Z: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.rotation.z}
                      onChange={(e) =>
                        handleNewModelChange("rotation.z", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <h4 style={{ marginBottom: "10px" }}>Scale</h4>
                  <div style={{ marginBottom: "8px" }}>
                    <label>X: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.scale.x}
                      onChange={(e) =>
                        handleNewModelChange("scale.x", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                  <div style={{ marginBottom: "8px" }}>
                    <label>Y: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.scale.y}
                      onChange={(e) =>
                        handleNewModelChange("scale.y", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                  <div>
                    <label>Z: </label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModel.scale.z}
                      onChange={(e) =>
                        handleNewModelChange("scale.z", e.target.value)
                      }
                      style={{
                        width: "60px",
                        padding: "4px",
                        marginLeft: "5px",
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <label style={{ marginRight: "20px" }}>
                  <input
                    type="checkbox"
                    checked={newModel.meshCollider}
                    onChange={(e) =>
                      handleNewModelChange("meshCollider", e.target.checked)
                    }
                    style={{ marginRight: "5px" }}
                  />
                  Mesh Collider
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={newModel.gravity}
                    onChange={(e) =>
                      handleNewModelChange("gravity", e.target.checked)
                    }
                    style={{ marginRight: "5px" }}
                  />
                  Gravity
                </label>
              </div>

              <button
                onClick={handleAddModel}
                style={{
                  padding: "10px 20px",
                  backgroundColor: "#28a745",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "bold",
                }}>
                Add Model to Queue
              </button>
            </div>
          )}

          {selectedEnvironment.addition_models &&
            selectedEnvironment.addition_models.map((model, index) => (
              <div
                key={`addition-${index}`}
                style={{
                  border: "2px solid #28a745",
                  padding: "15px",
                  margin: "10px 0",
                  borderRadius: "8px",
                  backgroundColor: "#f8fff8",
                }}>
                <h3>{model.model_name} (Pending Upload)</h3>
                <p>This model will be uploaded when you save changes.</p>
              </div>
            ))}

          {selectedEnvironment.models.map((model, index) => (
            <div
              key={index}
              style={{
                border: "1px solid #ddd",
                padding: "15px",
                margin: "10px 0",
                borderRadius: "8px",
              }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "15px",
                }}>
                <h3 style={{ margin: 0 }}>{model.model_name}</h3>
                <button
                  onClick={() => handleDeleteModel(index)}
                  style={{
                    padding: "8px 15px",
                    backgroundColor: "#dc3545",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: "bold",
                  }}>
                  🗑️ Delete
                </button>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
                  gap: "15px",
                }}>
                <div>
                  <h4>Position</h4>
                  <label>
                    X:
                    <input
                      type="number"
                      step="0.1"
                      value={model.position.x}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "position.x",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                  <br />
                  <label>
                    Y:
                    <input
                      type="number"
                      step="0.1"
                      value={model.position.y}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "position.y",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                  <br />
                  <label>
                    Z:
                    <input
                      type="number"
                      step="0.1"
                      value={model.position.z}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "position.z",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                </div>

                <div>
                  <h4>Rotation</h4>
                  <label>
                    X:
                    <input
                      type="number"
                      step="0.1"
                      value={model.rotation.x}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "rotation.x",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                  <br />
                  <label>
                    Y:
                    <input
                      type="number"
                      step="0.1"
                      value={model.rotation.y}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "rotation.y",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                  <br />
                  <label>
                    Z:
                    <input
                      type="number"
                      step="0.1"
                      value={model.rotation.z}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "rotation.z",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                </div>

                <div>
                  <h4>Scale</h4>
                  <label>
                    X:
                    <input
                      type="number"
                      step="0.1"
                      value={model.scale.x}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "scale.x",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                  <br />
                  <label>
                    Y:
                    <input
                      type="number"
                      step="0.1"
                      value={model.scale.y}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "scale.y",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                  <br />
                  <label>
                    Z:
                    <input
                      type="number"
                      step="0.1"
                      value={model.scale.z}
                      onChange={(e) =>
                        handleModelPropertyChange(
                          index,
                          "scale.z",
                          e.target.value
                        )
                      }
                      style={{ width: "60px", marginLeft: "5px" }}
                    />
                  </label>
                </div>
              </div>

              <div style={{ marginTop: "10px" }}>
                <label>
                  <input
                    type="checkbox"
                    checked={model.meshCollider}
                    onChange={(e) =>
                      handleModelPropertyChange(
                        index,
                        "meshCollider",
                        e.target.checked.toString()
                      )
                    }
                  />
                  Mesh Collider
                </label>
                <label style={{ marginLeft: "20px" }}>
                  <input
                    type="checkbox"
                    checked={model.gravity}
                    onChange={(e) =>
                      handleModelPropertyChange(
                        index,
                        "gravity",
                        e.target.checked.toString()
                      )
                    }
                  />
                  Gravity
                </label>
              </div>
            </div>
          ))}

          <button
            onClick={handleSave}
            disabled={loading}
            style={{
              padding: "15px 30px",
              backgroundColor: "#28a745",
              color: "white",
              border: "none",
              borderRadius: "8px",
              cursor: loading ? "not-allowed" : "pointer",
              fontSize: "16px",
              fontWeight: "bold",
              marginTop: "20px",
            }}>
            {loading ? "💾 Saving..." : "💾 Save Changes"}
          </button>
        </div>
      )}
    </div>
  );
};

export default EnvironmentEdit;
