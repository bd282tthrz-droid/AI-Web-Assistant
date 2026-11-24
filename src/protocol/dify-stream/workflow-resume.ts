// Dify 工作流事件续传服务（断点续传）
// GET /workflow/{workflow_run_id}/events?user=...&include_state_snapshot=true
// 重新打开 SSE 事件流，续收中断回合的 message 增量（不重跑已执行部分）
// 事件判定（message_replace/message/message_end/workflow_finished）在 ./workflow-events（协议层）

import { reduceWorkflowEvent } from "./workflow-events";

interface ResumeHandlers {
  /** message_replace：重置为已生成文本（防止续传重放导致重复） */
  onReset: (text: string) => void;
  /** message 事件：追加增量片段 */
  onDelta: (text: string) => void;
}

export interface ResumeResult {
  readonly ok: boolean;
  readonly finished: boolean;
  readonly status?: number;
  readonly error?: string;
}

export const resumeWorkflowEvents = async (
  baseUrl: string,
  apiKey: string,
  workflowRunId: string,
  user: string,
  handlers: ResumeHandlers,
  signal?: AbortSignal
): Promise<ResumeResult> => {
  const url = `${baseUrl}/workflow/${encodeURIComponent(workflowRunId)}/events?user=${encodeURIComponent(user)}&include_state_snapshot=true`;

  console.info("[resume] requesting", url);
  let resp: Response;
  try {
    resp = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` }, signal });
  } catch (error) {
    console.info("[resume] fetch error", error instanceof Error ? error.message : error);
    return { ok: false, finished: false, error: error instanceof Error ? error.message : "Network error" };
  }
  console.info("[resume] status", resp.status, "| hasBody", !!resp.body);
  if (!resp.ok || !resp.body) {
    const body = await resp.text().catch(() => "");
    return { ok: false, finished: false, status: resp.status, error: body.slice(0, 150) };
  }

  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finished = false;
  const startedAt = Date.now();
  const eventCounts: Record<string, number> = {};

  const emit = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) return;
    try {
      const evt = JSON.parse(trimmed.slice(5).trim()) as {
        event?: string;
        answer?: string;
      };
      if (evt.event) eventCounts[evt.event] = (eventCounts[evt.event] ?? 0) + 1;
      const outcome = reduceWorkflowEvent(evt.event ?? "", evt.answer ?? "");
      if (outcome.reset !== undefined) handlers.onReset(outcome.reset);
      if (outcome.delta !== undefined) handlers.onDelta(outcome.delta);
      if (outcome.finished) finished = true;
    } catch {
      // 忽略无法解析的行
    }
  };

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, idx).replace(/\r$/, "");
        buffer = buffer.slice(idx + 1);
        if (line) emit(line);
      }
    }
    if (buffer.trim()) emit(buffer);
    console.info("[resume] eof", { elapsedMs: Date.now() - startedAt, eventCounts, finished });
  } catch (error) {
    console.info("[resume] read interrupted", {
      elapsedMs: Date.now() - startedAt,
      eventCounts,
      finished,
      reason: error instanceof Error ? error.message : "aborted"
    });
    return { ok: true, finished, error: error instanceof Error ? error.message : "Aborted" };
  }
  return { ok: true, finished };
};