import React, { useState } from "react";
import "./Front.css";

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
    <div className="container-form min-h-screen flex items-center justify-center p-4 md:p-12">
      <div className="w-full max-w-lg">
        <h2 className="text-2xl md:text-3xl font-bold mb-4 md:mb-6 text-center">Smart Reply</h2>

        <label htmlFor="inputText" className="text-form block mb-2 md:mb-3">
          Message / Topic:
        </label>
        <textarea
          id="inputText"
          rows="3"
          placeholder="Paste a message or enter a topic..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full p-2 md:p-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-400 mb-4"
        />

        <label htmlFor="tone" className="block mb-2 md:mb-3">Tone:</label>
        <select
          id="tone"
          value={tone}
          onChange={(e) => setTone(e.target.value)}
          className="w-full p-2 md:p-3 rounded-md border focus:outline-none focus:ring-2 focus:ring-blue-400 mb-6"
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
          className="w-full bg-blue-500 text-white py-2 md:py-3 rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed mb-6"
        >
          {loading ? "Generating..." : "Generate Reply"}
        </button>

        <div id="replyBox">
          <h3 className="text-lg md:text-2xl font-semibold mb-3">Suggestions:</h3>
          {replies.length > 0 ? (
            <ul className="list-disc list-inside space-y-2 text-2xl">
              {replies.map((r, i) => (
                <li key={i} className="bg-gray-100 p-2 md:p-3 rounded-md text-2xl">{r}</li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">No replies yet. Enter a message and click Generate.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Front;