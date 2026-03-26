import type { StoreIndex, InstallResult } from "@/features/skill-store/types";

export const skillStoreAPI = {
    /** Fetch the full skill store index (cached on backend). */
    getIndex: async (): Promise<StoreIndex> => {
        const resp = await fetch("/api/skill-store/index");
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        return resp.json();
    },

    /** Force-refresh the index from GitHub. */
    refresh: async (): Promise<StoreIndex> => {
        const resp = await fetch("/api/skill-store/refresh", { method: "POST" });
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        return resp.json();
    },

    /** Fetch full SKILL.md content for a skill. */
    getSkillContent: async (path: string): Promise<string> => {
        const resp = await fetch("/api/skill-store/skill-content", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path }),
        });
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        const data = await resp.json();
        return data.content;
    },

    /** Install a skill to the workspace. */
    install: async (path: string, skillName: string): Promise<InstallResult> => {
        const resp = await fetch("/api/skill-store/install", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ path, skillName }),
        });
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        return resp.json();
    },

    /** Uninstall a skill from the workspace. */
    uninstall: async (skillName: string): Promise<{ success: boolean; error?: string }> => {
        const resp = await fetch("/api/skill-store/uninstall", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ skillName }),
        });
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        return resp.json();
    },

    /** Get list of installed skill names. */
    getInstalled: async (): Promise<string[]> => {
        const resp = await fetch("/api/skill-store/installed");
        if (!resp.ok) throw new Error(`API error: ${resp.status}`);
        const data = await resp.json();
        return data.installed;
    },
};

export function useSkillStoreAPI() {
    return skillStoreAPI;
}
