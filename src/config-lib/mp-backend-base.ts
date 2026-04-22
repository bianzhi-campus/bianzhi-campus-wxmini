import { mpBackendApiBase } from "@/project-config";

/** 后端 API 根 URL（无末尾 /） */
export function getMpBackendBaseUrl(): string {
  return String(mpBackendApiBase ?? "").replace(/\/$/, "");
}
