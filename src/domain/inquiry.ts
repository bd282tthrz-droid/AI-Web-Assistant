// 询价领域（纯函数，无任何 import）
// 1) 表单字段校验（卡片本地 O(1) 校验，宿主语义：Email/Topic/Description 必填）
// 2) 用户字段 → 宿主字段覆盖规则（提交时按宿主 name 定位）
// 3) 服务器校验错误文本提取（ASP.NET field-validation-error 标记）

export interface InquiryPayload {
  readonly email: string;
  readonly name?: string;
  readonly phone?: string;
  readonly topic: string;
  readonly message?: string;
}

export interface InquirySubmitResult {
  readonly ok: boolean;
  readonly error?: string;
}

export const INQUIRY_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 校验邮箱：返回错误文案或 null（合法） */
export const validateInquiryEmail = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) return "Email address is required";
  return INQUIRY_EMAIL_REGEX.test(trimmed) ? null : "Please enter a valid email address";
};

/** 校验必填描述（宿主 Description 必填语义） */
export const validateInquiryDescription = (value: string): string | null =>
  value.trim() ? null : "Description is required";

// 用户字段 → 宿主字段匹配规则
export interface OverrideSpec {
  readonly exact: readonly string[];
  readonly keywords: readonly string[];
}

export const INQUIRY_OVERRIDE_SPECS: Record<keyof InquiryPayload, OverrideSpec> = {
  email: { exact: ["inquiry.Email"], keywords: ["email", "mail"] },
  name: { exact: ["inquiry.Name"], keywords: ["name", "fullname"] },
  phone: { exact: ["inquiry.Phone"], keywords: ["phone", "tel", "mobile"] },
  topic: { exact: ["inquiry.Topic"], keywords: ["topic", "interested", "product"] },
  message: { exact: ["inquiry.Description"], keywords: ["description", "project"] },
};

/** 在宿主字段集中定位目标字段名（精配优先，关键词兜底） */
export const findTargetField = (fields: ReadonlyMap<string, string>, spec: OverrideSpec): string | null => {
  for (const name of fields.keys()) {
    if (spec.exact.includes(name)) return name;
  }
  for (const name of fields.keys()) {
    if (spec.keywords.some((keyword) => name.toLowerCase().includes(keyword))) return name;
  }
  return null;
};

/** 从服务器返回页面提取校验错误原文 */
export const extractServerError = (text: string): string | null => {
  const match = text.match(/class="[^"]*field-validation-error[^"]*"[^>]*>([^<]{2,})</i);
  return match?.[1]?.trim() ?? null;
};