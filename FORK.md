# Fork of Nomendex

This is a fork of [firstloophq/nomendex](https://github.com/firstloophq/nomendex) with modifications to create a "Writer's IDE" experience.

## What's Different

### New Features

| Feature | Description |
|---------|-------------|
| **File Tree in Sidebar** | Inline file tree under "Files" header - clicking a file opens it as a tab |
| **Resizable Sidebar** | Drag handle to resize, width persists across sessions |
| **Sidebar Collapse Toggle** | Collapse to thin strip via chevron button |
| **Workspace Switcher at Top** | Notion-style layout with switcher at sidebar top |
| **Chat Panel Redesign** | New header layout with `[New Chat] [+]` on left, `[History] [×]` on right; floating toggle button |
| **Todos/Projects as View Modes** | Show in main area without creating tabs |
| **Skills Page** | New `/skills` route listing skills from `.claude/skills` folder |
| **Sync Button Restored** | Added back to sidebar above Settings |
| **Event-Based File Tree Sync** | Sidebar auto-refreshes when files change |

### New Files
- `bun-sidecar/src/components/SidebarFileTree.tsx` - Embedded file tree component
- `bun-sidecar/src/components/ChatPanel.tsx` - Redesigned chat panel
- `bun-sidecar/src/pages/SkillsPage.tsx` - Skills listing page

### Modified Files
- `Layout.tsx` - Resizable panels via `react-resizable-panels`
- `WorkspaceSidebar.tsx` - New sidebar structure with file tree, view modes
- `Workspace.tsx` - View mode logic for Todos/Projects
- `useWorkspace.tsx` - Sidebar config state management
- `Workspace.ts` - Schema updates for sidebar config
- `workspace-routes.ts` - Default state updates
- `App.tsx` - Added `/skills` route
- `browser-view.tsx` - Event emission for file changes
- `note-view.tsx`, `chat-view.tsx` - Minor adjustments
- `SettingsPage.tsx` - Editor font toggle
- `WorkspaceManager.tsx` - Button overflow fix
- `WebViewWindowController.swift` - Swift updates

## Bugs Fixed During Development

These bugs were introduced and fixed during the redesign work:

1. **Todos/Projects buttons not opening views** - Tab logic conflict; fixed condition from `tabs.length === 0` to `!activeTab`
2. **Chat panel couldn't reopen** - Added floating toggle button after removing sidebar toggle
3. **Sidebar file tree not syncing** - Added event-based refresh using `dispatchRefresh`

## Known Upstream Issues

Issues discovered in the original codebase that may warrant upstream fixes:

- **Swift Deprecation Warnings**: `Selector` and `javaScriptEnabled` are deprecated in modern Swift/WebKit
  - Location: `mac-app/macos-host/Sources/WebViewWindowController.swift`
  - These generate compiler warnings during build

## Branch

Main development work is on: `cdeistopened/explore-codebase`

## Credits

Original project: [Nomendex](https://github.com/firstloophq/nomendex) by Caret AI, Inc dba Firstloop
Licensed under MIT License
