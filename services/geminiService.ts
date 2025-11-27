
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
const callImageGenerationApi = async (parts: (GeminiPart | { text: string })[], aspectRatio?: string): Promise<string> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
        const config: any = {
            responseModalities: [Modality.IMAGE],
        };

        if (aspectRatio) {
            config.imageConfig = {
                aspectRatio: aspectRatio,
            };
        }
        
        const response = await ai.models.generateContent({
          model: 'gemini-3-pro-image-preview',
          contents: { parts: parts },
          config: config,
        });

        // Check for safety blocks or other issues that result in no candidates
        if (!response.candidates || response.candidates.length === 0) {
            if (response.promptFeedback?.blockReason) {
                const reason = response.promptFeedback.blockReason.replace(/_/g, ' ').toLowerCase();
                throw new Error(`Request blocked due to safety concerns: ${reason}. Please modify your prompts or images.`);
            }
            console.error("API returned no candidates without a clear reason:", JSON.stringify(response, null, 2));
            throw new Error('The API returned no images. This may be due to a safety policy. Please try a different prompt or image.');
        }

        const candidate = response.candidates[0];

        // Check if generation finished for a reason other than 'STOP'
        if (candidate.finishReason && candidate.finishReason !== 'STOP') {
            // Prefer the specific message from the API if available
            if (candidate.finishMessage) {
                throw new Error(candidate.finishMessage);
            }

            // Otherwise, provide a clearer explanation based on the finish reason
            let reasonText = '';
            // FIX: Cast candidate.finishReason to string to handle potential new enum values from the API not present in the type definitions.
            switch (candidate.finishReason as string) {
                case 'SAFETY':
                    reasonText = 'Image generation was blocked for safety reasons.';
                    if (response.promptFeedback?.blockReason) {
                        const blockReason = response.promptFeedback.blockReason.replace(/_/g, ' ').toLowerCase();
                        reasonText += ` Specific reason: ${blockReason}.`;
                    }
                    reasonText += ' Please adjust your prompt or images.';
                    break;
                case 'RECITATION':
                    reasonText = 'Image generation was stopped to avoid reciting copyrighted material.';
                    break;
                // The 'IMAGE_OTHER' reason indicates a miscellaneous failure in image generation.
                // We handle it the same as 'OTHER' to provide a generic but user-friendly message.
                case 'IMAGE_OTHER':
                case 'OTHER':
                    reasonText = 'Image generation failed due to an unexpected issue. Please try again with a different prompt or image.';
                    break;
                default:
                    // For MAX_TOKENS or any other reason
                    reasonText = `Image generation stopped. Reason: ${candidate.finishReason.replace(/_/g, ' ').toLowerCase()}.`;
                    break;
            }
            throw new Error(reasonText);
        }

        const imagePart = candidate.content?.parts?.[0];
        if (imagePart?.inlineData?.data) {
          const mimeType = imagePart.inlineData.mimeType || 'image/png';
          return `data:${mimeType};base64,${imagePart.inlineData.data}`;
        }
        
        // If we get here, the response format is valid but doesn't contain image data as expected
        console.error("Invalid API response format received:", JSON.stringify(response, null, 2));
        throw new Error('Failed to generate image or API response format is invalid.');
    } catch(err) {
        console.error("Error calling Gemini API:", err);

        if (err instanceof Error) {
            // Re-throw with the original error message to show the full API response.
            // The logic to parse and shorten JSON error messages has been removed
            // to provide more detailed feedback to the user as requested.
            throw new Error(err.message);
        }
        
        // Fallback for non-Error objects being thrown
        throw new Error('An unknown error occurred during the API call.');
    }
};

export const CLOTHES_PROMPT_CONFIG = {
  style: "Ultra-realistic, highest possible photographic detail, indistinguishable from a genuine high-end fashion photograph (tactile skin texture, lifelike fabric depth, and fidelity). The outfit shown in the reference image must be used exactly as shown, with no alterations to clothing, fabrics, or styling.",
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

export const SHOES_PROMPT_CONFIG = {
  style: "Ultra-realistic, high-detail product photograph with a sharp focus on the shoe. Emphasize the materials, texture, and construction. The lighting should highlight the shoe's form and details. The shoe must be resting on a solid surface with realistic, deep contact shadows to ground the object.",
  exclude: "Exclude distracting background elements, props unless specified, and visible brand names or logos not part of the original shoe design.",
  steps: [
    "Three-quarter view of a single shoe resting naturally on the surface, angled slightly towards the camera.",
    "A pair of shoes, one standing upright and the other lying on its side to show the sole and profile.",
    "Direct side profile view of a single shoe.",
    "Close-up detail shot focusing on a unique feature like a buckle, stitching, or texture."
  ]
};

// Generates a preview image for a custom model based on a prompt
export const generateModelPreview = async (prompt: string): Promise<{ imageUrl: string; imagePart: GeminiPart }> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }

  const fullPrompt = `A full-body, ultra-realistic, stylish, cinematic, high-quality fashion portrait of a model. Model details: ${prompt}. The model should be standing in a neutral pose, looking directly at the camera. They are wearing simple, plain, form-fitting grey shorts and a tank top, which will be replaced later in the final image. The background is a professional studio with a plain off-white wall. The lighting is soft and even. The final image should look like a high-resolution photograph taken with a professional camera.`;

  const imageUrl = await callImageGenerationApi([{ text: fullPrompt }], '9:16');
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
  
  return response.text ?? "Product insights could not be generated at this time.";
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

  const jsonStr = response.text?.trim();
  if (!jsonStr) {
      console.error("API returned empty text for shot suggestions.", JSON.stringify(response, null, 2));
      throw new Error("The AI failed to generate shot suggestions because the response was empty.");
  }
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

  const jsonStr = response.text?.trim();
  if (!jsonStr) {
      console.error("API returned empty text for ambiance suggestions.", JSON.stringify(response, null, 2));
      throw new Error("The AI failed to generate ambiance suggestions because the response was empty.");
  }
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

