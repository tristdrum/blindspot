import Together from "together-ai";

const together = new Together({
  apiKey: import.meta.env.VITE_TOGETHER_API_KEY,
});

export interface FunPlaceholder {
  email: string;
  password: string;
  timestamp: number;
}

export interface FunPlaceholderArray {
  placeholders: FunPlaceholder[];
  lastGenerated: number;
}

export const generateFunPlaceholders = async (
  existingPlaceholders: FunPlaceholder[] = []
): Promise<FunPlaceholder | null> => {
  try {
    const response = await together.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are a witty, cheeky AI that creates hilarious email and password combinations for a feedback app called "blindspot" that helps people discover their blindspots through anonymous feedback.

Generate ONE random email and password combo that is:
- Hilariously funny and clever
- Relates to blindspots, feedback, self-awareness, or seeing yourself clearly
- Slightly edgy and cheeky (push boundaries but stay tasteful)
- Creative wordplay and puns encouraged
- Not actually offensive - just playfully provocative
- DIFFERENT from any previously generated ones
- Don't let them become too long
- don't use any swearing (e.g. don't say 'bs')

Examples of the vibe:
- "your.blindspot.is.showing@oops.com" / "cant-see-me123"
- "feedback.ninja@sneaky.truth" / "ouch-that-hurts"
- "reality.check.bounced@denied.lol" / "truth-serum-404"
- "self.awareness.exe@not.found" / "delusion-loading"
Short ones are fine too:
- oof@truth-hurts.com / "personalgrowth01"

${
  existingPlaceholders.length > 0
    ? `\n\nAVOID REPEATING THESE EXISTING COMBINATIONS:\n${existingPlaceholders
        .map((p) => `- "${p.email}" / "${p.password}"`)
        .join("\n")}\n\nMake sure your new combination is completely different!`
    : ""
}

Respond in this exact JSON format:
{
  "email": "the.hilarious.email@domain.com",
  "password": "funny-password123"
}

Be creative, be funny, be a little naughty! Make people chuckle while staying classy.`,
        },
        {
          role: "user",
          content:
            "Generate a hilarious email and password combo for the blindspot feedback app!",
        },
      ],
      model: "meta-llama/Llama-3.3-70B-Instruct-Turbo-Free",
      max_tokens: 150,
      temperature: 0.9, // High creativity
    });

    const aiResponse = response.choices[0]?.message?.content?.trim();
    if (!aiResponse) {
      return null;
    }

    // Parse the JSON response
    const result = JSON.parse(aiResponse);

    return {
      email: result.email || "your.blindspot@showing.com",
      password: result.password || "cant-see-me123",
      timestamp: Date.now(),
    };
  } catch (error) {
    console.error("Failed to generate fun placeholders:", error);
    return null;
  }
};

// Seed data to initialize the array
const SEED_PLACEHOLDERS: FunPlaceholder[] = [
  {
    email: "mirror.mirror.on.the.wall@truthhurts.io",
    password: "denial.is.my.superpower123",
    timestamp: 0,
  },
];

// localStorage utilities
const STORAGE_KEY = "blindspot_fun_placeholders_array";

export const saveFunPlaceholderArray = (
  placeholderArray: FunPlaceholderArray
): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(placeholderArray));
  } catch (error) {
    console.error("Failed to save fun placeholder array:", error);
  }
};

export const getStoredPlaceholderArray = (): FunPlaceholderArray => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      // Return seed data if nothing stored
      return {
        placeholders: SEED_PLACEHOLDERS,
        lastGenerated: 0,
      };
    }

    const placeholderArray = JSON.parse(stored) as FunPlaceholderArray;

    // Ensure we have at least the seed data
    if (
      !placeholderArray.placeholders ||
      placeholderArray.placeholders.length === 0
    ) {
      return {
        placeholders: SEED_PLACEHOLDERS,
        lastGenerated: 0,
      };
    }

    return placeholderArray;
  } catch (error) {
    console.error("Failed to get stored placeholder array:", error);
    // Return seed data on error
    return {
      placeholders: SEED_PLACEHOLDERS,
      lastGenerated: 0,
    };
  }
};

export const addNewPlaceholder = async (): Promise<void> => {
  try {
    const currentArray = getStoredPlaceholderArray();
    const newPlaceholder = await generateFunPlaceholders(
      currentArray.placeholders
    );

    if (newPlaceholder) {
      const updatedArray: FunPlaceholderArray = {
        placeholders: [...currentArray.placeholders, newPlaceholder],
        lastGenerated: Date.now(),
      };
      saveFunPlaceholderArray(updatedArray);
    }
  } catch (error) {
    console.error("Failed to add new placeholder:", error);
  }
};

export const getRandomPlaceholder = (): FunPlaceholder => {
  const placeholderArray = getStoredPlaceholderArray();
  const randomIndex = Math.floor(
    Math.random() * placeholderArray.placeholders.length
  );
  return placeholderArray.placeholders[randomIndex];
};

export const clearStoredPlaceholders = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error("Failed to clear stored placeholders:", error);
  }
};

// Legacy support functions
export const getStoredPlaceholders = (): FunPlaceholder | null => {
  // Return a random placeholder for backward compatibility
  return getRandomPlaceholder();
};

export const saveFunPlaceholders = (placeholder: FunPlaceholder): void => {
  // For backward compatibility, convert single placeholder to array format
  const currentArray = getStoredPlaceholderArray();
  const updatedArray: FunPlaceholderArray = {
    placeholders: [...currentArray.placeholders, placeholder],
    lastGenerated: Date.now(),
  };
  saveFunPlaceholderArray(updatedArray);
};

// Default boring placeholders
export const DEFAULT_PLACEHOLDERS: FunPlaceholder = {
  email: "john.doe@example.com",
  password: "password",
  timestamp: 0,
};
