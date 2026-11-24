// 询价表单卡片（推荐区固定内容）
// 点击推荐区 Inquiry 展开：Email*/Name/Phone/Topic(默认页面标题)/Message* 自填表单
// Submit：保存联系方式 → 调用真实提交入口（复刻宿主表单）→ 成功提示后收起；字段带校验

import { useState, useCallback, type FC } from "react";
import { Button, TextField, Input, TextArea, FieldError } from "@heroui/react";
import { Ripple } from "m3-ripple";
import { extractPageContext } from "@/features/page-context/page-context-extractor";
import { getProfileSync, useUserProfile } from "@/services/dify/user-profile-store";
import { submitInquiry } from "@/services/dify/inquiry-submit";
import { validateInquiryEmail, validateInquiryDescription } from "@/domain/inquiry";

interface InquiryFormCardProps {
  readonly onClose: () => void;
}

const InquiryFormCard: FC<InquiryFormCardProps> = ({ onClose }) => {
  const profile = getProfileSync();
  const { pageTitle } = extractPageContext();

  const [email, setEmail] = useState(profile.email ?? "");
  const [name, setName] = useState(profile.name ?? "");
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [topic, setTopic] = useState(pageTitle || "");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const setField = useUserProfile((s) => s.setField);

  const handleSubmit = useCallback(async () => {
    const emailVal = email.trim();
    // 校验守卫：必填/格式非法不放行（FieldError 已展示错误）
    if (validateInquiryEmail(email)) return;
    if (validateInquiryDescription(message)) return;
    setStatus("submitting");
    // 保存联系方式（供预填 / 历史 / 后续使用）
    setField("email", emailVal);
    if (name.trim()) setField("name", name.trim());
    if (phone.trim()) setField("phone", phone.trim());

    const result = await submitInquiry({
      email: emailVal,
      name: name.trim() || undefined,
      phone: phone.trim() || undefined,
      topic: topic.trim(),
      message: message.trim() || undefined
    });

    if (result.ok) {
      setStatus("success");
      setTimeout(onClose, 800);
    } else {
      setStatus("error");
      setError(result.error ?? "Submit failed, please try again");
    }
  }, [email, name, phone, topic, message, onClose, setField]);

  const fieldClass =
    "w-full border border-(--ai-foreground)/40 bg-(--ai-background) px-3 py-2 text-sm text-(--ai-foreground) outline-none placeholder:text-(--ai-foreground)/40 rounded-lg";

  return (
    <div className="rounded-xl border border-(--ai-foreground)/30 bg-(--ai-background)/95 p-4 text-(--ai-foreground) shadow-2xl backdrop-blur-md">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-(--ai-foreground)">
          <span>💬</span> Inquiry
        </div>
        <Button size="sm" variant="ghost" onPress={onClose} className="text-(--ai-foreground)/60 hover:text-(--ai-primary)/90">
          Collapse
          <Ripple />
        </Button>
      </div>

      <div className="mt-3 space-y-3">
        <TextField
          type="email"
          value={email}
          onChange={setEmail}
          isRequired
          validationBehavior="aria"
          validate={(value) => validateInquiryEmail(value) ?? true}
          className="block w-full text-xs text-(--ai-foreground)/60">
          <Input placeholder="Email address" variant="primary" className={fieldClass} />
          <FieldError className="text-red-500" />
        </TextField>

        <TextField type="text" value={name} onChange={setName} className="block w-full text-xs text-(--ai-foreground)/60">
          <Input placeholder="Your name (optional)" variant="primary" className={fieldClass} />
        </TextField>

        <TextField type="tel" value={phone} onChange={setPhone} className="block w-full text-xs text-(--ai-foreground)/60">
          <Input placeholder="Phone number (optional)" variant="primary" className={fieldClass} />
        </TextField>

        <TextField type="text" value={topic} onChange={setTopic} className="block w-full text-xs text-(--ai-foreground)/60">
          <Input placeholder="Topic" variant="primary" className={fieldClass} />
        </TextField>

        <TextField
          type="text"
          value={message}
          onChange={setMessage}
          isRequired
          validationBehavior="aria"
          validate={(value) => validateInquiryDescription(value) ?? true}
          className="block w-full text-xs text-(--ai-foreground)/60">
          <TextArea placeholder="Project Description *" className={`${fieldClass} min-h-[64px]`} />
          <FieldError className="text-red-500" />
        </TextField>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="min-h-[1.25em] text-xs">
          {status === "success" && <span className="text-green-600">✓ Submitted</span>}
          {status === "error" && <span className="text-red-500">{error}</span>}
        </div>
        <Button
          size="sm"
          onPress={handleSubmit}
          isDisabled={status === "submitting" || status === "success"}
          className="bg-(--ai-primary) text-(--ai-primary-content) hover:bg-(--ai-primary)/90 disabled:opacity-40">
          {status === "submitting" ? "Submitting..." : "Submit"}
          <Ripple />
        </Button>
      </div>
    </div>
  );
};

export default InquiryFormCard;