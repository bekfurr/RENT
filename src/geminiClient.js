import { GoogleGenerativeAI } from '@google/generative-ai';

let geminiApiKey = import.meta.env?.VITE_GEMINI_API_KEY || localStorage.getItem('rent_car_gemini_key') || '';

export const updateGeminiApiKey = (key) => {
  localStorage.setItem('rent_car_gemini_key', key);
  geminiApiKey = key;
};

export const getGeminiApiKey = () => {
  return geminiApiKey;
};

// Helper to convert File object to a generative AI part
async function fileToGenerativePart(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      resolve({
        inlineData: {
          data: reader.result.split(',')[1],
          mimeType: file.type
        },
      });
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Sends a car image to Gemini to detect specifications and auto-fill details.
 */
export const analyzeCarImage = async (imageFile) => {
  if (!geminiApiKey) {
    throw new Error("Gemini API kaliti sozlanmagan! Sozlamalar bo'limidan kalitni kiriting.");
  }
  
  const genAI = new GoogleGenerativeAI(geminiApiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  
  const imagePart = await fileToGenerativePart(imageFile);
  const prompt = `You are a professional car specialist. Analyze this image of a vehicle. Search your knowledge to identify its specifications.
Return a valid JSON object representing the car's details. Return ONLY the JSON object, do not wrap it in markdown code fences or add introductory text.

JSON Schema:
{
  "make": "Car Brand (e.g. Chevrolet, Tesla, Mercedes-Benz, Hyundai)",
  "model": "Car Model (e.g. Equinox, Model 3, C-Class, Elantra)",
  "year": 2023, // integer
  "transmission": "Automatic" or "Manual",
  "fuel_type": "Petrol" or "Diesel" or "Electric" or "Hybrid",
  "seats": 5, // integer
  "price_per_day": 75, // recommended daily rental rate in USD (number)
  "specs": "Engine info, horsepower, key standard features, comfort description"
}`;

  try {
    const result = await model.generateContent([prompt, imagePart]);
    const responseText = result.response.text();
    // Clean potential markdown blocks
    const cleanJson = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Gemini image analysis failed:", error);
    throw error;
  }
};

/**
 * Analyzes the cars available in the DB against user input to suggest options.
 */
export const getCarRecommendations = async (carsList, userRequest) => {
  if (!geminiApiKey) {
    throw new Error("Gemini API kaliti sozlanmagan! Sozlamalar bo'limidan kalitni kiriting.");
  }

  const genAI = new GoogleGenerativeAI(geminiApiKey);
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

  const prompt = `You are a virtual AI Rental Assistant for our website. Your job is to analyze this list of available rental cars in our database:
${JSON.stringify(carsList, null, 2)}

The user has the following request: "${userRequest}"

Find the best matching cars from the list (up to 4 matches). If no cars are relevant, return an empty list of IDs but explain what was missing in the message.
You must return your answer in a valid JSON format. Return ONLY the JSON object. Do not use markdown code blocks or additional texts.
The explanation property must be in Uzbek language.

JSON Schema:
{
  "explanation": "Friendly, professional text response in Uzbek explaining which cars match their criteria and why, or offering help. (Write in clean Uzbek language).",
  "recommendedIds": ["id1", "id2"] // array of UUID strings matching the car.id in database
}`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleanJson = responseText.replace(/```json/gi, '').replace(/```/gi, '').trim();
    return JSON.parse(cleanJson);
  } catch (error) {
    console.error("Gemini recommendation search failed:", error);
    throw error;
  }
};
