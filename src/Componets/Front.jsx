import React, { useState } from "react";
import "./Front.css";

const BACKEND_URL = "https://smart-assistant-chart-reply-eoe1.onrender.com";

const Front = () => {
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState("formal");
  const [files, setFiles] = useState([]); // multiple files
  const [filePreviews, setFilePreviews] = useState({}); // text previews
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Handle file selection
  const handleFileChange = (selectedFiles) => {
    const filesArray = Array.from(selectedFiles || []);
    setFiles((prev) => [...prev, ...filesArray]);

    const previews = { ...filePreviews };
    filesArray.forEach((file) => {
      if (file.type === "text/plain") {
        const reader = new FileReader();
        reader.onload = (e) => {
          previews[file.name] = e.target.result;
          setFilePreviews(previews);
          if (!message) setMessage(e.target.result); // first text file
        };
        reader.readAsText(file);
      }
    });
  };

  // Remove a file
  const removeFile = (fileName) => {
    setFiles((prev) => prev.filter((f) => f.name !== fileName));
    setFilePreviews((prev) => {
      const newPreviews = { ...prev };
      delete newPreviews[fileName];
      return newPreviews;
    });
    if (filePreviews[fileName] === message) setMessage("");
  };

  // Generate reply
  const generateReply = async () => {
    if (!message.trim() && files.length === 0) {
      setError("⚠️ Please enter a message or upload a file.");
      return;
    }

    setLoading(true);
    setReplies([]);
    setError("");

    try {
      let res;

      if (files.length > 0) {
        const formData = new FormData();
        files.forEach((file) => formData.append("files", file));
        formData.append("tone", tone);

        console.log("Uploading files to:", `${BACKEND_URL}/upload`);

        res = await fetch(`${BACKEND_URL}/upload`, {
          method: "POST",
          body: formData,
        });
      } else {
        res = await fetch(`${BACKEND_URL}/generate/reply`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, tone }),
        });
      }

      if (!res.ok) {
        const errText = await res.text();
        console.error(`❌ Backend error ${res.status}:`, errText);
        setError(
          res.status === 404
            ? "⚠️ Endpoint not found. Make sure the backend URL and route are correct."
            : res.status === 500
            ? "⚠️ Server error. Please try again later."
            : `⚠️ Error ${res.status}: ${errText}`
        );
        return;
      }

      const data = await res.json();

      if (files.length > 0) {
        if (data.message) {
          setReplies(
            data.files
              ? data.files.map(
                  (f) => `✅ ${f.message} (${f.filename}, ${f.size} bytes)`
                )
              : [`✅ ${data.message} (${data.filename}, ${data.size} bytes)`]
          );
        } else {
          setError("⚠️ Unexpected response from server after file upload.");
        }
      } else {
        if (Array.isArray(data.replies)) {
          setReplies(data.replies);
        } else {
          setError("⚠️ Unexpected response format from backend.");
        }
      }
    } catch {
      setError("⚠️ Failed to connect to backend. Check your network and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-form min-h-screen flex items-center justify-center p-4 md:p-12">
      <div className="w-full max-w-lg bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center text-blue-600">
          Smart Reply Assistant
        </h2>

        <label className="text-gray-700 font-medium block mb-2">
          Message / Topic:
        </label>
        <textarea
          rows="3"
          placeholder="✍️ Paste a message or enter a topic..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-4"
        />

        {/* File Upload */}
        <div className="mb-4">
          <h3 className="text-gray-700 font-medium mb-2">Upload Files:</h3>
          <input
            type="file"
            accept=".txt,.pdf,.docx,.jpg,.jpeg,.png"
            multiple
            onChange={(e) => handleFileChange(e.target.files)}
            className="w-full border border-gray-300 p-2 rounded-md"
          />
        </div>

        {/* File Previews */}
        {files.length > 0 && (
          <div className="mb-4">
            <h4 className="text-gray-700 font-medium mb-1">File Preview:</h4>
            <div className="flex flex-wrap gap-2">
              {files.map((file, idx) => (
                <div key={idx} className="relative">
                  {file.type.startsWith("image/") ? (
                    <img
                      src={URL.createObjectURL(file)}
                      alt={`Preview ${idx}`}
                      style={{
                        width: "10rem",
                        height: "17vh",
                        objectFit: "cover",
                        borderRadius: "0.375rem",
                        border: "1px solid #d1d5db",
                      }}
                    />
                  ) : file.type === "text/plain" ? (
                    <textarea
                      columns="3"
                      value={filePreviews[file.name]}
                      readOnly
                      className="w-40 p-2 rounded-md border border-gray-300 bg-gray-50 mb-2"
                    />
                  ) : (
                    <p className="text-gray-600 w-40">
                      {file.name} ({Math.round(file.size / 1024)} KB)
                    </p>
                  )}
                  {/* Delete button */}
                  <button
                    type="button"
                    onClick={() => removeFile(file.name)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center hover:bg-red-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <label className="text-gray-700 font-medium block mb-2">Tone:</label>
        <select
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          className="w-full p-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-6"
        >
          <option value="formal">Formal</option>
          <option value="friendly">Friendly</option>
          <option value="brief">Brief</option>
          <option value="humorous">Humorous</option>
          <option value="professional">Professional</option>
        </select>

        <button
          onClick={generateReply}
          disabled={loading}
          className="w-full bg-blue-500 text-white py-3 rounded-md font-semibold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed mb-6"
        >
          {loading ? "⏳ Generating..." : "🚀 Generate Reply"}
        </button>

        {error && <p className="text-red-500 font-medium mb-4">{error}</p>}

        <div id="replyBox">
          <h3 className="text-lg md:text-xl font-semibold mb-3 text-gray-800">
            Suggestions:
          </h3>
          {replies.length > 0 ? (
            <ul className="space-y-3">
              {replies.map((r, i) => (
                <li
                  key={i}
                  className="bg-gray-100 border border-gray-300 p-3 rounded-md text-gray-800 shadow-sm"
                >
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            !loading && (
              <p className="text-gray-500">
                No replies yet. Enter a message or upload a file, then click <b>Generate</b>.
              </p>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default Front;
