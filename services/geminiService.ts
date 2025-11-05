
import { GoogleGenAI, Type, GenerateContentResponse, Chat, Modality } from "@google/genai";
import { GameMetrics, Situation, GameTurnResponse } from '../types';

const getAiClient = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

const fileToGenerativePart = (file: File) => {
  return new Promise<{ mimeType: string; data: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      const base64Data = result.split(',')[1];
      resolve({
        mimeType: file.type,
        data: base64Data,
      });
    };
    reader.onerror = (error) => reject(error);
  });
};

export const getGameUpdate = async (
  businessType: string,
  history: string[],
  metrics: GameMetrics,
  choice: string
): Promise<GameTurnResponse> => {
    const ai = getAiClient();
    const model = 'gemini-2.5-pro';

    const systemInstruction = `You are a business simulation game master. The user is playing a startup founder. Based on their business type, current metrics, and their chosen action, generate the next situation, three compelling choices for the user to make, and the updated business metrics. The metrics are revenue, cash, users, and engagement. Be creative and make the story challenging and interesting. Respond ONLY with a valid JSON object in the format: { "newMetrics": { "revenue": number, "cash": number, "users": number, "engagement": number }, "situationText": "string", "choices": ["string", "string", "string"] }`;

    const prompt = `
        Business Type: ${businessType}
        Current Metrics: ${JSON.stringify(metrics)}
        Story So Far:
        ${history.join('\n---\n')}
        User's Last Action: ${choice}
        Now, generate the next turn.
    `;
    
    const response: GenerateContentResponse = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    newMetrics: {
                        type: Type.OBJECT,
                        properties: {
                            revenue: { type: Type.NUMBER },
                            cash: { type: Type.NUMBER },
                            users: { type: Type.NUMBER },
                            engagement: { type: Type.NUMBER },
                        },
                        required: ["revenue", "cash", "users", "engagement"],
                    },
                    situationText: { type: Type.STRING },
                    choices: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                    },
                },
                required: ["newMetrics", "situationText", "choices"],
            },
        },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as GameTurnResponse;
};

export const generateImageForSituation = async (situationText: string): Promise<string> => {
    const ai = getAiClient();
    const prompt = `Create a visually stunning, cinematic, and highly detailed photo representing this business situation: "${situationText}". The style should be realistic with a touch of drama.`;
    
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/jpeg',
          aspectRatio: '16:9',
        },
    });

    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
};

export const generateVideoForSituation = async (prompt: string, aspectRatio: '16:9' | '9:16') => {
    const ai = getAiClient();
    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: `Create a short, cinematic video clip for a business simulation game. The scene is: "${prompt}". Focus on a professional, high-quality visual style.`,
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio,
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Video generation failed to produce a download link.");
    }

    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const videoBlob = await videoResponse.blob();
    return URL.createObjectURL(videoBlob);
};


export const createChat = (): Chat => {
    const ai = getAiClient();
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: 'You are a world-class business mentor and advisor. Provide insightful, actionable advice to a startup founder. Be encouraging but realistic.',
        },
    });
};

// --- Creative Studio Services ---

export const generateImage = async (prompt: string): Promise<string> => {
    const ai = getAiClient();
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '1:1',
        },
    });

    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/jpeg;base64,${base64ImageBytes}`;
};

export const editImage = async (imageFile: File, prompt: string): Promise<string> => {
    const ai = getAiClient();
    const imagePart = await fileToGenerativePart(imageFile);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: imagePart },
                { text: prompt },
            ],
        },
        config: {
            // FIX: Used Modality.IMAGE enum for responseModalities as per API guidelines.
            responseModalities: [Modality.IMAGE],
        },
    });

    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            const base64ImageBytes: string = part.inlineData.data;
            return `data:${part.inlineData.mimeType};base64,${base64ImageBytes}`;
        }
    }
    throw new Error("Image editing failed to return an image.");
};

export const analyzeImage = async (imageFile: File, prompt: string): Promise<string> => {
    const ai = getAiClient();
    const imagePart = await fileToGenerativePart(imageFile);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { inlineData: imagePart },
                { text: prompt },
            ],
        },
    });
    
    return response.text;
};

export const generateVideoFromImage = async (imageFile: File, prompt: string, aspectRatio: '16:9' | '9:16'): Promise<string> => {
    const ai = getAiClient();
    const imagePart = await fileToGenerativePart(imageFile);

    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        image: {
            imageBytes: imagePart.data,
            mimeType: imagePart.mimeType,
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio,
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Video generation failed.");
    }

    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    const videoBlob = await videoResponse.blob();
    return URL.createObjectURL(videoBlob);
};
