export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL!;

const STATIC_FILES_BASE = API_BASE_URL.replace(/\/api\/?$/, "");

export const getFullImageUrl = (urlPath?: string | null): string => {
  if (!urlPath) return "";
  if (urlPath.startsWith("blob:") || urlPath.startsWith("data:")) return urlPath;
  const pathOnly = urlPath.replace(/^https?:\/\/[^/]+/, "");
  return `${STATIC_FILES_BASE}${pathOnly.startsWith("/") ? "" : "/"}${pathOnly}`;
};