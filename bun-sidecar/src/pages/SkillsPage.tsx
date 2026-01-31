import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { useTheme } from "@/hooks/useTheme";
import { Zap, FileText, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Skill {
    name: string;
    title: string;
    preview: string;
}

function SkillsContent() {
    const { currentTheme } = useTheme();
    const [skills, setSkills] = useState<Skill[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadSkills();
    }, []);

    async function loadSkills() {
        setIsLoading(true);
        try {
            const response = await fetch("/api/skills/list", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({}),
            });
            const result = await response.json();
            if (result.success) {
                setSkills(result.data || []);
            }
        } catch (error) {
            console.error("Failed to load skills:", error);
        } finally {
            setIsLoading(false);
        }
    }

    if (isLoading) {
        return (
            <div
                className="flex h-full items-center justify-center"
                style={{ backgroundColor: currentTheme.styles.surfacePrimary }}
            >
                <p style={{ color: currentTheme.styles.contentSecondary }}>Loading skills...</p>
            </div>
        );
    }

    return (
        <div
            className="h-full overflow-y-auto p-6 space-y-6"
            style={{
                backgroundColor: currentTheme.styles.surfacePrimary,
                color: currentTheme.styles.contentPrimary,
            }}
        >
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: currentTheme.styles.contentPrimary }}>
                        Skills
                    </h1>
                    <p style={{ color: currentTheme.styles.contentSecondary }}>
                        Custom skills stored in your workspace's .claude/skills folder.
                    </p>
                </div>
                <Button
                    variant="outline"
                    onClick={() => {
                        // Open skills folder in Finder (macOS)
                        fetch("/api/workspace/paths", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({}),
                        })
                            .then(res => res.json())
                            .then(data => {
                                if (data.success && data.data?.skills) {
                                    // Use native app to open folder
                                    const webkit = window.webkit as { messageHandlers?: { openInFinder?: { postMessage: (msg: { path: string }) => void } } } | undefined;
                                    webkit?.messageHandlers?.openInFinder?.postMessage({ path: data.data.skills });
                                }
                            });
                    }}
                >
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Open Folder
                </Button>
            </div>

            <Separator />

            {skills.length === 0 ? (
                <div className="text-center py-12">
                    <Zap
                        className="h-12 w-12 mx-auto mb-4"
                        style={{ color: currentTheme.styles.contentTertiary }}
                    />
                    <h3
                        className="text-lg font-medium mb-2"
                        style={{ color: currentTheme.styles.contentPrimary }}
                    >
                        No skills found
                    </h3>
                    <p
                        className="max-w-md mx-auto"
                        style={{ color: currentTheme.styles.contentSecondary }}
                    >
                        Skills are stored in your workspace's .claude/skills folder.
                        Each skill is a folder containing a SKILL.md file with instructions.
                    </p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {skills.map((skill) => (
                        <Card key={skill.name}>
                            <CardHeader className="pb-3">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div
                                            className="flex h-10 w-10 items-center justify-center rounded-lg"
                                            style={{ backgroundColor: currentTheme.styles.surfaceSecondary }}
                                        >
                                            <Zap className="h-5 w-5" style={{ color: currentTheme.styles.contentAccent }} />
                                        </div>
                                        <div>
                                            <CardTitle>{skill.title}</CardTitle>
                                            <CardDescription className="font-mono text-xs">
                                                /{skill.name}
                                            </CardDescription>
                                        </div>
                                    </div>
                                </div>
                            </CardHeader>
                            {skill.preview && (
                                <CardContent>
                                    <div className="flex items-start gap-2">
                                        <FileText
                                            className="h-4 w-4 mt-0.5 shrink-0"
                                            style={{ color: currentTheme.styles.contentSecondary }}
                                        />
                                        <p
                                            className="text-sm"
                                            style={{ color: currentTheme.styles.contentSecondary }}
                                        >
                                            {skill.preview}
                                        </p>
                                    </div>
                                </CardContent>
                            )}
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}

export function SkillsPage() {
    return (
        <SidebarProvider>
            <div className="flex h-screen w-full overflow-hidden">
                <WorkspaceSidebar />
                <SidebarInset className="flex-1 overflow-hidden">
                    <SkillsContent />
                </SidebarInset>
            </div>
        </SidebarProvider>
    );
}
