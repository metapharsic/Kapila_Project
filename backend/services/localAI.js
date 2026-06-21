/**
 * localAI.js — Service for AI processing using the Anthropic API.
 */

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

async function callAnthropic(messages, systemPrompt = "") {
  if (!ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY is not configured in the .env file.");
  }

  const url = "https://api.anthropic.com/v1/messages";
  const body = {
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 2048,
    messages: messages,
  };

  if (systemPrompt) {
    body.system = systemPrompt;
  }

  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errText = await response.text();
        const isTransient = response.status === 503 || response.status === 429;
        
        if (isTransient && attempt < 2) {
          console.warn(`Anthropic API returned ${response.status}. Retrying in 1s... (Attempt ${attempt}/2)`);
          await new Promise(resolve => setTimeout(resolve, 1000));
          continue;
        }
        throw new Error(`Anthropic API request failed (${response.status}): ${errText.slice(0, 200)}`);
      }

      const result = await response.json();
      const text = result.content?.[0]?.text;
      if (!text) {
        throw new Error("Empty response from Anthropic API.");
      }
      return text.trim();
    } catch (err) {
      lastError = err;
      console.error(`Error with Anthropic API (attempt ${attempt}):`, err.message);
      
      const isTransient = err.message.includes("503") || err.message.includes("429");
      if (!isTransient) {
        break; // Don't retry other attempts if it's a hard/validation error
      }
      if (attempt < 2) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }

  throw lastError || new Error("Failed to call Anthropic API.");
}

/**
 * Perform OCR using Anthropic.
 */
async function ocrImage(base64Data, mimeType) {
  const messages = [
    {
      role: "user",
      content: [
        {
          type: "image",
          source: {
            type: "base64",
            media_type: mimeType,
            data: base64Data
          }
        },
        {
          type: "text",
          text: "Perform OCR on this image. Extract all text, numbers, and words clearly. Important rules:\n- If a table cell contains a tick mark, checkmark, or check symbol (✓ √ ✗ or any handwritten tick), write the word TICK in that cell.\n- If a table cell is completely blank or empty, write the word BLANK in that cell.\n- Do NOT interpret or convert values — transcribe exactly what is visible.\nReturn only the raw text extracted, without any introduction, headings, or markdown."
        }
      ]
    }
  ];
  return await callAnthropic(messages);
}

/**
 * Structure extracted text using Anthropic.
 */
async function structureWithOllama(rawText, task) {
  const prompt = buildPrompt(task, rawText);
  const messages = [
    {
      role: "user",
      content: prompt
    }
  ];
  const responseText = await callAnthropic(messages, "You must return only valid JSON, without any markdown formatting or explanation.");
  
  // Anthropic might still return markdown fences despite instructions, so we clean it up if present
  let cleanText = responseText;
  if (cleanText.startsWith("```json")) {
    cleanText = cleanText.replace(/```json\n?/, "").replace(/```$/, "");
  }
  return JSON.parse(cleanText);
}

/**
 * Transcribe spoken audio using Anthropic.
 */
async function transcribeAudio(base64Data, mimeType) {
  // Anthropic does not natively process raw audio via v1/messages yet.
  // Note: Depending on the backend platform or proxy used for audio processing, this may need adaptation.
  // We will structure this as a document block which Anthropic may accept if audio transcription is enabled on the backend proxy.
  const messages = [
    {
      role: "user",
      content: [
        {
          type: "document",
          source: {
            type: "base64",
            media_type: mimeType,
            data: base64Data
          }
        },
        {
          type: "text",
          text: "You are a speech-to-text transcriber for a kitchen inventory system. Transcribe the spoken audio clip. If it is in an Indian language like Hindi or Telugu, or code-mixed with English (e.g. 'Aloo 5 kg', 'Tamatar 10 portions'), transcribe it phonetically or translate/transcribe it clearly to English text so it can be parsed. Return ONLY the transcribed text. Do not include any other commentary."
        }
      ]
    }
  ];
  
  try {
    return await callAnthropic(messages);
  } catch (error) {
    console.error("Audio parsing might not be natively supported by the standard Anthropic API endpoint yet.", error);
    throw error;
  }
}

