


import { GoogleGenAI, Modality, Type } from "@google/genai";
import { GenerationOptions, GeminiPart } from '../types';

// Helper to convert File to a Gemini-compatible base64 part
export const fileToGeminiPart = async (file: File): Promise<GeminiPart> => {
  const base64String = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });

  return {
    inlineData: {
      mimeType: file.type,
      data: base64String,
    },
  };
};

// Helper to convert File to a base64 data URL
export const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

// Helper to convert a data URL to a Gemini-compatible part
export const dataUrlToGeminiPart = async (dataUrl: string): Promise<GeminiPart> => {
    const response = await fetch(dataUrl);
    const blob = await response.blob();
    const file = new File([blob], 'model_preview.png', { type: blob.type });
    return fileToGeminiPart(file);
};


// Centralized API call logic for image generation
const callImageGenerationApi = async (parts: (GeminiPart | { text: string })[]): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: parts },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const imagePart = response.candidates?.[0]?.content?.parts?.[0];
    if (imagePart?.inlineData?.data) {
      const mimeType = imagePart.inlineData.mimeType || 'image/png';
      return `data:${mimeType};base64,${imagePart.inlineData.data}`;
    }
    throw new Error('Failed to generate image or API response format is invalid.');
};

export const CLOTHES_PROMPT_CONFIG = {
  style: "portrait orientation. Ultra-realistic, highest possible photographic detail, indistinguishable from a genuine high-end fashion photograph (tactile skin texture, lifelike fabric depth, and fidelity). The outfit shown in the reference image must be used exactly as shown, with no alterations to clothing, fabrics, or styling.",
  defaultModel: "The model is an adult with a Mediterranean–Middle Eastern appearance, tall and slim, with an elegant, balanced figure and defined facial features — a camera-ready, attractive look.",
  makeup: "Professional makeup with a natural finish (no eyeshadow), defined brows, clean liner and mascara, and soft natural lips.",
  exclude: "Exclude all accessories, shopping bags, or sunglasses.",
  steps: [
    "Full-Body Front View: Depict the model standing straight and centered, facing the camera directly with a confident, poised posture. Her arms rest naturally by her sides — she is not walking or in motion. Ensure the full body image is zoomed in enough to see the outfit clearly.",
    "Full-Body Side View: Generate the exact same setup as the front view, but with the model turned to showcase the side of the outfit. All other parameters (model, outfit, lighting, resolution, and background) must remain identical.",
    "Full-Body Back View: Generate the exact same setup as the front view, but with the model turned to show the back of the outfit. If a back reference image is provided, use it as guidance for the back detail. Maintain all other parameters.",
    "Close-Up Portrait of Outfit: Generate the same setup as the front view, but with the model positioned closer to the camera for a close-up portrait of the outfit and upper body. Slightly adjust her pose or expression to make it appear as a different capture from the same shoot, not a duplicate frame. Keep all lighting, background, and environment details consistent."
  ]
};

// Generates a preview image for a custom model based on a prompt
export const generateModelPreview = async (prompt: string): Promise<{ imageUrl: string; imagePart: GeminiPart }> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }

  const fullPrompt = `A full-body, ultra-realistic, stylish, cinematic, high-quality fashion portrait of a model. Model details: ${prompt}. The model should be standing in a neutral pose, looking directly at the camera. They are wearing simple, plain, form-fitting grey shorts and a tank top, which will be replaced later in the final image. The background is a professional studio with a plain off-white wall. The lighting is soft and even. The final image should look like a high-resolution photograph taken with a professional camera.`;

  const imageUrl = await callImageGenerationApi([{ text: fullPrompt }]);
  const blob = await (await fetch(imageUrl)).blob();
  const imagePart = await fileToGeminiPart(new File([blob], "model_preview.png", { type: blob.type }));

  return { imageUrl, imagePart };
};

// Generate marketing insights for a product
export const generateProductInsights = async (productParts: GeminiPart[]): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = "You are a world-class marketing expert and strategist. Analyze the provided product images (shown from multiple angles) and provide concise, actionable insights. Structure your response in Markdown with the following sections: '### Target Audience', '### Key Selling Points', and '### Marketing Angles'. For Marketing Angles, suggest three distinct concepts: one for a social media post, one for an e-commerce product page, and one for a creative ad campaign.";

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [...productParts, {text: prompt}]},
  });
  
  return response.text;
};