export const getBasePrompt = (options: GenerationOptions, hasModel: boolean): string => {
  const lightingText = LIGHTING_PROMPTS[options.lightingStyle] || LIGHTING_PROMPTS['dark_evening'];
  const sceneText = `The scene **must be exactly**: ${options.ambiancePrompt}. **Do not deviate from this scene description.** The overall mood of the image must match the scene.`;
  const negativePrompt = "IMPORTANT: Avoid common AI artifacts. Ensure hands and feet are anatomically correct. Do not generate any text, logos, or watermarks on the image. The image should be free of blur unless it's a natural depth of field effect. No distorted or malformed features.";
  
  let base = '';
  if (options.category === 'clothes') {
      const { style, defaultModel, makeup, exclude } = CLOTHES_PROMPT_CONFIG;
      const modelDescription = hasModel ? '' : defaultModel;
      base = [style, modelDescription, makeup, exclude].filter(Boolean).join(' ');
  } else { // shoes
      const { style, exclude } = SHOES_PROMPT_CONFIG;
      base = [style, exclude].filter(Boolean).join(' ');

      negativePrompt += " Exclude floating objects, levitation, flying shoes, or shoes suspended in mid-air. The object must not look pasted on.";
  }

  return `${base} ${sceneText} ${lightingText} The final image must look like a high-resolution photograph taken with a professional camera. ${negativePrompt}`;
}

export const getGenerationPrompt = (basePrompt: string, shot: string, hasModelPart: boolean, useModelFromDesign: boolean): string => {
    if (hasModelPart) {
        return `You are a virtual photoshoot director. Your task is to generate a new image based on a model image and a product image.

**INPUTS:**
- The **first image** is the **MODEL**. It shows the person you must use.
- The **subsequent image(s)** are the **PRODUCT**. They show the outfit.

**CRITICAL INSTRUCTIONS:**
1.  **MODEL TRANSFER:** You MUST take the person from the MODEL image (including their face, hair, body, and all features) and place them in the new image.
2.  **OUTFIT TRANSFER:** You MUST dress this person in the complete outfit from the PRODUCT image.
3.  **IGNORE ORIGINAL PERSON:** The person wearing the clothes in the PRODUCT image is only a mannequin. You MUST completely IGNORE and REPLACE them with the person from the MODEL image. Do not blend their features.

**OUTPUT IMAGE SPECIFICATIONS:**
- **Pose:** The model must be in this specific pose: "${shot}".
- **Scene & Style:** The new image's environment, lighting, and photographic style must strictly adhere to the following description: ${basePrompt}.

This is a new photoshoot. Create a completely new, photorealistic image. Do not copy the pose, background, or lighting from the input images.`;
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
The pose and composition of the new photograph must be **strictly and exactly as described here**: "${shot}".`;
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
    generationPromises.push(callImageGenerationApi(apiParts, options.aspectRatio));
  }

  return Promise.all(generationPromises);
};


// Regenerate a single image
export const regenerateImage = async (options: GenerationOptions, productParts: GeminiPart[], modelPart: GeminiPart | undefined, imageIndex: number, shots: string[], customPrompt?: string): Promise<string> => {
    if (!process.env.API_KEY) throw new Error("API_KEY environment variable is not set.");
    
    const prompt = customPrompt || (() => {
        const shot = shots[imageIndex] || "A standard product shot."; // Fallback shot
        const hasModel = !!modelPart || options.useModelFromDesign;
        const basePrompt = getBasePrompt(options, hasModel);
        return getGenerationPrompt(basePrompt, shot, !!modelPart, options.useModelFromDesign);
    })();
    
    const apiParts: (GeminiPart | { text: string })[] = [];
    if (modelPart) {
        apiParts.push(modelPart); // Model image first
    }
    apiParts.push(...productParts); // Then product image(s)

    
    apiParts.push({ text: prompt });
    return callImageGenerationApi(apiParts, options.aspectRatio);
}
