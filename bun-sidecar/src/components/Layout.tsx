import { SidebarProvider } from "./ui/sidebar";
import { WorkspaceSidebar } from "./WorkspaceSidebar";
import { Workspace } from "./Workspace";
import { ChatPanel } from "./ChatPanel";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from "./ui/context-menu";
import { useTheme } from "@/hooks/useTheme";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "./ui/resizable";
import { useWorkspaceContext } from "@/contexts/WorkspaceContext";
import { useCallback, useRef, useState } from "react";
import { MessageCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui/button";

// Title bar height for macOS custom title bar (traffic lights area)
export const TITLE_BAR_HEIGHT = 28;
// Inset from left edge for traffic lights (close/minimize/maximize buttons)
export const TRAFFIC_LIGHTS_WIDTH = 78;

// Sidebar size constraints (percentages)
const SIDEBAR_MIN_SIZE = 12; // ~150px at 1280px width
const SIDEBAR_MAX_SIZE = 30; // ~380px at 1280px width
const SIDEBAR_DEFAULT_SIZE = 18; // ~230px at 1280px width

export function Layout() {
    const { currentTheme } = useTheme();
    const { sidebarConfig, setSidebarConfig, toggleSidebarCollapsed, chatPanelOpen, setChatPanelOpen } = useWorkspaceContext();
    const containerRef = useRef<HTMLDivElement>(null);
    const [resizeHandleHovered, setResizeHandleHovered] = useState(false);
    const sidebarCollapsed = sidebarConfig.collapsed;

    // Convert stored pixel width to percentage for ResizablePanel
    const getDefaultSidebarSize = useCallback(() => {
        if (!containerRef.current) return SIDEBAR_DEFAULT_SIZE;
        const containerWidth = containerRef.current.offsetWidth || 1280;
        const percentage = (sidebarConfig.width / containerWidth) * 100;
        return Math.min(Math.max(percentage, SIDEBAR_MIN_SIZE), SIDEBAR_MAX_SIZE);
    }, [sidebarConfig.width]);

    // Handle resize - convert percentage back to pixels for storage
    const handleSidebarResize = useCallback((sizes: number[]) => {
        if (!containerRef.current || sizes.length === 0) return;
        const containerWidth = containerRef.current.offsetWidth || 1280;
        const sidebarPercentage = sizes[0];
        const newWidth = Math.round((sidebarPercentage / 100) * containerWidth);
        // Only update if significantly different to avoid excessive saves
        if (Math.abs(newWidth - sidebarConfig.width) > 10) {
            setSidebarConfig({ width: newWidth });
        }
    }, [sidebarConfig.width, setSidebarConfig]);

    return (
        <SidebarProvider>
            <ContextMenu>
                <ContextMenuTrigger asChild>
                    <div className="flex flex-col h-screen w-full overflow-hidden">
                        {/* Unified title bar spanning full width */}
                        <div
                            className="shrink-0 w-full"
                            style={{
                                height: TITLE_BAR_HEIGHT,
                                backgroundColor: currentTheme.styles.surfaceSecondary,
                                borderBottom: `1px solid ${currentTheme.styles.borderDefault}`,
                            }}
                        />
                        {/* Main content area below title bar */}
                        <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden relative">
                            {/* Collapsed sidebar expand strip */}
                            {sidebarCollapsed && (
                                <div
                                    className="h-full flex flex-col items-center pt-2 cursor-pointer group shrink-0"
                                    style={{
                                        width: 24,
                                        backgroundColor: currentTheme.styles.surfaceSecondary,
                                        borderRight: `1px solid ${currentTheme.styles.borderDefault}`,
                                    }}
                                    onClick={toggleSidebarCollapsed}
                                    title="Expand sidebar"
                                >
                                    <ChevronRight
                                        className="h-4 w-4 opacity-50 group-hover:opacity-100 transition-opacity"
                                        style={{ color: currentTheme.styles.contentSecondary, marginTop: TITLE_BAR_HEIGHT }}
                                    />
                                </div>
                            )}

                            <ResizablePanelGroup
                                direction="horizontal"
                                className="h-full flex-1"
                                onLayout={sidebarCollapsed ? undefined : handleSidebarResize}
                            >
                                {/* Sidebar Panel - only when not collapsed */}
                                {!sidebarCollapsed && (
                                    <>
                                        <ResizablePanel
                                            defaultSize={getDefaultSidebarSize()}
                                            minSize={SIDEBAR_MIN_SIZE}
                                            maxSize={SIDEBAR_MAX_SIZE}
                                            className="min-w-0"
                                        >
                                            <WorkspaceSidebar />
                                        </ResizablePanel>

                                        {/* Resize handle with collapse button on hover */}
                                        <div
                                            className="relative"
                                            onMouseEnter={() => setResizeHandleHovered(true)}
                                            onMouseLeave={() => setResizeHandleHovered(false)}
                                        >
                                            <ResizableHandle className="w-px hover:w-1 transition-all bg-transparent hover:bg-border cursor-col-resize h-full" />
                                            {resizeHandleHovered && (
                                                <button
                                                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 left-0 z-10 h-6 w-6 rounded-full flex items-center justify-center transition-opacity shadow-sm"
                                                    style={{
                                                        backgroundColor: currentTheme.styles.surfacePrimary,
                                                        border: `1px solid ${currentTheme.styles.borderDefault}`,
                                                    }}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleSidebarCollapsed();
                                                    }}
                                                    title="Collapse sidebar"
                                                >
                                                    <ChevronLeft className="h-3 w-3" style={{ color: currentTheme.styles.contentSecondary }} />
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}

                                {/* Main Content Panel */}
                                <ResizablePanel defaultSize={sidebarCollapsed ? 100 : (chatPanelOpen ? 55 : 82)} minSize={30} className="min-w-0">
                                    <Workspace />
                                </ResizablePanel>

                                {/* Chat Panel - always rendered but may be hidden */}
                                {chatPanelOpen && (
                                    <>
                                        <ResizableHandle className="w-px hover:w-1 transition-all bg-transparent hover:bg-border cursor-col-resize" />
                                        <ResizablePanel defaultSize={27} minSize={20} maxSize={50} className="min-w-0">
                                            <ChatPanel />
                                        </ResizablePanel>
                                    </>
                                )}
                            </ResizablePanelGroup>

                            {/* Floating chat toggle - only visible when chat is closed */}
                            {!chatPanelOpen && (
                                <Button
                                    variant="default"
                                    size="icon"
                                    className="absolute bottom-4 right-4 h-10 w-10 rounded-full shadow-lg"
                                    onClick={() => setChatPanelOpen(true)}
                                    title="Open chat"
                                    style={{
                                        backgroundColor: currentTheme.styles.contentAccent,
                                        color: currentTheme.styles.surfacePrimary,
                                    }}
                                >
                                    <MessageCircle className="h-5 w-5" />
                                </Button>
                            )}
                        </div>
                    </div>
                </ContextMenuTrigger>
                <ContextMenuContent>
                    <ContextMenuItem>Hello world</ContextMenuItem>
                </ContextMenuContent>
            </ContextMenu>
        </SidebarProvider>
    );
}
