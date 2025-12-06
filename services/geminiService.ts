import { GoogleGenAI, Type } from "@google/genai";
import { GameEvent } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Using Flash for speed as these are quick in-game events
const MODEL_NAME = 'gemini-2.5-flash';

export const generateChanceEvent = async (): Promise<GameEvent> => {
  try {
    const prompt = `
      Create a random "Chance" or "Community Chest" card for a Taiwan-themed Monopoly game.
      The event should be culturally relevant to Taiwan (e.g., Receipt Lottery, Typhoon day, Night Market expense, Traffic fine, Found money on MRT).
      
      Return a JSON object with:
      - description: A short, funny text in Traditional Chinese (Taiwan).
      - effectType: one of "MONEY" (gain/lose money), "MOVE" (move steps), "SKIP" (skip turn).
      - value: The numerical value (positive or negative money, steps to move, or 1 for skip).
      
      Make sure money values are in hundreds (e.g. 500, -200, 1000). Keep text under 20 words.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING },
            effectType: { type: Type.STRING, enum: ["MONEY", "MOVE", "SKIP"] },
            value: { type: Type.NUMBER },
          },
          required: ["description", "effectType", "value"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GameEvent;
    }
    throw new Error("No response");
  } catch (error) {
    console.error("Gemini Error:", error);
    // Fallback event
    return {
      description: "你撿到了發票中獎 $200！ (AI 離線)",
      effectType: "MONEY",
      value: 200
    };
  }
};

export const generateAIComment = async (playerName: string, action: string, context: string): Promise<string> => {
  try {
    const prompt = `
      You are playing a Taiwan Monopoly game. You are the character "${playerName}".
      You just performed this action: "${action}".
      Context: "${context}".
      
      Write a very short, witty, 1-sentence remark in Traditional Chinese regarding your move. 
      Be competitive but fun.
    `;

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
    });

    return response.text || "有趣...";
  } catch (error) {
    return "";
  }
};