import { fetchStoreIndex, fetchSkillContent } from "@/features/skill-store/registry";
import { installSkill, uninstallSkill, getInstalledSkillNames } from "@/features/skill-store/installer";

export const skillStoreRoutes = {
    "/api/skill-store/index": {
        async GET() {
            try {
                const index = await fetchStoreIndex();
                return Response.json(index);
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                return Response.json({ error: message }, { status: 500 });
            }
        },
    },
    "/api/skill-store/refresh": {
        async POST() {
            try {
                const index = await fetchStoreIndex(true);
                return Response.json(index);
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                return Response.json({ error: message }, { status: 500 });
            }
        },
    },
    "/api/skill-store/skill-content": {
        async POST(req: Request) {
            const { path } = (await req.json()) as { path: string };
            try {
                const content = await fetchSkillContent(path);
                return Response.json({ content });
            } catch (err) {
                const message = err instanceof Error ? err.message : String(err);
                return Response.json({ error: message }, { status: 500 });
            }
        },
    },
    "/api/skill-store/install": {
        async POST(req: Request) {
            const { path, skillName } = (await req.json()) as { path: string; skillName: string };
            const result = await installSkill(path, skillName);
            return Response.json(result);
        },
    },
    "/api/skill-store/uninstall": {
        async POST(req: Request) {
            const { skillName } = (await req.json()) as { skillName: string };
            const result = await uninstallSkill(skillName);
            return Response.json(result);
        },
    },
    "/api/skill-store/installed": {
        async GET() {
            const names = await getInstalledSkillNames();
            return Response.json({ installed: names });
        },
    },
};
