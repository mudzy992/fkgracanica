export type AppReleaseStatus = 'DRAFT' | 'PUBLISHED' | 'RETIRED' | string;
export type AppRelease = {
  id: string;
  version: string;
  versionCode: number;
  minSupportedVersionCode: number;
  forceUpdate: boolean;
  status: AppReleaseStatus;
  publishedAt: string | null;
  releaseNotes?: string | null;
  apkSizeBytes: number;
};
export type UploadedApk = { apkPath: string; apkSha256: string; apkSizeBytes: number };
export const MAX_APK_SIZE_BYTES = 200 * 1024 * 1024;
export function validReleaseDraft(input: { version: string; versionCode: string | number; minSupportedVersionCode: string | number; apk?: UploadedApk | null }) {
  const versionCode = Number(input.versionCode);
  const minSupportedVersionCode = Number(input.minSupportedVersionCode);
  return Boolean(input.version.trim() && Number.isInteger(versionCode) && versionCode > 0 && Number.isInteger(minSupportedVersionCode) && minSupportedVersionCode > 0 && input.apk?.apkPath && /^[a-f\d]{64}$/i.test(input.apk.apkSha256) && Number.isInteger(input.apk.apkSizeBytes) && input.apk.apkSizeBytes > 0);
}
export function releaseStatusLabel(status: AppReleaseStatus) {
  if (status === 'PUBLISHED') return 'Objavljeno';
  if (status === 'RETIRED') return 'Povučeno';
  return 'Nacrt';
}
export function formatReleaseSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}
