import React, { useState } from "react";
import api from "../config/api";

const Meshy3DGenerator = () => {
  const [prompt, setPrompt] = useState("");
  const [artStyle, setArtStyle] = useState("realistic");
  const [enablePbr, setEnablePbr] = useState(false);
  const [texturePrompt, setTexturePrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [previewTaskId, setPreviewTaskId] = useState("");
  const [refineTaskId, setRefineTaskId] = useState("");
  const [taskStatus, setTaskStatus] = useState(null);
  const [error, setError] = useState("");

  const handleCreatePreview = async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt");
      return;
    }

    setLoading(true);
    setError("");
    console.log("Creating preview task with prompt:", prompt);

    try {
      const response = await api.post("/meshy/preview", {
        prompt,
        art_style: artStyle,
        ai_model: "meshy-4",
        should_remesh: true,
      });

      console.log("Preview task response:", response.data);
      setPreviewTaskId(response.data.task_id);
      setError("");

      // Start polling for status
      pollTaskStatus(response.data.task_id);
    } catch (err) {
      console.error("Preview creation error:", err);
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to create preview task"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRefine = async () => {
    if (!previewTaskId) {
      setError("Please create a preview task first");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await api.post("/meshy/refine", {
        preview_task_id: previewTaskId,
        enable_pbr: enablePbr,
        texture_prompt: texturePrompt || undefined,
      });

      console.log("Refine task response:", response.data);
      setRefineTaskId(response.data.task_id);

      // Start polling for refine status
      pollTaskStatus(response.data.task_id);
    } catch (err) {
      console.error("Refine creation error:", err);
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to create refine task"
      );
    } finally {
      setLoading(false);
    }
  };

  const pollTaskStatus = async (taskId) => {
    const poll = async () => {
      try {
        const response = await api.get(`/meshy/${taskId}`);
        console.log("Task status:", response.data.task);
        setTaskStatus(response.data.task);

        if (
          response.data.task.status === "IN_PROGRESS" ||
          response.data.task.status === "PENDING"
        ) {
          setTimeout(poll, 5000); // Poll every 5 seconds
        }
      } catch (err) {
        console.error("Error polling task status:", err);
      }
    };

    poll();
  };

  const checkTaskStatus = async (taskId) => {
    try {
      const response = await api.get(`/meshy/${taskId}`);
      setTaskStatus(response.data.task);
    } catch (err) {
      setError("Failed to fetch task status");
    }
  };

  const testConnection = async () => {
    try {
      const response = await api.get("/");
      console.log("Backend connection test:", response.data);
      alert(`Backend connected! ${JSON.stringify(response.data, null, 2)}`);
    } catch (err) {
      console.error("Backend connection failed:", err);
      alert("Backend connection failed! Check console for details.");
    }
  };

  const resetForm = () => {
    setPrompt("");
    setTexturePrompt("");
    setPreviewTaskId("");
    setRefineTaskId("");
    setTaskStatus(null);
    setError("");
  };

  return (
    <div className="meshy-generator">
      <div className="form-section">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
          <h2>Generate 3D Model from Text</h2>
          <button
            onClick={testConnection}
            className="btn btn-secondary"
            style={{ fontSize: "12px" }}>
            Test Backend Connection
          </button>
        </div>

        <div className="input-group">
          <label htmlFor="prompt">Prompt:</label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the 3D model you want to create... (e.g., 'a red sports car', 'a medieval castle')"
            maxLength={600}
            rows={3}
          />
          <small>{prompt.length}/600 characters</small>
        </div>

        <div className="input-group">
          <label htmlFor="artStyle">Art Style:</label>
          <select
            id="artStyle"
            value={artStyle}
            onChange={(e) => setArtStyle(e.target.value)}>
            <option value="realistic">Realistic</option>
            <option value="sculpture">Sculpture</option>
          </select>
        </div>

        <div className="button-group">
          <button
            onClick={handleCreatePreview}
            disabled={loading || !prompt.trim()}
            className="btn btn-primary">
            {loading ? "Creating Preview..." : "Create Preview (Step 1)"}
          </button>

          <button onClick={resetForm} className="btn btn-secondary">
            Reset
          </button>
        </div>

        {previewTaskId && (
          <div className="refine-section">
            <h3>Preview Task Created: {previewTaskId}</h3>

            <div className="input-group">
              <label htmlFor="texturePrompt">Texture Prompt (Optional):</label>
              <textarea
                id="texturePrompt"
                value={texturePrompt}
                onChange={(e) => setTexturePrompt(e.target.value)}
                placeholder="Describe the texture/material... (e.g., 'metallic blue paint', 'weathered stone')"
                maxLength={600}
                rows={2}
              />
            </div>

            <div className="checkbox-group">
              <label>
                <input
                  type="checkbox"
                  checked={enablePbr}
                  onChange={(e) => setEnablePbr(e.target.checked)}
                />
                Enable PBR Maps (metallic, roughness, normal)
              </label>
            </div>

            <div className="button-group">
              <button
                onClick={handleCreateRefine}
                disabled={loading}
                className="btn btn-primary">
                {loading ? "Creating Refine..." : "Add Texture (Step 2)"}
              </button>

              <button
                onClick={() => checkTaskStatus(previewTaskId)}
                className="btn btn-secondary">
                Check Preview Status
              </button>
            </div>

            {refineTaskId && (
              <div className="refine-info">
                <h4>Refine Task Created: {refineTaskId}</h4>
                <button
                  onClick={() => checkTaskStatus(refineTaskId)}
                  className="btn btn-secondary">
                  Check Refine Status
                </button>
              </div>
            )}
          </div>
        )}

        {error && <div className="error-message">{error}</div>}
      </div>

      {taskStatus && (
        <div className="status-section">
          <h3>Task Status</h3>
          <div className="status-card">
            <p>
              <strong>ID:</strong> {taskStatus.id}
            </p>
            <p>
              <strong>Prompt:</strong> {taskStatus.prompt}
            </p>
            <p>
              <strong>Status:</strong>
              <span className={`status ${taskStatus.status.toLowerCase()}`}>
                {taskStatus.status}
              </span>
            </p>
            <p>
              <strong>Progress:</strong> {taskStatus.progress}%
            </p>

            {taskStatus.progress > 0 && taskStatus.progress < 100 && (
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${taskStatus.progress}%` }}></div>
              </div>
            )}

            {taskStatus.thumbnail_url && (
              <div className="thumbnail">
                <h4>Preview:</h4>
                <img src={taskStatus.thumbnail_url} alt="3D Model Preview" />
              </div>
            )}

            {taskStatus.video_url && (
              <div className="video-preview">
                <h4>Video Preview:</h4>
                <video controls width="300">
                  <source src={taskStatus.video_url} type="video/mp4" />
                  Your browser does not support video playback.
                </video>
              </div>
            )}

            {taskStatus.model_urls && (
              <div className="download-section">
                <h4>Download 3D Model:</h4>
                <div className="download-links">
                  {taskStatus.model_urls.glb && (
                    <a
                      href={taskStatus.model_urls.glb}
                      download
                      className="download-btn">
                      Download GLB
                    </a>
                  )}
                  {taskStatus.model_urls.fbx && (
                    <a
                      href={taskStatus.model_urls.fbx}
                      download
                      className="download-btn">
                      Download FBX
                    </a>
                  )}
                  {taskStatus.model_urls.obj && (
                    <a
                      href={taskStatus.model_urls.obj}
                      download
                      className="download-btn">
                      Download OBJ
                    </a>
                  )}
                  {taskStatus.model_urls.usdz && (
                    <a
                      href={taskStatus.model_urls.usdz}
                      download
                      className="download-btn">
                      Download USDZ
                    </a>
                  )}
                </div>
              </div>
            )}

            {taskStatus.texture_urls && taskStatus.texture_urls.length > 0 && (
              <div className="texture-section">
                <h4>Texture Maps:</h4>
                {taskStatus.texture_urls.map((texture, index) => (
                  <div key={index} className="texture-group">
                    {texture.base_color && (
                      <a
                        href={texture.base_color}
                        download
                        className="texture-link">
                        Base Color
                      </a>
                    )}
                    {texture.metallic && (
                      <a
                        href={texture.metallic}
                        download
                        className="texture-link">
                        Metallic
                      </a>
                    )}
                    {texture.normal && (
                      <a
                        href={texture.normal}
                        download
                        className="texture-link">
                        Normal
                      </a>
                    )}
                    {texture.roughness && (
                      <a
                        href={texture.roughness}
                        download
                        className="texture-link">
                        Roughness
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}

            {taskStatus.error && (
              <div className="error-info">
                <h4>Error:</h4>
                <p>{taskStatus.error.message}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Meshy3DGenerator;