// Generate shot suggestions for a product
export const generateShotSuggestions = async (productParts: GeminiPart[], numShots: number, ambiancePrompt: string, existingShots: string[] = []): Promise<string[]> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  let prompt = `You are an expert product photographer and photoshoot director. Analyze the provided product images. Generate a list of ${numShots} creative, dynamic, and varied shot descriptions that would best showcase this specific item.
**CRITICAL: All shots must take place within the following scene: "${ambiancePrompt}".**
The descriptions should be clear, concise, and suitable for a text-to-image model, describing the model's pose and interaction with the product within that scene. Consider different angles and compositions (e.g., lifestyle shot, studio shot, close-up detail shot).`;

  if (existingShots.length > 0) {
      prompt += `\n\n**IMPORTANT**: To ensure variety, generate shot descriptions that are distinctly different from the following already-planned shots:\n- ${existingShots.join('\n- ')}`;
  }

  prompt += `\n\nReturn your response as a JSON array of strings, like ["shot description 1", "shot description 2", ...]. Do not include any markdown formatting or introductory text.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [...productParts, { text: prompt }] },
    config: {
        responseMimeType: 'application/json',
        responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        }
    }
  });

  const jsonStr = response.text.trim();
  const parsed = JSON.parse(jsonStr);
  if (Array.isArray(parsed) && parsed.every(item => typeof item === 'string')) {
      return parsed;
  }
  throw new Error("Failed to parse shot suggestions from API response.");
};


// Generate ambiance/scene suggestions for a product
export const generateAmbianceSuggestions = async (productParts: GeminiPart[]): Promise<{ name: string; prompt: string; }[]> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `You are an expert creative director for fashion photoshoots. Analyze the provided product image(s).
Generate a list of 3 creative and visually appealing ambiance/scene suggestions that would complement this specific product.
For each suggestion, provide a short, catchy "name" (e.g., "Urban Rooftop") and a detailed "prompt" suitable for a text-to-image model.
Return your response as a JSON array of objects, where each object has a "name" and a "prompt" key. Example: [{"name": "Beach Sunset", "prompt": "On a sandy beach during a golden hour sunset, with gentle waves in the background."}].
Do not include any markdown formatting.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: { parts: [...productParts, { text: prompt }] },
    config: {
        responseMimeType: 'application/json',
        responseSchema: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    name: { type: Type.STRING },
                    prompt: { type: Type.STRING }
                },
                required: ['name', 'prompt']
            }
        }
    }
  });

  const jsonStr = response.text.trim();
  const parsed = JSON.parse(jsonStr);
  if (Array.isArray(parsed) && parsed.every(item => typeof item === 'object' && 'name' in item && 'prompt' in item)) {
      return parsed;
  }
  throw new Error("Failed to parse ambiance suggestions from API response.");
};


// Edit an image with an accessory or other modification
export const editImage = async (originalImagePart: GeminiPart, prompt: string): Promise<string> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
  
  const fullPrompt = `You are an expert photo editor. Edit the provided image based on the following instruction. Only change what is requested, keeping the rest of the image, including the model and product, identical. Instruction: ${prompt}`;
  
  return callImageGenerationApi([originalImagePart, { text: fullPrompt }]);
};

const LIGHTING_PROMPTS: { [key: string]: string } = {
  'dark_evening': "The lighting must be dark and evening-like, with soft, even studio light on the subject, accented by subtle white highlights. Avoid harsh shadows cast by the subject.",
  'dramatic_rim': 'The lighting should be dramatic, with strong rim lighting from one side to create a defined silhouette and a moody atmosphere. The front should be softly lit.',
  'bright_airy': 'The lighting should be bright, soft, and airy, creating a clean, high-key look with minimal shadows.',
  'moody_cinematic': 'The lighting should be moody and cinematic, using focused spotlights and deep shadows to create a high-contrast, artistic effect.',
};

