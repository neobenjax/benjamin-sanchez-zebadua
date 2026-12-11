import fs from 'node:fs/promises';
import path from 'node:path';

export const CV_PRIVATE_PATH = 'private/cv/benjamin-cv.pdf';

export async function readCvFile(): Promise<Buffer> {
  const filePath = path.join(process.cwd(), CV_PRIVATE_PATH);
  return fs.readFile(filePath);
}
