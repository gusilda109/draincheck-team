import { homedir } from 'node:os';
import { join } from 'node:path';

export function dataDirectory() {
  const localDataRoot = {
    darwin: () => join(homedir(), 'Library', 'Application Support'),
    win32: () => process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'),
  };
  const root = localDataRoot[process.platform]?.() ?? process.env.XDG_DATA_HOME ?? join(homedir(), '.local', 'share');
  return process.env.TRACKER_DATA_DIR || join(root, 'DrainCheck');
}
