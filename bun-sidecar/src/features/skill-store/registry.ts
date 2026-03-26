import { StoreSkill, StoreCategory, StoreIndex, CATEGORY_LABELS } from "./types";

const REPO_OWNER = "cdeistopened";
const REPO_NAME = "skill-stack-skills";
const GITHUB_API = "https://api.github.com";

/** In-memory cache with TTL */
let cachedIndex: StoreIndex | null = null;
let cacheExpiry = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Parse YAML frontmatter from SKILL.md content.
 */
function parseFrontMatter(content: string): Record<string, string> {
    const match = content.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
    if (!match) return {};
    const result: Record<string, string> = {};
    for (const line of match[1].split("\n")) {
        const colonIdx = line.indexOf(":");
        if (colonIdx > 0) {
            const key = line.slice(0, colonIdx).trim();
            const val = line.slice(colonIdx + 1).trim();
            result[key] = val;
        }
    }
    return result;
}

/**
 * Fetch the skill store index from GitHub.
 * Lists categories (top-level dirs), then skills within each.
 */
export async function fetchStoreIndex(forceRefresh = false): Promise<StoreIndex> {
    if (!forceRefresh && cachedIndex && Date.now() < cacheExpiry) {
        return cachedIndex;
    }

    console.log("[SkillStore] Fetching registry from GitHub...");

    const headers: Record<string, string> = {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "nomendex-skill-store",
    };

    // Use GitHub token if available (higher rate limits)
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    // Step 1: List top-level directories (categories)
    const rootResp = await fetch(`${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/`, { headers });
    if (!rootResp.ok) {
        throw new Error(`GitHub API error: ${rootResp.status} ${rootResp.statusText}`);
    }

    const rootEntries = (await rootResp.json()) as Array<{ name: string; type: string }>;
    const categoryDirs = rootEntries.filter(
        (e) => e.type === "dir" && !e.name.startsWith(".") && e.name !== "plugin-meta"
    );

    const skills: StoreSkill[] = [];
    const categories: StoreCategory[] = [];

    // Step 2: For each category, list skill directories
    const categoryFetches = categoryDirs.map(async (cat) => {
        const catResp = await fetch(
            `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${cat.name}`,
            { headers }
        );
        if (!catResp.ok) return;

        const entries = (await catResp.json()) as Array<{ name: string; type: string }>;
        const skillDirs = entries.filter((e) => e.type === "dir" && !e.name.startsWith("."));

        let categoryCount = 0;

        // Step 3: For each skill, fetch SKILL.md to get metadata
        const skillFetches = skillDirs.map(async (skillDir) => {
            try {
                const skillMdResp = await fetch(
                    `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${cat.name}/${skillDir.name}/SKILL.md`,
                    { headers }
                );
                if (!skillMdResp.ok) return;

                const fileData = (await skillMdResp.json()) as { content: string; encoding: string };
                const content = Buffer.from(fileData.content, "base64").toString("utf-8");
                const fm = parseFrontMatter(content);

                // Check for references directory
                const dirResp = await fetch(
                    `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${cat.name}/${skillDir.name}`,
                    { headers }
                );
                let hasReferences = false;
                if (dirResp.ok) {
                    const dirEntries = (await dirResp.json()) as Array<{ name: string; type: string }>;
                    hasReferences = dirEntries.some((e) => e.name === "references" && e.type === "dir");
                }

                const skill: StoreSkill = {
                    name: fm.name || skillDir.name,
                    title: formatTitle(fm.name || skillDir.name),
                    description: fm.description || "",
                    category: cat.name,
                    hasReferences,
                    path: `${cat.name}/${skillDir.name}`,
                    content,
                };

                skills.push(skill);
                categoryCount++;
            } catch (err) {
                console.error(`[SkillStore] Failed to fetch ${cat.name}/${skillDir.name}:`, err);
            }
        });

        await Promise.all(skillFetches);

        categories.push({
            id: cat.name,
            label: CATEGORY_LABELS[cat.name] || formatTitle(cat.name),
            count: categoryCount,
        });
    });

    await Promise.all(categoryFetches);

    // Sort
    skills.sort((a, b) => a.name.localeCompare(b.name));
    categories.sort((a, b) => a.label.localeCompare(b.label));

    const index: StoreIndex = {
        skills,
        categories,
        lastFetched: new Date().toISOString(),
    };

    cachedIndex = index;
    cacheExpiry = Date.now() + CACHE_TTL_MS;

    console.log(`[SkillStore] Indexed ${skills.length} skills in ${categories.length} categories`);
    return index;
}

/**
 * Fetch full SKILL.md content for a specific skill.
 */
export async function fetchSkillContent(skillPath: string): Promise<string> {
    const headers: Record<string, string> = {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "nomendex-skill-store",
    };
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const resp = await fetch(
        `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${skillPath}/SKILL.md`,
        { headers }
    );
    if (!resp.ok) throw new Error(`Failed to fetch skill: ${resp.status}`);

    const data = (await resp.json()) as { content: string };
    return Buffer.from(data.content, "base64").toString("utf-8");
}

/**
 * Recursively fetch all files in a GitHub directory.
 * Returns array of { path, content } for each file.
 */
export async function fetchDirectoryRecursive(
    dirPath: string,
    headers: Record<string, string>
): Promise<Array<{ relativePath: string; content: string }>> {
    const resp = await fetch(
        `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${dirPath}`,
        { headers }
    );
    if (!resp.ok) return [];

    const entries = (await resp.json()) as Array<{
        name: string;
        type: string;
        path: string;
        content?: string;
        download_url?: string;
    }>;

    const files: Array<{ relativePath: string; content: string }> = [];

    for (const entry of entries) {
        if (entry.type === "file") {
            // Fetch file content
            const fileResp = await fetch(
                `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${entry.path}`,
                { headers }
            );
            if (fileResp.ok) {
                const fileData = (await fileResp.json()) as { content: string };
                files.push({
                    relativePath: entry.path.replace(`${dirPath}/`, ""),
                    content: Buffer.from(fileData.content, "base64").toString("utf-8"),
                });
            }
        } else if (entry.type === "dir") {
            const subFiles = await fetchDirectoryRecursive(entry.path, headers);
            files.push(...subFiles.map((f) => ({
                relativePath: `${entry.name}/${f.relativePath}`,
                content: f.content,
            })));
        }
    }

    return files;
}

function formatTitle(name: string): string {
    return name
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ");
}
