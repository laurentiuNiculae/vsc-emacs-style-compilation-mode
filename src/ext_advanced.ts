/*

// This adds pin/delete buttons to select options

import * as vscode from 'vscode';
import { spawn } from 'child_process';

// Define the buttons using built-in VS Code icons
class ItemButton implements vscode.QuickInputButton {
    constructor(public iconPath: vscode.ThemeIcon, public tooltip: string) { }
}
const pinButton = new ItemButton(new vscode.ThemeIcon('pin'), 'Pin to Global History');
const deleteButton = new ItemButton(new vscode.ThemeIcon('trash'), 'Remove from History');

export function activate(context: vscode.ExtensionContext) {

    let disposable = vscode.commands.registerCommand('compilation-mode.compilationMode', async () => {

        const key = 'cmdHistory';
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Enter command (e.g. go test ./...)';

        // Helper to load state and refresh the QuickPick list
        const refreshItems = () => {
            const globalHistory = context.globalState.get<string[]>(key, []) || [];
            const workspaceHistory = context.workspaceState.get<string[]>(key, []) || [];

            const items: vscode.QuickPickItem[] = [];

            // 1. Add Workspace Items
            // They get both 'Pin' and 'Delete' buttons
            workspaceHistory.forEach(cmd => {
                // If it's also in global, skip it here (show it as global only)
                if (globalHistory.includes(cmd)) return;

                items.push({
                    label: cmd,
                    description: '$(folder) Workspace',
                    buttons: [pinButton, deleteButton]
                });
            });

            // 2. Add Global Items
            // They get only 'Delete' (already pinned)
            globalHistory.forEach(cmd => {
                items.push({
                    label: cmd,
                    description: '$(globe) Global',
                    buttons: [deleteButton]
                });
            });

            quickPick.items = items;
        };

        // Initial load
        refreshItems();

        // Handle Button Clicks (Pin / Delete)
        quickPick.onDidTriggerItemButton(async (e) => {
            const command = e.item.label;

            if (e.button === pinButton) {
                // PIN: Add to Global, Remove from Workspace
                let globalH = context.globalState.get<string[]>(key, []) || [];
                // Avoid duplicates
                if (!globalH.includes(command)) {
                    globalH.unshift(command);
                    await context.globalState.update(key, globalH);
                }

                // Optional: Cleanup from workspace since it's now global
                let workspaceH = context.workspaceState.get<string[]>(key, []) || [];
                workspaceH = workspaceH.filter(c => c !== command);
                await context.workspaceState.update(key, workspaceH);

            } else if (e.button === deleteButton) {
                // DELETE: Remove from BOTH
                let globalH = context.globalState.get<string[]>(key, []) || [];
                if (globalH.includes(command)) {
                    globalH = globalH.filter(c => c !== command);
                    await context.globalState.update(key, globalH);
                }

                let workspaceH = context.workspaceState.get<string[]>(key, []) || [];
                if (workspaceH.includes(command)) {
                    workspaceH = workspaceH.filter(c => c !== command);
                    await context.workspaceState.update(key, workspaceH);
                }
            }

            // Refresh the UI to show changes immediately
            refreshItems();
        });

        // Handle Selection (Running the command)
        quickPick.onDidAccept(async () => {
            const selection = quickPick.selectedItems[0];
            const commandText = selection ? selection.label : quickPick.value;

            if (!commandText) return;
            quickPick.hide();

            // Logic: If it's a NEW command (not in history), save to Workspace by default
            const globalH = context.globalState.get<string[]>(key, []) || [];
            const workspaceH = context.workspaceState.get<string[]>(key, []) || [];

            if (!globalH.includes(commandText) && !workspaceH.includes(commandText)) {
                const newWorkspaceH = [commandText, ...workspaceH].slice(0, 30); // Limit to 30
                await context.workspaceState.update(key, newWorkspaceH);
            }

            runCommandInEditor(commandText);
            quickPick.dispose();
        });

        quickPick.show();
    });

    context.subscriptions.push(disposable);
}

// Reuse your existing execution logic
async function runCommandInEditor(commandText: string) {
    const doc = await vscode.workspace.openTextDocument({ content: '', language: 'plaintext' });
    const editor = await vscode.window.showTextDocument(doc);

    editor.edit(e => e.insert(new vscode.Position(0,0), `> Running: ${commandText}\n\n`));

    const proc = spawn(commandText, [], { shell: true });

    proc.stdout.on('data', (chunk) => {
        editor.edit(e => e.insert(new vscode.Position(doc.lineCount, 0), chunk.toString()));
    });
    proc.stderr.on('data', (chunk) => {
        editor.edit(e => e.insert(new vscode.Position(doc.lineCount, 0), chunk.toString()));
    });
    proc.on('close', (code) => {
        editor.edit(e => e.insert(new vscode.Position(doc.lineCount, 0), `\nProcess exited with code ${code}\n`));
    });
}
*/