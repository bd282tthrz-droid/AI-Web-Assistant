// 用户资料领域（纯函数 + 类型，0 import）
// 从 localStorage raw 字符串解析为结构化用户资料；非法输入归回空对象
// 全部字段可选，历史读取以 email 为钥匙

export interface UserProfile {
  readonly email?: string;
  readonly name?: string;
  readonly phone?: string;
}

/** 解析用户资料：空/非法 JSON/非对象 均返回空对象 */
export const parseUserProfile = (raw: string | null): UserProfile => {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as UserProfile) : {};
  } catch {
    return {};
  }
};