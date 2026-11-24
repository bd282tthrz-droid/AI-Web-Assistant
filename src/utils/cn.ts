// UI 类名拼接工具（跨组件共享的样式基建）
// 使用 clsx 而非 tailwind-merge，因为本项目使用 Tailwind CSS v4。
import { clsx } from "clsx";
import type { ClassValue } from "clsx";

/** 条件拼接 class name */
export const cn = (...inputs: ClassValue[]): string => clsx(inputs);