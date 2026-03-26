import { getSkillsPath, hasActiveWorkspace } from "@/storage/root-path";
import { fetchDirectoryRecursive } from "./registry";
import { InstallResult } from "./types";
import path from "path";
import { mkdir, rm, readdir, stat } from "node:fs/promises";

const REPO_OWNER = "cdeistopened";
const REPO_NAME = "skill-stack-skills";
const GITHUB_API = "https://api.github.com";

function getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "nomendex-skill-store",
    };
    const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }
    return headers;
}

/**
 * Install a skill from the registry to the workspace's .claude/skills/ directory.
 * Downloads SKILL.md and references/ directory.
 */
export async function installSkill(skillPath: string, skillName: string): Promise<InstallResult> {
    if (!hasActiveWorkspace()) {
        return { success: false, skillName, installedFiles: [], error: "No active workspace" };
    }

    const skillsDir = getSkillsPath();
    const targetDir = path.join(skillsDir, skillName);
    const installedFiles: string[] = [];

    try {
        // Ensure .claude/skills/ exists
        await mkdir(skillsDir, { recursive: true });

        // Create skill directory
        await mkdir(targetDir, { recursive: true });

        const headers = getHeaders();

        // Fetch SKILL.md
        const skillMdResp = await fetch(
            `${GITHUB_API}/repos/${REPO_OWNER}/${REPO_NAME}/contents/${skillPath}/SKILL.md`,
            { headers }
        );
        if (!skillMdResp.ok) {
            throw new Error(`Failed to fetch SKILL.md: ${skillMdResp.status}`);
        }
        const skillMdData = (await skillMdResp.json()) as { content: string };
        const skillMdContent = Buffer.from(skillMdData.content, "base64").toString("utf-8");
        await Bun.write(path.join(targetDir, "SKILL.md"), skillMdContent);
        installedFiles.push("SKILL.md");

        // Fetch references/ if it exists
        const refsPath = `${skillPath}/references`;
        const refFiles = await fetchDirectoryRecursive(refsPath, headers);
        if (refFiles.length > 0) {
            const refsDir = path.join(targetDir, "references");
            await mkdir(refsDir, { recursive: true });
            for (const file of refFiles) {
                const filePath = path.join(refsDir, file.relativePath);
                await mkdir(path.dirname(filePath), { recursive: true });
                await Bun.write(filePath, file.content);
                installedFiles.push(`references/${file.relativePath}`);
            }
        }

        console.log(`[SkillStore] Installed ${skillName}: ${installedFiles.length} files`);
        return { success: true, skillName, installedFiles };
    } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        console.error(`[SkillStore] Install failed for ${skillName}:`, error);
        return { success: false, skillName, installedFiles, error };
    }
}

/**
 * Uninstall a skill by removing its directory from .claude/skills/.
 */
export async function uninstallSkill(skillName: string): Promise<{ success: boolean; error?: string }> {
    if (!hasActiveWorkspace()) {
        return { success: false, error: "No active workspace" };
    }

    const skillsDir = getSkillsPath();
    const targetDir = path.join(skillsDir, skillName);

    try {
        const dirStat = await stat(targetDir);
        if (!dirStat.isDirectory()) {
            return { success: false, error: "Skill not found" };
        }

        await rm(targetDir, { recursive: true });
        console.log(`[SkillStore] Uninstalled ${skillName}`);
        return { success: true };
    } catch {
        return { success: false, error: "Skill directory not found" };
    }
}

/**
 * Get list of installed skill names (directory names under .claude/skills/).
 */
export async function getInstalledSkillNames(): Promise<string[]> {
    if (!hasActiveWorkspace()) return [];

    const skillsDir = getSkillsPath();
    try {
        const entries = await readdir(skillsDir);
        const dirs: string[] = [];
        for (const entry of entries) {
            if (entry.startsWith(".")) continue;
            const entryStat = await stat(path.join(skillsDir, entry));
            if (entryStat.isDirectory()) {
                dirs.push(entry);
            }
        }
        return dirs;
    } catch {
        return [];
    }
}
