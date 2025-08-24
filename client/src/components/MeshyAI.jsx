import React, { useState } from "react";
import api from "../config/api";

const MeshyAI = () => {
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [model, setModel] = useState(null);
  const [enablePbr, setEnablePbr] = useState(true);
  const [downloading, setDownloading] = useState(false);

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setError("Please enter a prompt");
      return;
    }

    setLoading(true);
    setError("");
    setModel(null);

    try {
      console.log("🚀 Generating 3D model for:", prompt);
      console.log("📊 PBR enabled:", enablePbr);

      const response = await api.post("/meshy", {
        prompt: prompt.trim(),
        art_style: "realistic",
        enable_pbr: enablePbr,
        ai_model: "meshy-4",
      });

      console.log("✅ 3D model generated:", response.data);
      console.log("📋 Model object:", response.data.task);
      console.log("🔗 Original GLB URL:", response.data.task?.original_glb_url);

      setModel(response.data.task);
      setError("");
    } catch (err) {
      console.error("❌ Generation failed:", err);
      setError(err.response?.data?.message || "Failed to generate 3D model");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!model || !model.original_glb_url) {
      setError("No model available for download");
      return;
    }

    setDownloading(true);

    try {
      console.log("📥 Initiating download for model:", model.model_name);
      console.log("🔗 Original GLB URL:", model.original_glb_url);

      // Send simplified model data to server
      const response = await api.post("/meshy/download", {
        model_name: model.model_name,
        original_glb_url: model.original_glb_url,
        art_style: model.art_style,
        enable_pbr: model.enable_pbr,
        thumbnail_url: model.thumbnail_url,
        video_url: model.video_url,
        texture_urls: model.texture_urls,
      });

      console.log("✅ Download processed:", response.data);

      // Create download link and trigger download from Cloudinary
      const link = document.createElement("a");
      link.href = response.data.cloudinary_url;
      link.download = `${response.data.model_name || "model"}.glb`;
      link.target = "_blank";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Update model state with MongoDB and Cloudinary info
      setModel((prev) => ({
        ...prev,
        cloudinary_url: response.data.cloudinary_url,
        mongodb_id: response.data.mongodb_id,
        download_count: response.data.download_count,
      }));
    } catch (err) {
      console.error("❌ Download failed:", err);
      setError(
        "Failed to download model: " +
          (err.response?.data?.message || err.message)
      );
    } finally {
      setDownloading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const resetForm = () => {
    setPrompt("");
    setModel(null);
    setError("");
  };

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <h1>🎯 3D Model Generator</h1>
          <p>Describe anything and get a complete 3D model with textures</p>
        </header>

        <div className="input-section">
          <div className="input-container">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Describe your 3D model... (e.g., 'a red sports car', 'medieval castle', 'wooden chair')"
              maxLength={600}
              rows={3}
              disabled={loading}
            />

            <div className="pbr-section">
              <div className="pbr-toggle">
                <label className="toggle-container">
                  <input
                    type="checkbox"
                    checked={enablePbr}
                    onChange={(e) => setEnablePbr(e.target.checked)}
                    disabled={loading}
                  />
                  <span className="toggle-slider"></span>
                  <span className="toggle-label">
                    <strong>PBR Textures</strong>
                    <small>
                      {enablePbr
                        ? "High Quality (Metallic, Roughness, Normal)"
                        : "Basic Textures Only"}
                    </small>
                  </span>
                </label>
              </div>
            </div>

            <div className="input-footer">
              <span className="char-count">{prompt.length}/600</span>
              <div className="button-group">
                <button
                  onClick={handleGenerate}
                  disabled={loading || !prompt.trim()}
                  className="generate-btn">
                  {loading ? (
                    <>
                      <div className="spinner"></div>
                      Generating... (3-5 min)
                    </>
                  ) : (
                    "🚀 Generate 3D Model"
                  )}
                </button>
                {(model || error) && (
                  <button onClick={resetForm} className="reset-btn">
                    New Model
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="error-container">
            <div className="error-message">❌ {error}</div>
          </div>
        )}

        {model && (
          <div className="model-display">
            <div className="model-header">
              <h2>🎉 Your 3D Model is Ready!</h2>
              <p className="model-prompt">"{model.prompt}"</p>
            </div>

            <div className="model-content">
              {model.thumbnail_url && (
                <div className="model-preview">
                  <img
                    src={model.thumbnail_url}
                    alt="3D Model Preview"
                    className="model-image"
                  />
                  {model.video_url && (
                    <video
                      controls
                      className="model-video"
                      poster={model.thumbnail_url}>
                      <source src={model.video_url} type="video/mp4" />
                    </video>
                  )}
                </div>
              )}

              <div className="model-info">
                <div className="model-details">
                  <div className="detail-item">
                    <span className="label">Status:</span>
                    <span className={`status ${model.status?.toLowerCase()}`}>
                      {model.status}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="label">PBR Textures:</span>
                    <span
                      className={`pbr-status ${
                        model.enable_pbr ? "enabled" : "disabled"
                      }`}>
                      {model.enable_pbr ? "✅ Enabled" : "❌ Basic Only"}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Model Name:</span>
                    <span>{model.model_name || "Generated Model"}</span>
                  </div>
                </div>

                {/* Download section */}
                <div className="download-section">
                  <h3>📥 Download Your Model</h3>
                  {model.original_glb_url ? (
                    <button
                      onClick={handleDownload}
                      disabled={downloading}
                      className="single-download-btn">
                      {downloading ? (
                        <>
                          <div className="spinner"></div>
                          {model.cloudinary_url
                            ? "Downloading..."
                            : "Uploading to Cloudinary..."}
                        </>
                      ) : (
                        <>
                          <div className="download-icon">📦</div>
                          <div className="download-text">
                            <div className="format">Download Model</div>
                            <div className="description">
                              GLB Format • Ready for Game Engines
                            </div>
                          </div>
                        </>
                      )}
                    </button>
                  ) : (
                    <div className="download-error">
                      <p>❌ GLB URL not available</p>
                      <p>Please regenerate the model</p>
                      <button onClick={handleGenerate} className="retry-btn">
                        🔄 Regenerate Model
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        <footer className="footer">
          <p>
            Powered by Meshy AI • Enter to generate • Shift+Enter for new line
          </p>
        </footer>
      </div>
    </div>
  );
};

export default MeshyAI;
