
import { GoogleGenAI } from "@google/genai";
import { Tone } from '../types';

export const getFreshNudge = async (tone: Tone): Promise<string> => {
  try {
    // Initialize inside the call as per guidelines to ensure fresh API key access
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Give me a nudge for a ${tone} mindset.`,
      config: {
        systemInstruction: `You are a minimalist mental companion. 
Generate a single, extremely short (2-5 words) motivational phrase.

CRITICAL RULES:
1. NO corporate talk, NO "productivity" buzzwords.
2. NO cringe-worthy "king/queen/champion" rhetoric.
3. NO exclamation marks.
4. MUST feel human, grounded, casual, and slightly detached.
5. Use lowercase only.

TONE GUIDELINES:
- Calm: Grounding, reassurance, slowing down (e.g., "breathe. it's cool.")
- Hype: Short momentum cues (e.g., "let's go.", "lock in.")
- Stoic: Restraint and quiet resolve (e.g., "do the work.", "stay level.")

Return ONLY the plain text phrase.`,
        temperature: 0.8,
        topP: 0.9,
        // Optional: Adding a small thinking budget can sometimes help with 
        // complex instruction following or more creative outputs.
        thinkingConfig: { thinkingBudget: 0 }
      },
    });

    const text = response.text?.trim() || "";
    // Robust cleanup: remove quotes, trailing periods, and ensure lowercase
    return text.replace(/["'“”‘’]/g, '').replace(/\.$/, '').toLowerCase();
  } catch (error) {
    // Detailed logging to help debug environment-specific RPC issues
    console.warn("Gemini generation failed, falling back to local pool:", error);
    return ""; 
  }
};
