import { z } from "zod";

export const languageCodeSchema = z
  .string()
  .trim()
  .min(2, "Language code must be at least 2 characters.")
  .max(15, "Language code must be at most 15 characters.")
  .regex(
    /^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$/,
    "Enter a valid ISO/BCP-47 language code (e.g., en, es, zh-CN, haw)."
  );

export const jsonUrlSchema = z
  .string()
  .trim()
  .url("Please enter a valid URL.")
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("http://"),
    "URL must start with http:// or https://."
  );

export const manualJsonSchema = z
  .string()
  .trim()
  .min(1, "Please upload or paste JSON first.")
  .max(5 * 1024 * 1024, "JSON input exceeds the 5MB limit.")
  .refine((val) => {
    try {
      JSON.parse(val);
      return true;
    } catch {
      return false;
    }
  }, "Invalid JSON syntax.");

export const fileUploadSchema = z.object({
  name: z.string().min(1, "File name is required."),
  size: z.number().max(5 * 1024 * 1024, "File size must be 5MB or less."),
  type: z.string(),
});

export const glossaryEntrySchema = z
  .object({
    sourceTerm: z.string().trim().min(1, "Source term is required.").max(120, "Source term is too long."),
    targetTerm: z.string().trim().max(120, "Target term is too long."),
    targetLang: z
      .string()
      .trim()
      .refine(
        (val) => val === "*" || languageCodeSchema.safeParse(val).success,
        "Target language must be '*' or a valid ISO code."
      ),
    doNotTranslate: z.boolean(),
  })
  .refine(
    (data) => data.doNotTranslate || data.targetTerm.length > 0,
    {
      message: "Preferred translation is required unless 'Do not translate' is checked.",
      path: ["targetTerm"],
    }
  );

export const translationSettingsSchema = z.object({
  tone: z.enum(["neutral", "formal", "informal"]),
  contextInstruction: z.string().max(300, "Context instructions must be under 300 characters."),
  preserveHtml: z.boolean(),
  preserveUrlsAndEmails: z.boolean(),
  preservePlaceholders: z.boolean(),
  protectedPatterns: z.string().max(500, "Protected patterns list is too long."),
  ignoredPaths: z.string().max(500, "Ignored paths list is too long."),
  concurrency: z.number().int().min(1, "Concurrency must be at least 1.").max(10, "Max concurrency is 10."),
  chunkSize: z.number().int().min(1).max(100),
});

export const memoryEntrySchema = z.object({
  sourceText: z.string().trim().min(1, "Source phrase cannot be empty."),
  translatedText: z.string().trim().min(1, "Translated phrase cannot be empty."),
  targetLang: languageCodeSchema,
});
