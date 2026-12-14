// 聊天 Widget 状态编排 Hook
// 收敛 5 个 UI 状态（开/关/最小化/表单预填充/新消息角标）与 4 个动作
// 事件回调内的 store 副作用（reset 角标）统一收口在此，组件层只做编排与渲染

import { useCallback, useState } from "react";
import { APP_ENV } from "@/constants/api";
import { useNewMessageStore } from "@/services/dify/new-message-store";

interface ChatWidgetState {
  readonly isOpen: boolean;
  readonly isMinimized: boolean;
  readonly pendingFormType: string | null;
  readonly formFillSeq: number;
  readonly badgeCount: number;
  readonly toggleWidget: () => void;
  readonly openForm: (formType?: string) => void;
  readonly minimizeWidget: () => void;
  readonly closeWidget: () => void;
}

const useChatWidgetState = (): ChatWidgetState => {
  const [isOpen, setIsOpen] = useState(!APP_ENV.IS_DEV);
  const [isMinimized, setIsMinimized] = useState(false);
  const [pendingFormType, setPendingFormType] = useState<string | null>(null);
  const [formFillSeq, setFormFillSeq] = useState(0);
  const badgeCount = useNewMessageStore((s) => s.count);

  const toggleWidget = useCallback(() => {
    if (isMinimized) {
      useNewMessageStore.getState().reset();
      setIsMinimized(false);
      return;
    }
    setIsOpen((prev) => !prev);
  }, [isMinimized]);

  const openForm = useCallback((formType?: string) => {
    useNewMessageStore.getState().reset();
    setPendingFormType(formType ?? null);
    // 每次点击递增触发序号，保证重复点击同类型也能触发 composer 预填充
    setFormFillSeq((s) => s + 1);
    setIsMinimized(false);
    setIsOpen(true);
  }, []);

  const minimizeWidget = useCallback(() => {
    setIsMinimized(true);
  }, []);

  const closeWidget = useCallback(() => {
    useNewMessageStore.getState().reset();
    setIsMinimized(false);
    setIsOpen(false);
    // 无论是否填写邮箱都保留会话 ID，下次打开可恢复历史
  }, []);

  return {
    isOpen,
    isMinimized,
    pendingFormType,
    formFillSeq,
    badgeCount,
    toggleWidget,
    openForm,
    minimizeWidget,
    closeWidget
  };
};

export default useChatWidgetState;