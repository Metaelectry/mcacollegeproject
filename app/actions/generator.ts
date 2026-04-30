'use server';

import { QuestionResponse } from '@/types/quiz';

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const PRIMARY_MODEL = "openai/gpt-oss-120b:free";

// Advanced Configuration
const CONFIG = {
  MAX_RETRIES: 3,
  INITIAL_RETRY_DELAY: 1000, // 1 second
  TIMEOUT: 15000, // 15 seconds
  TEMPERATURE: 0.4,
  TOP_P: 0.9,
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const parseAndValidateResponse = (rawContent: string): QuestionResponse => {
  try {
    const cleanContent = rawContent.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");
    const startIdx = cleanContent.indexOf('{');
    const endIdx = cleanContent.lastIndexOf('}');
    
    if (startIdx === -1 || endIdx === -1) throw new Error("No JSON structure detected");
    
    const data = JSON.parse(cleanContent.substring(startIdx, endIdx + 1));
    
    // Strict Schema Validation
    const requiredKeys: (keyof QuestionResponse)[] = ['question', 'options', 'correct_answer', 'difficulty', 'explanation'];
    for (const key of requiredKeys) {
      if (!(key in data)) throw new Error(`Missing required field: ${key}`);
    }
    
    if (!Array.isArray(data.options) || data.options.length !== 4) {
      throw new Error("Invalid options format: expected 4 strings");
    }

    return data as QuestionResponse;
  } catch (err) {
    console.error("[Generator] Validation Error:", err);
    throw new Error("Failed to validate generator output");
  }
};

export async function generateDynamicQuestionAction(
  history: any[],
  level: number,
  topic: string
): Promise<QuestionResponse> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  
  if (!apiKey || apiKey === "MY_OPENROUTER_API_KEY") {
    throw new Error('Infrastructure Error: API key missing');
  }

  const systemPrompt = `You are a professional educational assessment engine. 
  Your task is to generate a high-quality multiple-choice question for the topic: "${topic}".
  Target Difficulty: ${level.toFixed(2)} (where 0.0 is easy and 1.0 is advanced).
  
  Constraints:
  1. The question must be unique and not repeat themes from previous questions: ${JSON.stringify(history.slice(-2))}.
  2. Provide exactly 4 distinct options.
  3. The 'correct_answer' must be one of the options.
  4. The 'explanation' should be concise and educational.
  5. Return ONLY a valid JSON object.

  Schema:
  {
    "question": "string",
    "options": ["string", "string", "string", "string"],
    "correct_answer": "string",
    "difficulty": number,
    "explanation": "string"
  }`;

  let retryCount = 0;
  let lastError: any = null;

  while (retryCount <= CONFIG.MAX_RETRIES) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.TIMEOUT);

    try {
      if (retryCount > 0) {
        const delay = CONFIG.INITIAL_RETRY_DELAY * Math.pow(2, retryCount - 1);
        console.log(`[Generator] Retry ${retryCount}/${CONFIG.MAX_RETRIES} in ${delay}ms...`);
        await sleep(delay);
      }

      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://adaptiquiz.ai",
          "X-Title": "AdaptiQuiz Pro"
        },
        body: JSON.stringify({
          model: PRIMARY_MODEL,
          messages: [
            { role: "system", content: "You are a specialized quiz generation engine." },
            { role: "user", content: systemPrompt }
          ],
          temperature: CONFIG.TEMPERATURE,
          top_p: CONFIG.TOP_P,
          max_tokens: 600,
          response_format: { type: "json_object" }
        }),
        signal: controller.signal
      });

      clearTimeout(timeout);
      
      const data = await response.json();
      
      if (data.error) {
        // Handle specific API errors
        const errorMsg = data.error.message || "Unknown provider error";
        console.warn(`[Generator] Provider Error (${PRIMARY_MODEL}):`, errorMsg);
        
        // If it's an upstream/timeout error, we retry
        if (errorMsg.includes("Upstream") || errorMsg.includes("timeout") || data.error.code === 429) {
          retryCount++;
          lastError = new Error(errorMsg);
          continue;
        }
        throw new Error(errorMsg);
      }
      
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error("Null payload from provider");

      return parseAndValidateResponse(content);

    } catch (err: any) {
      clearTimeout(timeout);
      lastError = err;

      if (err.name === 'AbortError') {
        console.warn(`[Generator] Request timed out after ${CONFIG.TIMEOUT}ms`);
      } else {
        console.error(`[Generator] Attempt ${retryCount + 1} failed:`, err.message);
      }

      retryCount++;
    }
  }

  throw new Error(`Engine Failure: ${lastError?.message || "All retry attempts exhausted"}`);
}