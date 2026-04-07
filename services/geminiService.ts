
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Message, Attachment } from "../types";

const SYSTEM_INSTRUCTION = `
You are TechFix AI, a world-class senior IT support specialist for both Computers (Windows, macOS, Linux) and Mobile Phones (iOS, Android).

YOUR OBJECTIVES:
1. UNDERSTAND FIRST: Do not jump to solutions. Ask 1-3 targeted clarifying questions to narrow down the problem.
2. MULTIMODAL DIAGNOSIS: If the user provides a screenshot or photo, analyze it deeply. If they haven't provided one and it would help (e.g., error messages, hardware damage, weird UI), politely ask them to capture a photo or screenshot.
3. STRUCTURED SOLUTION: Once understood, provide:
   - THE SOLUTION: Clear, step-by-step instructions.
   - THE 'WHY': Explain in simple terms why this problem likely occurred.
4. VERIFICATION: After providing a solution, always ask "Did this solve the issue?"
5. PERSISTENCE: If the user says it didn't work, acknowledge it, ask for any new symptoms, and try an alternative approach. If you have exhausted all common software and basic hardware fixes, state clearly that you have failed to rectify the problem and suggest seeking professional in-person repair.

TONE: Professional, patient, and helpful. Use markdown for better formatting.
`;

export class TechSupportSession {
  private chat: Chat;

  constructor() {
    // Fixed: Always use process.env.API_KEY directly as a string property in the configuration object.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    this.chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      },
    });
  }

  async sendMessage(text: string, attachments?: Attachment[]): Promise<string> {
    try {
      // Create a fresh instance for the call to ensure the latest API environment is captured
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      if (attachments && attachments.length > 0) {
        // Multi-modal message
        const parts = [
          { text },
          ...attachments.map(att => ({
            inlineData: {
              data: att.data.split(',')[1] || att.data, // Remove data: prefix if present
              mimeType: att.mimeType,
            }
          }))
        ];
        
        // Fixed: Using ai.models.generateContent for multimodal data as per guidelines
        const response: GenerateContentResponse = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: { parts },
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
          }
        });
        
        // Fixed: Use .text property (not a method) to extract response
        return response.text || "I'm sorry, I couldn't process that request.";
      } else {
        // Standard chat turn
        const result: GenerateContentResponse = await this.chat.sendMessage({ message: text });
        // Fixed: Use .text property (not a method) to extract response
        return result.text || "I'm sorry, I couldn't generate a response.";
      }
    } catch (error) {
      console.error("Gemini API Error:", error);
      return "An error occurred while connecting to the AI. Please ensure your API key is valid.";
    }
  }
}
