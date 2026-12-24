import { z } from "zod";

// Mock schema for items, used in controllers to validate the request params/body
export const itemIdParamSchema = z.object({
  id: z.string().min(1, "Item ID is required"),
});

export const createItemSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
});

// Automatically derives a TypeScript type from the Zod schema, for intelisense
export type CreateItemInput = z.infer<typeof createItemSchema>;
