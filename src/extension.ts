import * as vscode from 'vscode';
import { spawn } from 'child_process';

// TODO: Add highlighting for keywords and paths
// TODO: Add redirect links for file-paths that open the location to the side
// TODO: Add emacs style file navigation

export function activate(context: vscode.ExtensionContext) {

    let disposable = vscode.commands.registerCommand('compilation-mode.compilationMode', async () => {

        // 1. Retrieve history from global state
        const historyKey = 'compilationModeHistory';
        let history = context.globalState.get<string[]>(historyKey, []) || [];

        // 2. Create the QuickPick input box
        const quickPick = vscode.window.createQuickPick();
        quickPick.placeholder = 'Enter a shell command (e.g., go doc time)';

        // Populate items with history (map string array to QuickPickItem objects)
        quickPick.items = history.map(label => ({ label }));

		// TODO: When I highlight the value from the list, change the text of the input and let me edit it
		//    -- actually that's kind of bad, let me do something to update the value of the input with the focused value

        // 3. Handle when the user accepts (presses Enter)
        quickPick.onDidAccept(async () => {
            // Determine what command to run.
            // If the user selected an item from the list, use that.
            // Otherwise, use exactly what they typed in the input box.
            const selection = quickPick.selectedItems[0];
            const commandText = selection ? selection.label : quickPick.value;

            if (!commandText) {
                return; // Do nothing if empty
            }

            quickPick.hide(); // Close the input box

            // 4. Update and Save History
            // Move current command to the top, remove duplicates
            history = history.filter(h => h !== commandText);
            history.unshift(commandText);
            // Limit history to last 50 entries to keep it clean
            if (history.length > 50) {
                history.pop();
            }
            await context.globalState.update(historyKey, history);

            // 5. Execute the Command (Your original logic)
            runCommandInEditor(commandText);

            quickPick.dispose();
        });

        quickPick.show();
    });

    context.subscriptions.push(disposable);
}

// Helper function to run the command and output to a document
async function runCommandInEditor(commandText: string) {
    // Create a new untitled document
    const doc = await vscode.workspace.openTextDocument({ content: '', language: 'plaintext' });
    const editor = await vscode.window.showTextDocument(doc);

    editor.edit(editBuilder => {
        editBuilder.insert(new vscode.Position(0, 0), `> Running: ${commandText}\n\n`);
    });

    // Spawn the shell command.
    // We use { shell: true } so we can pass the full string (e.g. "ls -la") directly
    const proc = spawn(commandText, [], { shell: true });

    // Hook stdout
    proc.stdout.on('data', (chunk) => {
        editor.edit(editBuilder => {
            // Append to the end of the document
            const lastLine = doc.lineCount;
            editBuilder.insert(new vscode.Position(lastLine, 0), chunk.toString());
        });
    });

    // Hook stderr
    proc.stderr.on('data', (chunk) => {
        editor.edit(editBuilder => {
            const lastLine = doc.lineCount;
            editBuilder.insert(new vscode.Position(lastLine, 0), chunk.toString());
        });
    });

	// TODO: If the editor is closed then we must kill the process as well
	// proc.kill()

    proc.on('close', (code) => {
        editor.edit(editBuilder => {
            const lastLine = doc.lineCount;
            editBuilder.insert(new vscode.Position(lastLine, 0), `\nProcess exited with code ${code}\n`);
        });
    });
}