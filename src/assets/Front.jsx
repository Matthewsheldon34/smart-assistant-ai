import React, { useState } from "react";
import "./Front.css"; // still use it for any extra styling
import Image2 from "../assets/Image-2.jpg";
// Ensure the image is in the correct path
const Front = () => {
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState("formal");
  const [replies, setReplies] = useState([]);
  const [loading, setLoading] = useState(false);

  const generateReply = async () => {
    if (!message) return alert("Enter a message or topic first");
    setLoading(true);
    try {
      const res = await fetch("http://localhost:8080/generate/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, tone }),
      });
      const data = await res.json();
      setReplies(data.replies || []);
    } catch (err) {
      console.error(err);
      alert("Backend error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 md:p-12"
      style={{
        backgroundImage: "url('/')", // image should be in public/
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* Glassmorphism container */}
      <div className="w-full max-w-lg bg-white/30 backdrop-blur-md rounded-2xl shadow-xl p-6 md:p-10">
        <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center text-gray-900 drop-shadow">
          Smart Reply
        </h2>

        <label htmlFor="inputText" className="block mb-2 font-semibold text-gray-800">
          Message / Topic:
        </label>
        <textarea
          id="inputText"
          rows="3"
          placeholder="Paste a message or enter a topic..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-4 text-gray-900"
        />

        <label htmlFor="tone" className="block mb-2 font-semibold text-gray-800">
          Tone:
        </label>
        <select
          id="tone"
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          className="w-full p-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 mb-6 text-gray-900"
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
          className="w-full bg-blue-500 text-white py-3 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed mb-6 transition"
        >
          {loading ? "Generating..." : "Generate Reply"}
        </button>

        <div id="replyBox">
          <h3 className="text-lg md:text-xl font-semibold mb-3 text-gray-900">Suggestions:</h3>
          {replies.length > 0 ? (
            <ul className="list-disc list-inside space-y-2 text-gray-900">
              {replies.map((r, i) => (
                <li key={i} className="bg-gray-100/80 p-3 rounded-md shadow-sm">{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-600">No replies yet. Enter a message and click Generate.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Front;
