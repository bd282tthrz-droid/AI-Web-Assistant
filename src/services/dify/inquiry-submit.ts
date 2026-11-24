// 询价提交入口（复刻宿主表单提交）
// 全量复用宿主表单字段（name→value，含 g-recaptcha-response / __RequestVerificationToken 隐藏域）
// 用户填写值按 name 覆盖 → 同源 POST 携带 cookie，按宿主表单提交逻辑（method=post / action）走
// reCAPTCHA token 由宿主页面自身持有（宿主 script 已填充 g-recaptcha-response），无需另行获取
// 校验 / 字段映射 / 错误提取等纯逻辑在 @/domain/inquiry

import { readHostInquiryForm } from "@/protocol/host-form";
import {
  findTargetField,
  extractServerError,
  INQUIRY_OVERRIDE_SPECS,
  type InquiryPayload,
  type InquirySubmitResult
} from "@/domain/inquiry";

export type { InquiryPayload, InquirySubmitResult };

export const submitInquiry = async (payload: InquiryPayload): Promise<InquirySubmitResult> => {
  // ① 实时读取宿主表单（token/隐藏字段随页面渲染刷新）
  const meta = readHostInquiryForm();

  // ② 构建提交体：宿主全量字段照抄（含宿主已填充的 g-recaptcha-response token）→ 用户值覆盖
  const body = new URLSearchParams();
  for (const [name, value] of meta.fields) body.set(name, value);
  for (const key of Object.keys(INQUIRY_OVERRIDE_SPECS) as Array<keyof InquiryPayload>) {
    const spec = INQUIRY_OVERRIDE_SPECS[key];
    const target = findTargetField(meta.fields, spec);
    const value = (payload[key] ?? "").trim();
    if (target && value) body.set(target, value);
  }

  // ③ 同源提交（credentials 携带宿主 cookie，__RequestVerificationToken 双重校验通过；地址/方法均复用宿主表单）
  const res = await fetch(meta.action, {
    method: meta.method,
    credentials: "include",
    headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
    body,
  });

  const text = await res.text();
  console.info("[inquiry] resp", res.status, res.redirected, text.length);

  // 成功：2xx 且页面无校验错误标记（成功通常 302 跳转 → res.redirected）
  if (res.ok && !/field-validation-error/i.test(text)) return { ok: true };
  return { ok: false, error: extractServerError(text) ?? `Submit failed (HTTP ${res.status})` };
};