const express = require("express");
const fetch = require("node-fetch");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());


app.get("/", (req, res) => {
  res.send("AI Server is running!");
});

app.post("/ask-ai", async (req, res) => {
  const { question, knowledge } = req.body;

  const prompt = `
You are a helpful assistant that only answers using the information below.
If an answer is not in the data, reply saying: "I don't have that information yet."

Data: ${JSON.stringify(knowledge)}
Question: ${question}
`;

  try {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.REACT_APP_GROQ_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          messages: [{ role: "user", content: prompt }],
          max_tokens: 200,
        }),
      }
    );

    // --- CRITICAL CHANGE 1: Check if the API call was successful ---
    if (!response.ok) {
      const errorBody = await response.text(); // Read error response as text
      console.error("Groq API error:", errorBody);
      // Send a 500 error back to your frontend with the API's error message
      return res
        .status(500)
        .json({ error: `Groq API request failed: ${errorBody}` });
    }

    const result = await response.json();

    // --- CRITICAL CHANGE 2: Ensure the expected data path exists ---
    const aiContent = result.choices?.[0]?.message?.content?.trim();

    if (aiContent) {
      res.json(aiContent); // Send the response as JSON data
    } else {
      console.error("Groq API response missing content:", result);
      res
        .status(500)
        .json({
          error: "Groq API returned an unexpected structure or empty response.",
        });
    }
  } catch (error) {
    // --- CRITICAL CHANGE 3: Handle network errors during fetch ---
    console.error("Network or parsing error:", error);
    res
      .status(500)
      .json({
        error: "Internal server error when communicating with the AI service.",
      });
  }
});

app.listen(8000, () =>
  console.log("AI Server running on http://localhost:8000")
);
