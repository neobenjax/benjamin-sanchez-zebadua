export type CvStatus = 'todo' | 'ready';

export interface CvConfig {
  status: CvStatus;
}

export const CV_ROUTE = '/api/cv';
export const CV_DOWNLOAD_NAME = 'Benjamin-Sanchez-Zebadua-CV.pdf';

/**
 * Returns true only when the CV is marked ready to publish.
 */
export function isCvReady(cv: CvConfig | null | undefined): boolean {
  return Boolean(cv && cv.status === 'ready');
}
