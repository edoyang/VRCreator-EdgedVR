import React, { useState, useEffect } from "react";
import axios from "axios";

const TaskList = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const response = await axios.get("/meshy?page_size=20");
      setTasks(response.data.tasks);
      setError("");
    } catch (err) {
      setError("Failed to fetch tasks");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const viewTaskDetails = async (taskId) => {
    try {
      const response = await axios.get(`/meshy/${taskId}`);
      setSelectedTask(response.data.task);
    } catch (err) {
      setError("Failed to fetch task details");
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) {
      return;
    }

    try {
      await axios.delete(`/meshy/${taskId}`);
      setTasks(tasks.filter((task) => task.id !== taskId));
      if (selectedTask && selectedTask.id === taskId) {
        setSelectedTask(null);
      }
    } catch (err) {
      setError("Failed to delete task");
    }
  };

  if (loading && tasks.length === 0) {
    return <div className="loading">Loading tasks...</div>;
  }

  return (
    <div className="task-list">
      <div className="task-list-header">
        <h2>All 3D Generation Tasks</h2>
        <button onClick={fetchTasks} className="btn btn-secondary">
          Refresh
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="task-grid">
        <div className="task-list-panel">
          <h3>Tasks ({tasks.length})</h3>
          {tasks.length === 0 ? (
            <p>No tasks found. Create a 3D model to get started!</p>
          ) : (
            <div className="task-items">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  className={`task-item ${
                    selectedTask?.id === task.id ? "selected" : ""
                  }`}
                  onClick={() => viewTaskDetails(task.id)}>
                  <div className="task-thumbnail">
                    {task.thumbnail_url ? (
                      <img src={task.thumbnail_url} alt="Task preview" />
                    ) : (
                      <div className="no-thumbnail">No preview</div>
                    )}
                  </div>
                  <div className="task-info">
                    <h4>{task.prompt}</h4>
                    <p className={`status ${task.status.toLowerCase()}`}>
                      {task.status} ({task.progress}%)
                    </p>
                    <small>{new Date(task.created_at).toLocaleString()}</small>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteTask(task.id);
                    }}
                    className="delete-btn">
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {selectedTask && (
          <div className="task-details-panel">
            <h3>Task Details</h3>
            <div className="task-details">
              <p>
                <strong>ID:</strong> {selectedTask.id}
              </p>
              <p>
                <strong>Prompt:</strong> {selectedTask.prompt}
              </p>
              <p>
                <strong>Status:</strong>
                <span className={`status ${selectedTask.status.toLowerCase()}`}>
                  {selectedTask.status}
                </span>
              </p>
              <p>
                <strong>Progress:</strong> {selectedTask.progress}%
              </p>
              <p>
                <strong>Art Style:</strong> {selectedTask.art_style}
              </p>
              <p>
                <strong>Created:</strong>{" "}
                {new Date(selectedTask.created_at).toLocaleString()}
              </p>

              {selectedTask.thumbnail_url && (
                <div className="detail-thumbnail">
                  <h4>Preview:</h4>
                  <img
                    src={selectedTask.thumbnail_url}
                    alt="3D Model Preview"
                  />
                </div>
              )}

              {selectedTask.model_urls && (
                <div className="download-section">
                  <h4>Download 3D Model:</h4>
                  <div className="download-links">
                    {Object.entries(selectedTask.model_urls).map(
                      ([format, url]) => (
                        <a
                          key={format}
                          href={url}
                          download
                          className="download-btn">
                          Download {format.toUpperCase()}
                        </a>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TaskList;
