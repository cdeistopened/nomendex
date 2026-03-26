import { z } from "zod";

/**
 * A skill available in the remote registry (GitHub).
 */
export const StoreSkillSchema = z.object({
    name: z.string(),
    title: z.string(),
    description: z.string(),
    category: z.string(),
    /** Full SKILL.md content (fetched on demand in detail view) */
    content: z.string().optional(),
    /** Whether references/ directory exists alongside SKILL.md */
    hasReferences: z.boolean().default(false),
    /** GitHub path: "category/skill-name" */
    path: z.string(),
});

export type StoreSkill = z.infer<typeof StoreSkillSchema>;

/**
 * Category with its skills.
 */
export const StoreCategorySchema = z.object({
    id: z.string(),
    label: z.string(),
    count: z.number(),
});

export type StoreCategory = z.infer<typeof StoreCategorySchema>;

/**
 * Full registry index returned by /api/skill-store/index.
 */
export const StoreIndexSchema = z.object({
    skills: z.array(StoreSkillSchema),
    categories: z.array(StoreCategorySchema),
    lastFetched: z.string(),
});

export type StoreIndex = z.infer<typeof StoreIndexSchema>;

/**
 * Install result.
 */
export interface InstallResult {
    success: boolean;
    skillName: string;
    installedFiles: string[];
    error?: string;
}

/**
 * Category label mapping — human-readable names for GitHub directory names.
 */
export const CATEGORY_LABELS: Record<string, string> = {
    "business-strategy": "Business Strategy",
    "email-newsletter": "Email & Newsletter",
    "infrastructure": "Infrastructure",
    "plugin-meta": "Plugin Meta",
    "podcast-youtube": "Podcast & YouTube",
    "publishing-books": "Publishing & Books",
    "research-scraping": "Research & Scraping",
    "social-media": "Social Media",
    "video-production": "Video Production",
    "wiki-pipeline": "Wiki Pipeline",
    "writing-voice": "Writing & Voice",
};
