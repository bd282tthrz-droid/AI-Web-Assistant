// 宿主询价表单读取模块
// 提交前实时读取宿主表单：全量字段快照（name→value）+ action
// 不猜测字段结构，宿主表单有哪个字段就提交哪个，保证提交体字段集与宿主一致

import { API_ENDPOINTS } from "@/constants/api";

export interface HostInquiryFormMeta {
  // 绝对 URL（读 form.action，无表单时兜底同源 /inquiry/）
  readonly action: string;
  // 提交方法（读 form.method，无表单时兜底 POST）
  readonly method: string;
  // 宿主表单全量 name→value 快照（含 g-recaptcha-response / __RequestVerificationToken 等隐藏域）
  readonly fields: ReadonlyMap<string, string>;
}

// 提交体必须包含的三个隐藏字段（宿主表单通常已有，缺失时补空值）
const REQUIRED_HIDDEN = ["inquiry.Author", "g-recaptcha-response", "__RequestVerificationToken"] as const;

// 定位宿主询价表单：#form-inquiry → form[name="orderform"] → 含 inquiry.* 字段的表单
export const findHostInquiryForm = (): HTMLFormElement | null => {
  const byId = document.getElementById("form-inquiry");
  if (byId instanceof HTMLFormElement) return byId;
  const byName = document.querySelector<HTMLFormElement>('form[name="orderform"]');
  if (byName) return byName;
  const inquiryElement = document.querySelector<HTMLInputElement>('input[name^="inquiry."]');
  return inquiryElement?.form ?? null;
};

// 是否为可读表单控件（input/textarea/select；button 等跳过）
const isReadableField = (
  el: Element,
): el is HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement =>
  el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement;

// 读取表单全量字段快照（含隐藏域），name 缺失的控件跳过
const readFieldSnapshot = (form: HTMLFormElement): Map<string, string> => {
  const fields = new Map<string, string>();
  for (const el of Array.from(form.elements)) {
    if (!isReadableField(el) || !el.name) continue;
    if (!fields.has(el.name)) fields.set(el.name, el.value);
  }
  for (const name of REQUIRED_HIDDEN) {
    if (!fields.has(name)) fields.set(name, "");
  }
  return fields;
};

// 提交前实时读取宿主表单信息（method/token/字段随页面渲染刷新，不能缓存）
export const readHostInquiryForm = (): HostInquiryFormMeta => {
  const form = findHostInquiryForm();
  const action = new URL(form?.action || API_ENDPOINTS.HOST_INQUIRY_PATH, window.location.origin).href;
  const method = (form?.method || "POST").toUpperCase();
  const fields = form ? readFieldSnapshot(form) : new Map(REQUIRED_HIDDEN.map((name) => [name, ""]));
  return { action, method, fields };
};