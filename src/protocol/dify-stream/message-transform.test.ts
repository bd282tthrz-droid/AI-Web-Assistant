// 发送前消息变换纯函数测试
import { describe, it, expect } from "vitest";
import type { ModelMessage } from "ai";
import {
  stripToolCallsFromAssistant,
  extractToolResultMessages,
  truncateFromLastUser,
  prepareModelMessages
} from "./message-transform";

// 测试夹具构造（ModelMessage 为联合类型，直接构造繁琐，使用结构化 cast）
const msg = (obj: Record<string, unknown>): ModelMessage => obj as unknown as ModelMessage;

const userMsg = (text: string) => msg({ role: "user", content: [{ type: "text", text }] });
const toolCallPart = (id: string, name: string) => ({ type: "tool-call", toolCallId: id, toolName: name, args: "{}" });
const toolResultPart = (id: string, name: string, output: unknown) => ({ type: "tool-result", toolCallId: id, toolName: name, output });

describe("stripToolCallsFromAssistant", () => {
  it("removes tool-call parts, keeps text", () => {
    const assistant = msg({
      role: "assistant",
      content: [{ type: "reasoning", text: "thinking..." }, toolCallPart("t1", "click_element"), { type: "text", text: "hi" }]
    });
    const result = stripToolCallsFromAssistant(assistant) as unknown as { content: Array<{ type: string }> };
    expect(result.content.map((p) => p.type)).toEqual(["reasoning", "text"]);
  });

  it("leaves non-assistant messages untouched", () => {
    const u = userMsg("hi");
    expect(stripToolCallsFromAssistant(u)).toBe(u);
  });
});

describe("extractToolResultMessages", () => {
  it("builds a tool message from the last assistant's tool-result parts", () => {
    const messages = [userMsg("a"), msg({ role: "assistant", content: [toolResultPart("t1", "fill_input", "ok")] })];
    const result = extractToolResultMessages(messages);
    expect(result).toHaveLength(1);
    const tool = result[0] as unknown as { role: string; content: Array<{ type: string; toolCallId: string; toolName: string; output: { value: string } }> };
    expect(tool.role).toBe("tool");
    expect(tool.content[0].toolCallId).toBe("t1");
    expect(tool.content[0].toolName).toBe("fill_input");
    expect(tool.content[0].output.value).toBe("ok");
  });

  it("stringifies object output", () => {
    const messages = [msg({ role: "assistant", content: [toolResultPart("t1", "click_element", { ok: 1 })] })];
    const result = extractToolResultMessages(messages);
    const tool = result[0] as unknown as { content: Array<{ output: { value: string } }> };
    expect(tool.content[0].output.value).toBe('{"ok":1}');
  });

  it("returns empty when last assistant has no tool-result", () => {
    const messages = [msg({ role: "assistant", content: [{ type: "text", text: "no tools" }] })];
    expect(extractToolResultMessages(messages)).toHaveLength(0);
  });

  it("returns empty without any assistant message", () => {
    expect(extractToolResultMessages([userMsg("a")])).toHaveLength(0);
  });
});

describe("truncateFromLastUser", () => {
  it("keeps from the last user message onward", () => {
    const messages = [userMsg("a"), msg({ role: "assistant", content: [] }), userMsg("b"), msg({ role: "assistant", content: [] })];
    const result = truncateFromLastUser(messages);
    expect(result).toHaveLength(2);
    expect((result[0] as { role: string }).role).toBe("user");
  });

  it("keeps everything when no user message", () => {
    const messages = [msg({ role: "assistant", content: [] })];
    expect(truncateFromLastUser(messages)).toHaveLength(1);
  });
});

describe("prepareModelMessages", () => {
  it("strips tool-calls, appends tool result, removes assistants, truncates to last user", () => {
    const messages = [
      userMsg("a"),
      msg({
        role: "assistant",
        content: [toolCallPart("t1", "submit_form"), toolResultPart("t1", "submit_form", "done"), { type: "text", text: "hi" }]
      }),
      userMsg("b")
    ];
    const result = prepareModelMessages(messages);
    // 截断到 user b 开始：[user b, tool(补自 user b 之前的 assistant tool-result)]
    expect(result).toHaveLength(2);
    expect((result[0] as { role: string }).role).toBe("user");
    expect((result[1] as { role: string }).role).toBe("tool");
  });

  it("leaves a plain user/assistant convo as user-only", () => {
    const result = prepareModelMessages([userMsg("a"), msg({ role: "assistant", content: [{ type: "text", text: "reply" }] })]);
    expect(result).toHaveLength(1);
    expect((result[0] as { role: string }).role).toBe("user");
  });
});