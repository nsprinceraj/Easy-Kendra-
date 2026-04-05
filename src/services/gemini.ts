import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function verifyDocument(documentUrl: string, expectedType: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          text: `Verify if this document is a valid ${expectedType}. Return a JSON object with 'isValid' (boolean) and 'reason' (string).`,
        },
        {
          inlineData: {
            mimeType: "image/jpeg", // Assuming image for now, can be dynamic
            data: documentUrl.split(',')[1] || documentUrl, // Handle base64
          },
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("AI Verification Error:", error);
    return { isValid: false, reason: "Verification failed due to technical error." };
  }
}
