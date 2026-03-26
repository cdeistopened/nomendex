import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { useTheme } from "@/hooks/useTheme";
import { useSkillStoreAPI } from "@/hooks/useSkillStoreAPI";
import type { StoreSkill, StoreCategory } from "@/features/skill-store/types";
import { CATEGORY_LABELS } from "@/features/skill-store/types";
import {
    Search,
    Download,
    Trash2,
    RefreshCw,
    Package,
    CheckCircle,
    Loader2,
    ChevronRight,
    ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";

function SkillStoreContent() {
    const { currentTheme } = useTheme();
    const api = useSkillStoreAPI();

    const [skills, setSkills] = useState<StoreSkill[]>([]);
    const [categories, setCategories] = useState<StoreCategory[]>([]);
    const [installedNames, setInstalledNames] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [activeCategory, setActiveCategory] = useState<string | null>(null);
    const [installingSkills, setInstallingSkills] = useState<Set<string>>(new Set());

    // Detail view
    const [selectedSkill, setSelectedSkill] = useState<StoreSkill | null>(null);
    const [skillContent, setSkillContent] = useState<string>("");
    const [isLoadingContent, setIsLoadingContent] = useState(false);

    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function loadData() {
        setIsLoading(true);
        try {
            const [index, installed] = await Promise.all([
                api.getIndex(),
                api.getInstalled(),
            ]);
            setSkills(index.skills);
            setCategories(index.categories);
            setInstalledNames(new Set(installed));
        } catch (err) {
            console.error("Failed to load skill store:", err);
            toast.error("Failed to load skill store. Check your internet connection.");
        } finally {
            setIsLoading(false);
        }
    }

    async function handleRefresh() {
        setIsRefreshing(true);
        try {
            const [index, installed] = await Promise.all([
                api.refresh(),
                api.getInstalled(),
            ]);
            setSkills(index.skills);
            setCategories(index.categories);
            setInstalledNames(new Set(installed));
            toast.success(`Loaded ${index.skills.length} skills`);
        } catch (err) {
            console.error("Refresh failed:", err);
            toast.error("Failed to refresh skill store");
        } finally {
            setIsRefreshing(false);
        }
    }

    async function handleInstall(skill: StoreSkill) {
        setInstallingSkills((prev) => new Set(prev).add(skill.name));
        try {
            const result = await api.install(skill.path, skill.name);
            if (result.success) {
                setInstalledNames((prev) => new Set(prev).add(skill.name));
                toast.success(`Installed ${skill.title} (${result.installedFiles.length} files)`);
            } else {
                toast.error(`Install failed: ${result.error}`);
            }
        } catch (err) {
            console.error("Install failed:", err);
            toast.error("Install failed");
        } finally {
            setInstallingSkills((prev) => {
                const next = new Set(prev);
                next.delete(skill.name);
                return next;
            });
        }
    }

    async function handleUninstall(skillName: string) {
        try {
            const result = await api.uninstall(skillName);
            if (result.success) {
                setInstalledNames((prev) => {
                    const next = new Set(prev);
                    next.delete(skillName);
                    return next;
                });
                toast.success(`Uninstalled ${skillName}`);
            } else {
                toast.error(`Uninstall failed: ${result.error}`);
            }
        } catch (err) {
            console.error("Uninstall failed:", err);
            toast.error("Uninstall failed");
        }
    }

    async function openSkillDetail(skill: StoreSkill) {
        setSelectedSkill(skill);
        if (skill.content) {
            setSkillContent(skill.content);
            return;
        }
        setIsLoadingContent(true);
        try {
            const content = await api.getSkillContent(skill.path);
            setSkillContent(content);
        } catch {
            setSkillContent("Failed to load skill content.");
        } finally {
            setIsLoadingContent(false);
        }
    }

    // Filter skills
    const filteredSkills = useMemo(() => {
        let result = skills;
        if (activeCategory) {
            result = result.filter((s) => s.category === activeCategory);
        }
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            result = result.filter(
                (s) =>
                    s.name.toLowerCase().includes(q) ||
                    s.title.toLowerCase().includes(q) ||
                    s.description.toLowerCase().includes(q)
            );
        }
        return result;
    }, [skills, activeCategory, searchQuery]);

    const installedCount = filteredSkills.filter((s) => installedNames.has(s.name)).length;

    if (isLoading) {
        return (
            <div
                className="flex h-full items-center justify-center"
                style={{ backgroundColor: currentTheme.styles.surfacePrimary }}
            >
                <div className="flex items-center gap-2">
                    <Loader2
                        className="h-5 w-5 animate-spin"
                        style={{ color: currentTheme.styles.contentSecondary }}
                    />
                    <p style={{ color: currentTheme.styles.contentSecondary }}>
                        Loading skill store...
                    </p>
                </div>
            </div>
        );
    }

    // Strip frontmatter for display
    function stripFrontMatter(content: string): string {
        return content.replace(/^---\s*\n[\s\S]*?\n---\s*\n?/, "").trim();
    }

    return (
        <div
            className="h-full overflow-y-auto"
            style={{
                backgroundColor: currentTheme.styles.surfacePrimary,
                color: currentTheme.styles.contentPrimary,
            }}
        >
            {/* Header */}
            <div className="sticky top-0 z-10 p-6 pb-4" style={{ backgroundColor: currentTheme.styles.surfacePrimary }}>
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1
                            className="text-2xl font-bold"
                            style={{ color: currentTheme.styles.contentPrimary }}
                        >
                            Skill Store
                        </h1>
                        <p style={{ color: currentTheme.styles.contentSecondary }}>
                            {skills.length} skills available &middot; {installedNames.size} installed
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                    >
                        <RefreshCw
                            className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
                        />
                        Refresh
                    </Button>
                </div>

                {/* Search + filter */}
                <div className="flex gap-3">
                    <div className="relative flex-1">
                        <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4"
                            style={{ color: currentTheme.styles.contentSecondary }}
                        />
                        <Input
                            placeholder="Search skills..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-9"
                        />
                    </div>
                </div>

                {/* Category pills */}
                <div className="flex flex-wrap gap-2 mt-3">
                    <button
                        onClick={() => setActiveCategory(null)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                            !activeCategory ? "ring-1" : ""
                        }`}
                        style={{
                            backgroundColor: !activeCategory
                                ? currentTheme.styles.surfaceAccent
                                : currentTheme.styles.surfaceMuted,
                            color: !activeCategory
                                ? currentTheme.styles.contentAccent
                                : currentTheme.styles.contentSecondary,
                        }}
                    >
                        All ({skills.length})
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() =>
                                setActiveCategory(activeCategory === cat.id ? null : cat.id)
                            }
                            className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                                activeCategory === cat.id ? "ring-1" : ""
                            }`}
                            style={{
                                backgroundColor:
                                    activeCategory === cat.id
                                        ? currentTheme.styles.surfaceAccent
                                        : currentTheme.styles.surfaceMuted,
                                color:
                                    activeCategory === cat.id
                                        ? currentTheme.styles.contentAccent
                                        : currentTheme.styles.contentSecondary,
                            }}
                        >
                            {cat.label} ({cat.count})
                        </button>
                    ))}
                </div>

                <Separator className="mt-4" />
            </div>

            {/* Results info */}
            <div className="px-6 pb-2">
                <p className="text-xs" style={{ color: currentTheme.styles.contentSecondary }}>
                    Showing {filteredSkills.length} skill{filteredSkills.length !== 1 ? "s" : ""}
                    {activeCategory && ` in ${CATEGORY_LABELS[activeCategory] || activeCategory}`}
                    {installedCount > 0 && ` (${installedCount} installed)`}
                </p>
            </div>

            {/* Skill grid */}
            <div className="px-6 pb-6 grid gap-3">
                {filteredSkills.map((skill) => {
                    const isInstalled = installedNames.has(skill.name);
                    const isInstalling = installingSkills.has(skill.name);

                    return (
                        <Card
                            key={skill.path}
                            className="cursor-pointer transition-colors hover:shadow-sm"
                            onClick={() => openSkillDetail(skill)}
                            style={{
                                borderColor: isInstalled
                                    ? `${currentTheme.styles.contentAccent}40`
                                    : undefined,
                            }}
                        >
                            <CardHeader className="pb-2">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <div
                                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                                            style={{
                                                backgroundColor:
                                                    currentTheme.styles.surfaceSecondary,
                                            }}
                                        >
                                            <Package
                                                className="h-4 w-4"
                                                style={{
                                                    color: isInstalled
                                                        ? currentTheme.styles.contentAccent
                                                        : currentTheme.styles.contentSecondary,
                                                }}
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <CardTitle className="text-sm flex items-center gap-2">
                                                <span className="truncate">{skill.title}</span>
                                                {isInstalled && (
                                                    <CheckCircle
                                                        className="h-3.5 w-3.5 shrink-0"
                                                        style={{
                                                            color: currentTheme.styles
                                                                .contentAccent,
                                                        }}
                                                    />
                                                )}
                                            </CardTitle>
                                            <CardDescription className="text-xs line-clamp-2">
                                                {skill.description || "No description"}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    <div
                                        className="flex items-center gap-1 shrink-0 ml-2"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {isInstalled ? (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => handleUninstall(skill.name)}
                                                className="h-7 px-2 text-xs"
                                            >
                                                <Trash2 className="h-3 w-3 mr-1" />
                                                Remove
                                            </Button>
                                        ) : (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleInstall(skill)}
                                                disabled={isInstalling}
                                                className="h-7 px-2 text-xs"
                                            >
                                                {isInstalling ? (
                                                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                                ) : (
                                                    <Download className="h-3 w-3 mr-1" />
                                                )}
                                                Install
                                            </Button>
                                        )}
                                        <ChevronRight
                                            className="h-4 w-4"
                                            style={{
                                                color: currentTheme.styles.contentSecondary,
                                            }}
                                        />
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="pt-0 pb-3">
                                <div className="flex gap-2">
                                    <Badge
                                        variant="secondary"
                                        className="text-[10px] px-1.5 py-0"
                                    >
                                        {CATEGORY_LABELS[skill.category] || skill.category}
                                    </Badge>
                                    {skill.hasReferences && (
                                        <Badge
                                            variant="outline"
                                            className="text-[10px] px-1.5 py-0"
                                        >
                                            + references
                                        </Badge>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}

                {filteredSkills.length === 0 && (
                    <div
                        className="text-center py-12"
                        style={{ color: currentTheme.styles.contentSecondary }}
                    >
                        <Package className="h-12 w-12 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">No skills match your search.</p>
                    </div>
                )}
            </div>

            {/* Skill detail dialog */}
            <Dialog
                open={!!selectedSkill}
                onOpenChange={() => {
                    setSelectedSkill(null);
                    setSkillContent("");
                }}
            >
                <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                    {selectedSkill && (
                        <>
                            <DialogHeader>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => {
                                            setSelectedSkill(null);
                                            setSkillContent("");
                                        }}
                                        className="p-1 rounded hover:bg-muted"
                                    >
                                        <ArrowLeft className="h-4 w-4" />
                                    </button>
                                    <div>
                                        <DialogTitle className="flex items-center gap-2">
                                            {selectedSkill.title}
                                            {installedNames.has(selectedSkill.name) && (
                                                <Badge
                                                    variant="secondary"
                                                    className="text-[10px]"
                                                >
                                                    Installed
                                                </Badge>
                                            )}
                                        </DialogTitle>
                                        <DialogDescription>
                                            {selectedSkill.description}
                                        </DialogDescription>
                                    </div>
                                </div>
                            </DialogHeader>

                            <div className="flex gap-2 my-2">
                                <Badge variant="secondary">
                                    {CATEGORY_LABELS[selectedSkill.category] ||
                                        selectedSkill.category}
                                </Badge>
                                {selectedSkill.hasReferences && (
                                    <Badge variant="outline">Includes references</Badge>
                                )}
                                <Badge variant="outline">{selectedSkill.name}</Badge>
                            </div>

                            <Separator />

                            {/* Install / remove button */}
                            <div className="flex gap-2">
                                {installedNames.has(selectedSkill.name) ? (
                                    <Button
                                        variant="outline"
                                        onClick={() =>
                                            handleUninstall(selectedSkill.name)
                                        }
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Remove from workspace
                                    </Button>
                                ) : (
                                    <Button
                                        onClick={() => handleInstall(selectedSkill)}
                                        disabled={installingSkills.has(
                                            selectedSkill.name
                                        )}
                                    >
                                        {installingSkills.has(selectedSkill.name) ? (
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <Download className="mr-2 h-4 w-4" />
                                        )}
                                        Install to workspace
                                    </Button>
                                )}
                            </div>

                            <Separator />

                            {/* SKILL.md content */}
                            {isLoadingContent ? (
                                <div className="flex items-center gap-2 py-8 justify-center">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span
                                        className="text-sm"
                                        style={{
                                            color: currentTheme.styles.contentSecondary,
                                        }}
                                    >
                                        Loading skill documentation...
                                    </span>
                                </div>
                            ) : (
                                <div className="prose prose-sm dark:prose-invert max-w-none">
                                    <pre
                                        className="whitespace-pre-wrap text-xs font-mono p-4 rounded-lg overflow-x-auto"
                                        style={{
                                            backgroundColor:
                                                currentTheme.styles.surfaceMuted,
                                            color: currentTheme.styles.contentPrimary,
                                        }}
                                    >
                                        {stripFrontMatter(skillContent)}
                                    </pre>
                                </div>
                            )}
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

export function SkillStorePage() {
    return (
        <SidebarProvider>
            <div className="flex h-screen w-full overflow-hidden">
                <WorkspaceSidebar />
                <SidebarInset className="flex-1 overflow-hidden">
                    <SkillStoreContent />
                </SidebarInset>
            </div>
        </SidebarProvider>
    );
}
