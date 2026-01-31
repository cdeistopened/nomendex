import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
    ChevronRight,
    ChevronDown,
    Folder as FolderIcon,
    FolderOpen,
    FileText,
} from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { useNotesAPI } from "@/hooks/useNotesAPI";
import { useWorkspaceContext } from "@/contexts/WorkspaceContext";
import { Note, NoteFolder, notesPluginSerial } from "@/features/notes";
import { cn } from "@/lib/utils";
import { OverlayScrollbar } from "./OverlayScrollbar";
import { onRefresh } from "@/lib/events";

interface TreeNode {
    type: "folder" | "note";
    name: string;
    path: string;
    folder?: NoteFolder;
    note?: Note;
    children: TreeNode[];
}

// Helper: Extract first H1 heading from content
function extractTitle(content: string): string | null {
    const h1Match = content.match(/^#\s+(.+)$/m);
    if (h1Match) return h1Match[1].trim();
    const h2Match = content.match(/^##\s+(.+)$/m);
    if (h2Match) return h2Match[1].trim();
    return null;
}

// Helper: Format filename to display name
function formatDisplayName(fileName: string): string {
    return fileName.replace(/\.md$/, "");
}

function buildFileTree(folders: NoteFolder[], notes: Note[]): TreeNode[] {
    const folderMap = new Map<string, TreeNode>();

    const sortedFolders = [...folders].sort(
        (a, b) => a.path.split("/").length - b.path.split("/").length
    );

    sortedFolders.forEach((folder) => {
        const node: TreeNode = {
            type: "folder",
            name: folder.name,
            path: folder.path,
            folder,
            children: [],
        };
        folderMap.set(folder.path, node);
    });

    const rootNodes: TreeNode[] = [];
    sortedFolders.forEach((folder) => {
        const node = folderMap.get(folder.path);
        if (!node) return;

        const parentPath = folder.path.includes("/")
            ? folder.path.substring(0, folder.path.lastIndexOf("/"))
            : null;

        if (parentPath && folderMap.has(parentPath)) {
            folderMap.get(parentPath)?.children.push(node);
        } else {
            rootNodes.push(node);
        }
    });

    notes.forEach((note) => {
        const noteNode: TreeNode = {
            type: "note",
            name: note.fileName,
            path: note.folderPath
                ? `${note.folderPath}/${note.fileName}`
                : note.fileName,
            note,
            children: [],
        };

        if (note.folderPath && folderMap.has(note.folderPath)) {
            folderMap.get(note.folderPath)?.children.push(noteNode);
        } else {
            rootNodes.push(noteNode);
        }
    });

    const sortChildren = (nodes: TreeNode[]) => {
        nodes.sort((a, b) => {
            if (a.type !== b.type) {
                return a.type === "folder" ? -1 : 1;
            }
            return a.name.localeCompare(b.name);
        });
        nodes.forEach((node) => {
            if (node.children.length > 0) {
                sortChildren(node.children);
            }
        });
    };
    sortChildren(rootNodes);

    return rootNodes;
}

function TreeItem({
    node,
    depth,
    expandedFolders,
    onToggleExpand,
    onOpenNote,
}: {
    node: TreeNode;
    depth: number;
    expandedFolders: Set<string>;
    onToggleExpand: (folderPath: string) => void;
    onOpenNote: (noteFileName: string) => void;
}) {
    const { currentTheme } = useTheme();

    if (node.type === "folder") {
        const isExpanded = expandedFolders.has(node.path);
        const hasChildren = node.children.length > 0;

        return (
            <div>
                <div
                    className={cn(
                        "flex items-center gap-1 py-1 px-1 rounded cursor-pointer hover:bg-accent/50 transition-colors"
                    )}
                    style={{
                        paddingLeft: `${depth * 12 + 4}px`,
                    }}
                    onClick={() => onToggleExpand(node.path)}
                >
                    <button
                        type="button"
                        className="p-0.5 rounded shrink-0"
                        onClick={(e) => {
                            e.stopPropagation();
                            onToggleExpand(node.path);
                        }}
                    >
                        {isExpanded ? (
                            <ChevronDown
                                className="size-3"
                                style={{ color: currentTheme.styles.contentSecondary }}
                            />
                        ) : (
                            <ChevronRight
                                className="size-3"
                                style={{
                                    color: currentTheme.styles.contentSecondary,
                                    visibility: hasChildren ? "visible" : "hidden",
                                }}
                            />
                        )}
                    </button>
                    {isExpanded ? (
                        <FolderOpen
                            className="size-3.5 shrink-0"
                            style={{ color: currentTheme.styles.contentSecondary }}
                        />
                    ) : (
                        <FolderIcon
                            className="size-3.5 shrink-0"
                            style={{ color: currentTheme.styles.contentSecondary }}
                        />
                    )}
                    <span
                        className="flex-1 truncate text-xs"
                        style={{ color: currentTheme.styles.contentPrimary }}
                    >
                        {node.name}
                    </span>
                </div>
                {isExpanded &&
                    node.children.map((child) => (
                        <TreeItem
                            key={child.path}
                            node={child}
                            depth={depth + 1}
                            expandedFolders={expandedFolders}
                            onToggleExpand={onToggleExpand}
                            onOpenNote={onOpenNote}
                        />
                    ))}
            </div>
        );
    }

    // Note item
    const note = node.note!;
    const h1Title = extractTitle(note.content || "");
    const displayName = formatDisplayName(note.fileName);
    const displayTitle = h1Title || displayName;

    return (
        <div
            className={cn(
                "flex items-center gap-1 py-1 px-1 rounded cursor-pointer hover:bg-accent/50 transition-colors"
            )}
            style={{
                paddingLeft: `${depth * 12 + 4}px`,
            }}
            onClick={() => onOpenNote(note.fileName)}
        >
            <div className="w-3.5 shrink-0" /> {/* Spacer for alignment with chevron */}
            <FileText
                className="size-3.5 shrink-0"
                style={{ color: currentTheme.styles.contentSecondary }}
            />
            <span
                className="flex-1 truncate text-xs"
                style={{ color: currentTheme.styles.contentPrimary }}
            >
                {displayTitle}
            </span>
        </div>
    );
}

export function SidebarFileTree() {
    const { currentTheme } = useTheme();
    const { openTab, showHiddenFiles, sidebarConfig, setExpandedFolders: saveExpandedFolders } = useWorkspaceContext();
    const notesAPI = useNotesAPI();

    const [notes, setNotes] = useState<Note[]>([]);
    const [folders, setFolders] = useState<NoteFolder[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(
        () => new Set(sidebarConfig.expandedFolders)
    );
    const initialLoadDone = useRef(false);

    // Reusable load function
    const loadData = useCallback(async (isInitialLoad = false) => {
        try {
            if (isInitialLoad) {
                setLoading(true);
            }
            const [notesResult, foldersResult] = await Promise.all([
                notesAPI.getNotes({ showHiddenFiles }),
                notesAPI.getFolders({ showHiddenFiles }),
            ]);
            setNotes(notesResult);
            setFolders(foldersResult);

            // If no expanded folders saved, expand all by default (only on initial load)
            if (isInitialLoad && sidebarConfig.expandedFolders.length === 0) {
                setExpandedFolders(new Set(foldersResult.map(f => f.path)));
            }
        } catch (err) {
            console.error("Failed to load notes:", err);
        } finally {
            if (isInitialLoad) {
                setLoading(false);
            }
        }
    }, [notesAPI, showHiddenFiles, sidebarConfig.expandedFolders.length]);

    // Initial load
    useEffect(() => {
        if (!initialLoadDone.current) {
            initialLoadDone.current = true;
            loadData(true);
        }
    }, [loadData]);

    // Listen for notes-list refresh events (when files are moved/created/deleted elsewhere)
    useEffect(() => {
        return onRefresh(() => {
            loadData(false);
        }, "notes-list");
    }, [loadData]);

    const tree = useMemo(() => buildFileTree(folders, notes), [folders, notes]);

    const toggleExpand = useCallback((folderPath: string) => {
        setExpandedFolders((prev) => {
            const next = new Set(prev);
            if (next.has(folderPath)) {
                next.delete(folderPath);
            } else {
                next.add(folderPath);
            }
            // Persist to workspace
            saveExpandedFolders(Array.from(next));
            return next;
        });
    }, [saveExpandedFolders]);

    const handleOpenNote = useCallback((noteFileName: string) => {
        openTab({
            pluginMeta: notesPluginSerial,
            view: "editor",
            props: { noteFileName },
        });
    }, [openTab]);

    if (loading) {
        return (
            <div className="px-2 py-2">
                <div
                    className="text-xs animate-pulse"
                    style={{ color: currentTheme.styles.contentSecondary }}
                >
                    Loading...
                </div>
            </div>
        );
    }

    if (tree.length === 0) {
        return (
            <div className="px-2 py-4 text-center">
                <FileText
                    className="size-6 mx-auto mb-1"
                    style={{ color: currentTheme.styles.contentTertiary }}
                />
                <p
                    className="text-xs"
                    style={{ color: currentTheme.styles.contentSecondary }}
                >
                    No notes yet
                </p>
            </div>
        );
    }

    return (
        <OverlayScrollbar className="flex-1 py-1">
            {tree.map((node) => (
                <TreeItem
                    key={node.path}
                    node={node}
                    depth={0}
                    expandedFolders={expandedFolders}
                    onToggleExpand={toggleExpand}
                    onOpenNote={handleOpenNote}
                />
            ))}
        </OverlayScrollbar>
    );
}