const getBasePrompt = (options: GenerationOptions, hasModel: boolean): string => {
  const lightingText = LIGHTING_PROMPTS[options.lightingStyle] || LIGHTING_PROMPTS['dark_evening'];
  const sceneText = `The scene **must be exactly**: ${options.ambiancePrompt}. **Do not deviate from this scene description.** The overall mood of the image must match the scene.`;
  
  let base = '';
  if (options.category === 'clothes') {
      const { style, defaultModel, makeup, exclude } = CLOTHES_PROMPT_CONFIG;
      const modelDescription = hasModel ? '' : defaultModel;
      base = [style, modelDescription, makeup, exclude].filter(Boolean).join(' ');
  } else { // shoes
      base = 'Generate an ultra-realistic, stylish, cinematic, high-quality product photograph. Do not include any shopping bags, accessories, or sunglasses unless specifically part of the product. The product, scene, and lighting style must be kept consistent.';
  }

  return `${base} ${sceneText} ${lightingText} The final image must look like a high-resolution photograph taken with a professional camera.`;
}

const getGenerationPrompt = (basePrompt: string, shot: string, hasModelPart: boolean, useModelFromDesign: boolean): string => {
    if (hasModelPart) {
        return `Your task is to create a new photograph by combining a model reference with a product reference.
- The **first image** provided is the MODEL reference. You **must** use this person's exact face, hair, and body type for the new image.
- The **next image(s)** are the PRODUCT reference. You **must** use the clothing/outfit from these images.
- **CRITICAL**: The final generated person MUST look like the person in the MODEL image, NOT the person from the PRODUCT image. Ignore the person in the product image completely.

**Instructions for the new photograph:**
1.  **Pose & Composition**: The pose must be strictly and exactly as described here: "${shot}".
2.  **Overall Style**: The overall style, scene, and lighting of the new photograph must adhere to these details: ${basePrompt}.

This is a new photoshoot. Do not copy the pose or composition of any input images.`;
    } 
    
    if (useModelFromDesign) {
        return `Your task is to create a completely new photograph. DO NOT replicate or copy the input image(s).
INPUTS:
1. PRODUCT/MODEL image(s): These show both the clothing and the person to be featured.

INSTRUCTIONS:
1. Create a new image showing the person from the input image(s) wearing the product shown.
2. **CRITICAL**: You must exactly replicate the facial features, hair, and body type of the person. Do not change the person.
3. The pose and composition of the new photograph must be **strictly and exactly as described here**: "${shot}". This is a new pose, not the one from the original image.
4. The overall style, scene, and lighting of the new photograph must adhere to these details: ${basePrompt}.
This is a new photoshoot. The final image must not resemble the pose or composition of any input image.`;
    }

    // Else, generate a model from scratch
    return `The provided image(s) are the PRODUCT, shown from multiple angles. Your task is to create a completely new photograph featuring this product worn by a suitable model.
**CRITICAL: This is a new photoshoot. DO NOT copy the pose or composition of the input image(s).**
The new photograph must match the following details precisely.
${basePrompt}
A model should be generated to wear the product. The model's appearance should be consistent with the fashion style.
The pose and composition of the new photograph must be **strictly and exactly as described here**: ${shot}.`;
};

// Main function to generate the product images
export const generateProductImages = async (options: GenerationOptions, productParts: GeminiPart[], shots: string[], modelPart?: GeminiPart): Promise<string[]> => {
  if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
  
  const hasModel = !!modelPart || options.useModelFromDesign;
  const basePrompt = getBasePrompt(options, hasModel);
  const generationPromises: Promise<string>[] = [];

  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    const apiParts: (GeminiPart | { text: string })[] = [];
    if (modelPart) {
        apiParts.push(modelPart); // Model image first
    }
    apiParts.push(...productParts); // Then product image(s)
    
    const prompt = getGenerationPrompt(basePrompt, shot, !!modelPart, options.useModelFromDesign);

    apiParts.push({ text: prompt });
    generationPromises.push(callImageGenerationApi(apiParts));
  }

  return Promise.all(generationPromises);
};


// Regenerate a single image
export const regenerateImage = async (options: GenerationOptions, productParts: GeminiPart[], modelPart: GeminiPart | undefined, imageIndex: number, shots: string[]): Promise<string> => {
    if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
    const shot = shots[imageIndex] || "A standard product shot."; // Fallback shot
    
    const hasModel = !!modelPart || options.useModelFromDesign;
    const basePrompt = getBasePrompt(options, hasModel);
    const apiParts: (GeminiPart | { text: string })[] = [];
    if (modelPart) {
        apiParts.push(modelPart); // Model image first
    }
    apiParts.push(...productParts); // Then product image(s)

    const prompt = getGenerationPrompt(basePrompt, shot, !!modelPart, options.useModelFromDesign);
    
    apiParts.push({ text: prompt });
    return callImageGenerationApi(apiParts);
}