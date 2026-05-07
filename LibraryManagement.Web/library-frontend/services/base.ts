export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;

const STATIC_FILES_BASE = API_BASE_URL.replace(/\/api\/?$/, "");

export const getFullImageUrl = (urlPath?: string | null): string => {
  if (!urlPath) return "";
  if (urlPath.startsWith("http://") || urlPath.startsWith("https://")) return urlPath;
  if (urlPath.startsWith("blob:") || urlPath.startsWith("data:")) return urlPath;
  return `${STATIC_FILES_BASE}${urlPath.startsWith("/") ? "" : "/"}${urlPath}`;
};