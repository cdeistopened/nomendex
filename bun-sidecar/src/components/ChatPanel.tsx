import { useState, useEffect, useCallback } from "react";
import { Plus, ChevronDown, X } from "lucide-react";
import { Button } from "./ui/button";
import { useWorkspaceContext } from "@/contexts/WorkspaceContext";
import { useTheme } from "@/hooks/useTheme";
import ChatView from "@/features/chat/chat-view";
import { TITLE_BAR_HEIGHT } from "./Layout";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface ChatTab {
    id: string;
    sessionId: string | null;
    title: string;
}

export function ChatPanel() {
    const { chatPanelOpen, setChatPanelOpen } = useWorkspaceContext();
    const { currentTheme } = useTheme();

    // Chat tabs state - start with one new chat tab
    const [chatTabs, setChatTabs] = useState<ChatTab[]>([
        { id: "tab-1", sessionId: null, title: "New Chat" }
    ]);
    const [activeTabId, setActiveTabId] = useState("tab-1");

    // Past conversations
    const [pastSessions, setPastSessions] = useState<Array<{ id: string; title: string }>>([]);

    // Load past sessions
    useEffect(() => {
        if (chatPanelOpen) {
            fetch("/api/chat/sessions/list")
                .then(res => res.json())
                .then(data => {
                    const sessions = Array.isArray(data) ? data : (data.sessions || []);
                    setPastSessions(sessions.slice(0, 10).map((s: { id: string; title?: string }) => ({
                        id: s.id,
                        title: s.title || "Untitled"
                    })));
                })
                .catch(() => setPastSessions([]));
        }
    }, [chatPanelOpen]);

    const activeTab = chatTabs.find(t => t.id === activeTabId);

    const handleNewChat = useCallback(() => {
        const newTab: ChatTab = {
            id: `tab-${Date.now()}`,
            sessionId: null,
            title: "New Chat"
        };
        setChatTabs(prev => [...prev, newTab]);
        setActiveTabId(newTab.id);
    }, []);

    const handleCloseTab = useCallback((tabId: string) => {
        setChatTabs(prev => {
            const filtered = prev.filter(t => t.id !== tabId);
            if (filtered.length === 0) {
                // Always keep at least one tab
                const newTab = { id: `tab-${Date.now()}`, sessionId: null, title: "New Chat" };
                // Also update activeTabId to the new tab
                setTimeout(() => setActiveTabId(newTab.id), 0);
                return [newTab];
            }
            // If closing the active tab, switch to first remaining
            if (tabId === activeTabId) {
                setTimeout(() => setActiveTabId(filtered[0]?.id || ""), 0);
            }
            return filtered;
        });
    }, [activeTabId]);

    const handleOpenPastSession = useCallback((sessionId: string, title: string) => {
        // Check if already open
        const existing = chatTabs.find(t => t.sessionId === sessionId);
        if (existing) {
            setActiveTabId(existing.id);
            return;
        }
        // Open in new tab
        const newTab: ChatTab = {
            id: `tab-${Date.now()}`,
            sessionId,
            title
        };
        setChatTabs(prev => [...prev, newTab]);
        setActiveTabId(newTab.id);
    }, [chatTabs]);

    // Update tab title when session changes - called from ChatView
    const handleSessionChange = useCallback((sessionId: string | null) => {
        if (!sessionId) return; // Don't update for null
        setChatTabs(prev => prev.map(t =>
            t.id === activeTabId && t.sessionId !== sessionId
                ? { ...t, sessionId }
                : t
        ));
    }, [activeTabId]);

    // Don't render if not open - Layout.tsx handles this via ResizablePanelGroup
    if (!chatPanelOpen) {
        return null;
    }

    return (
        <div
            className="flex flex-col h-full w-full"
            style={{
                backgroundColor: currentTheme.styles.surfacePrimary,
                borderLeft: `1px solid ${currentTheme.styles.borderDefault}`,
            }}
        >
            {/* Header - matches title bar height */}
            <div
                className="flex flex-col shrink-0 border-b"
                style={{
                    backgroundColor: currentTheme.styles.surfaceSecondary,
                    borderColor: currentTheme.styles.borderDefault,
                }}
            >
                {/* Top row - New Chat on left, History + Close on right */}
                <div
                    className="flex items-center justify-between px-2"
                    style={{ height: TITLE_BAR_HEIGHT }}
                >
                    {/* Left side: New Chat + Plus */}
                    <div className="flex items-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 px-2 text-xs"
                            onClick={handleNewChat}
                        >
                            New Chat
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={handleNewChat}
                            title="New chat"
                        >
                            <Plus className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Right side: History + Close */}
                    <div className="flex items-center gap-1">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs gap-1"
                                >
                                    History
                                    <ChevronDown className="h-3 w-3" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                {pastSessions.length === 0 ? (
                                    <DropdownMenuItem disabled>No past conversations</DropdownMenuItem>
                                ) : (
                                    pastSessions.map(session => (
                                        <DropdownMenuItem
                                            key={session.id}
                                            onClick={() => handleOpenPastSession(session.id, session.title)}
                                            className="text-sm truncate"
                                        >
                                            {session.title}
                                        </DropdownMenuItem>
                                    ))
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => setChatPanelOpen(false)}
                            title="Close chat panel"
                        >
                            <X className="h-3 w-3" />
                        </Button>
                    </div>
                </div>

                {/* Tabs row */}
                <div className="flex items-center gap-0.5 px-1 pb-1 overflow-x-auto">
                    {chatTabs.map(tab => (
                        <div
                            key={tab.id}
                            className={`group flex items-center gap-1 px-2 py-1 rounded text-xs cursor-pointer transition-colors`}
                            style={{
                                backgroundColor: activeTabId === tab.id
                                    ? currentTheme.styles.surfaceAccent
                                    : "transparent",
                                color: activeTabId === tab.id
                                    ? currentTheme.styles.contentPrimary
                                    : currentTheme.styles.contentSecondary,
                            }}
                            onClick={() => setActiveTabId(tab.id)}
                        >
                            <span className="truncate max-w-[120px]">{tab.title}</span>
                            {chatTabs.length > 1 && (
                                <X
                                    className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleCloseTab(tab.id);
                                    }}
                                />
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Chat Content */}
            <div className="flex-1 overflow-hidden">
                {activeTab && (
                    <ChatView
                        key={activeTab.id}
                        tabId={activeTab.id}
                        sessionId={activeTab.sessionId ?? undefined}
                        onSessionChange={handleSessionChange}
                    />
                )}
            </div>
        </div>
    );
}
