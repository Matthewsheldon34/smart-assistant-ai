document.addEventListener("DOMContentLoaded", () => {
  const generateBtn = document.getElementById("generate");
  const inputText = document.getElementById("inputText");
  const toneSelect = document.getElementById("tone");
  const suggestionsList = document.getElementById("suggestions");

  // --- Config ---
  const BACKEND_URL = "https://smart-assistant-chart-reply-eoe1.onrender.com"; // ✅ Updated Render backend

  function copyToClipboard(text) {
    navigator.clipboard.writeText(text)
      .then(() => alert("Copied!"))
      .catch(err => console.error("Clipboard error:", err));
  }

  async function fetchWithTimeout(resource, options = {}, timeout = 15000) {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(resource, { ...options, signal: controller.signal });
      return response;
    } finally {
      clearTimeout(id);
    }
  }

  generateBtn.addEventListener("click", async () => {
    const message = inputText.value.trim();
    const tone = toneSelect.value;

    if (!message) {
      alert("Enter a message.");
      return;
    }

    // UI: loading state
    generateBtn.disabled = true;
    generateBtn.textContent = "Generating...";
    suggestionsList.innerHTML = "<li>Loading...</li>";

    try {
      // ✅ Correct endpoint
      const res = await fetchWithTimeout(
        `${BACKEND_URL}/generate/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message, tone })
        }
      );

      if (!res.ok) {
        const errText = await res.text();
        console.error(`❌ Backend error ${res.status}:`, errText);
        throw new Error(`Server responded ${res.status}: ${errText}`);
      }

      const data = await res.json();
      suggestionsList.innerHTML = "";

      if (data.replies?.length) {
        data.replies.forEach(reply => {
          const li = document.createElement("li");
          li.innerHTML = `
            <p>${reply}</p>
            <button>Copy</button>
          `;
          li.querySelector("button").onclick = () => copyToClipboard(reply);
          suggestionsList.appendChild(li);
        });
      } else {
        suggestionsList.innerHTML = "<li>No suggestions found.</li>";
      }

    } catch (err) {
      console.error("❌ Error fetching replies:", err);
      suggestionsList.innerHTML = `<li style="color:red;">Error: ${err.message}</li>`;
    } finally {
      generateBtn.disabled = false;
      generateBtn.textContent = "Generate";
    }
  });
});
