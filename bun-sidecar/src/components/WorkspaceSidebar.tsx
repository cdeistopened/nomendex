import { useState, useEffect } from "react";
import { Settings, Bot, Zap, CheckSquare, FolderKanban, RefreshCw } from "lucide-react";
import { useWorkspaceContext } from "@/contexts/WorkspaceContext";
import { useRouting } from "@/hooks/useRouting";
import { useTheme } from "@/hooks/useTheme";
import { WorkspaceSwitcher } from "./WorkspaceSwitcher";
import { SidebarFileTree } from "./SidebarFileTree";
import { TITLE_BAR_HEIGHT } from "./Layout";

export function WorkspaceSidebar() {
    const { mainViewMode, setMainViewMode, setActiveTabId } = useWorkspaceContext();
    const { navigate, currentPath } = useRouting();
    const { currentTheme } = useTheme();
    const [appVersion, setAppVersion] = useState("...");

    useEffect(() => {
        fetch("/api/version")
            .then(res => res.json())
            .then(data => setAppVersion(data.version))
            .catch(() => setAppVersion("dev"));
    }, []);

    const handleViewModeClick = (mode: "notes" | "todos" | "projects") => {
        if (currentPath !== "/") {
            navigate("/");
        }
        setMainViewMode(mode);
        // Clear active tab so the main view shows (not a tab's content)
        setActiveTabId(null);
    };

    const handleNavigate = (path: string) => {
        navigate(path);
    };

    const SidebarButton = ({
        onClick,
        isActive,
        icon: Icon,
        label,
    }: {
        onClick: () => void;
        isActive?: boolean;
        icon: React.ComponentType<{ className?: string }>;
        label: string;
    }) => (
        <button
            onClick={onClick}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors text-sm"
            style={{
                color: currentTheme.styles.contentPrimary,
                backgroundColor: isActive ? currentTheme.styles.surfaceAccent : "transparent",
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = currentTheme.styles.surfaceAccent;
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = isActive ? currentTheme.styles.surfaceAccent : "transparent";
            }}
        >
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{label}</span>
        </button>
    );

    return (
        <div
            className="h-full flex flex-col overflow-hidden"
            style={{
                backgroundColor: currentTheme.styles.surfaceSecondary,
                borderRight: `1px solid ${currentTheme.styles.borderDefault}`,
            }}
        >
            {/* Header with Workspace Switcher - accounts for title bar */}
            <div
                className="shrink-0 px-2"
                style={{ paddingTop: TITLE_BAR_HEIGHT + 8 }}
            >
                <WorkspaceSwitcher />
            </div>

            {/* Main Content - File Tree */}
            <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                {/* Favorites Section - placeholder for Phase 3 */}
                {/* <div className="px-2 py-2">
                    <div className="text-xs font-medium mb-1 px-1" style={{ color: currentTheme.styles.contentSecondary }}>
                        Favorites
                    </div>
                </div> */}

                {/* Files Section - embedded file tree */}
                <div className="flex-1 overflow-hidden flex flex-col min-h-0 px-1">
                    <div
                        className="text-xs font-medium mb-1 px-2 pt-2 shrink-0"
                        style={{ color: currentTheme.styles.contentSecondary }}
                    >
                        Files
                    </div>
                    <SidebarFileTree />
                </div>
            </div>

            {/* View Mode Buttons with Separator */}
            <div className="shrink-0 px-2 pb-2">
                <div
                    className="border-t pt-2 mb-2"
                    style={{ borderColor: currentTheme.styles.borderDefault }}
                >
                    <SidebarButton
                        onClick={() => handleViewModeClick("todos")}
                        isActive={mainViewMode === "todos" && currentPath === "/"}
                        icon={CheckSquare}
                        label="Todos"
                    />
                    <SidebarButton
                        onClick={() => handleViewModeClick("projects")}
                        isActive={mainViewMode === "projects" && currentPath === "/"}
                        icon={FolderKanban}
                        label="Projects"
                    />
                </div>

                {/* Special Files Section with Separator */}
                <div
                    className="border-t pt-2 mb-2"
                    style={{ borderColor: currentTheme.styles.borderDefault }}
                >
                    <SidebarButton
                        onClick={() => handleNavigate("/agents")}
                        isActive={currentPath === "/agents"}
                        icon={Bot}
                        label="Agents"
                    />
                    <SidebarButton
                        onClick={() => handleNavigate("/skills")}
                        isActive={currentPath === "/skills"}
                        icon={Zap}
                        label="Skills"
                    />
                    {/* CLAUDE.md - placeholder for Phase 5 */}
                    {/* <SidebarButton
                        onClick={() => {}}
                        icon={FileCode}
                        label="CLAUDE.md"
                    /> */}
                </div>

                {/* Sync & Settings */}
                <SidebarButton
                    onClick={() => handleNavigate("/sync")}
                    isActive={currentPath === "/sync"}
                    icon={RefreshCw}
                    label="Sync"
                />
                <SidebarButton
                    onClick={() => handleNavigate("/settings")}
                    isActive={currentPath === "/settings"}
                    icon={Settings}
                    label="Settings"
                />

                {/* Version display */}
                <div
                    className="text-xs mt-2 px-1 opacity-50"
                    style={{ color: currentTheme.styles.contentSecondary }}
                >
                    v{appVersion}
                </div>
            </div>
        </div>
    );
}
