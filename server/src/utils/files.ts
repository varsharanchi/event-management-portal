import fs from 'fs';
import path from 'path';
import { env } from '../config/env';

export function removeUploadedFile(filePath: string): void {
  const uploadRoot = path.resolve(process.cwd(), env.uploadDirectory);
  const fullPath = path.resolve(uploadRoot, path.basename(filePath));

  // Only remove files from our upload folder.
  if (!fullPath.startsWith(`${uploadRoot}${path.sep}`)) return;

  fs.unlink(fullPath, error => {
    if (error && error.code !== 'ENOENT') {
      console.error('Could not remove uploaded file:', error.message);
    }
  });
}

export function removeUploadedFiles(filePaths: string[]): void {
  filePaths.forEach(removeUploadedFile);
}
