import React, { useState } from "react";
import axios from "axios";

const PromptTester = () => {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!prompt.trim()) {
      setError("Please enter a prompt");
      return;
    }

    setLoading(true);
    setError("");
    setResponse("");

    try {
      const result = await axios.post("/prompt", { prompt });
      setResponse(result.data.text);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to generate response");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="prompt-tester">
      <h2>Test Gemini Prompt API</h2>

      <form onSubmit={handleSubmit} className="prompt-form">
        <div className="input-group">
          <label htmlFor="prompt">Enter your prompt:</label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask anything..."
            rows={4}
          />
        </div>

        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="btn btn-primary">
          {loading ? "Generating..." : "Send Prompt"}
        </button>
      </form>

      {error && <div className="error-message">{error}</div>}

      {response && (
        <div className="response-section">
          <h3>Response:</h3>
          <div className="response-text">{response}</div>
        </div>
      )}
    </div>
  );
};

export default PromptTester;