// ── Prompt builder ─────────────────────────────────────────────────────────
function buildPrompt(task, rawText) {
  const VALID_UNITS = "kg, g, L, ml, pcs, dozen, box, plates, portions";
  const VALID_DEPTS = "TIFFINS, STAFF, SI-MEALS, NORTH INDIAN, CHAT & SOFTY, CHINESE & DOSA, MOCKTAILS & CONTINENTAL, RESTAURANT, ROOM SERVICE";

  const prompts = {
    indent: `You are an OCR parser for a hotel kitchen indent/requisition form.
Extract all items from the text below and return them as structured JSON.

QUANTITY RULES (strictly follow these):
- If the quantity cell contains the word TICK (meaning a handwritten tick/checkmark was present), set qty to 1.
- If the quantity cell contains the word BLANK, is empty, missing, or illegible, set qty to null — do NOT guess or default to 1.
- If a numeric quantity is clearly written (e.g. 5, 10, 2), parse it as a number.
- Items with qty null should still be included in the output; do not drop them.

For each item: name (string), qty (number | null), unit (one of: ${VALID_UNITS}, default pcs for room/housekeeping items, kg for food items).
Determine the requesting department (one of: ${VALID_DEPTS}, default SI-MEALS).
Return ONLY valid JSON with keys "dept" (string) and "items" (array of {name, qty, unit}).
No markdown, no explanation. Just JSON.

Text:
${rawText}`,

    purchase: `You are an OCR parser for hotel kitchen purchase receipts.
Extract all purchased items from the text below.
For each item: name (string), qty (number), price (number, per unit), unit (one of: ${VALID_UNITS}, default kg).
Extract supplier/vendor name if present (string or null).
Return ONLY valid JSON with keys "supplier" (string|null) and "items" (array of {name, qty, price, unit}).
No markdown, no explanation. Just JSON.

Text:
${rawText}`,

    text: `You are a multilingual text parser for hotel kitchen inventory.
The text may be English, Hindi, Telugu, Tamil, Kannada or code-mixed (e.g. "Aloo 10 kilo 20 rate", "Tamatalu 5 kgs 40").
Translate regional names to English: Aloo/Alugadda→Potato, Tamata/Tamatar→Tomato, Biyyam→Rice, Ullipayalu→Onion, Chinthapandu→Tamarind.
For each item: name (English), qty (number), price (number, per unit), unit (one of: ${VALID_UNITS}, default kg).
Extract supplier if mentioned (string or null).
Return ONLY valid JSON with keys "supplier" (string|null) and "items" (array of {name, qty, price, unit}).
No markdown, no explanation. Just JSON.

Text:
${rawText}`,

    delivery: `You are an OCR parser for hotel kitchen supplier delivery documents.
Extract all delivered items from the text below.
For each item: name (English — translate regional names), qty (number), unit (one of: ${VALID_UNITS}, default kg), unit_price (number, 0 if not found).
Extract delivery date as YYYY-MM-DD (today if not found) and invoice number (string or null).
Return ONLY valid JSON: {"date":"YYYY-MM-DD","invoice_no":string|null,"items":[{name,qty,unit,unit_price}]}.
No markdown, no explanation. Just JSON.

Text:
${rawText}`,
  };

  return prompts[task] || prompts.text;
}

/**
 * Returns true if Anthropic API key is configured.
 */
async function checkAIHealth() {
  if (ANTHROPIC_API_KEY) {
    return { ok: true };
  } else {
    return {
      ok: false,
      reason: "ANTHROPIC_API_KEY is not defined in the .env file. Please add it to start using OCR and voice parsing."
    };
  }
}

module.exports = { ocrImage, structureWithOllama, checkAIHealth, transcribeAudio };
