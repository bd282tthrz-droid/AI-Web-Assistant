// 会话历史解析领域函数测试
import { describe, it, expect } from "vitest";
import { parseConversationHistory } from "./conversation-history";

describe("parseConversationHistory", () => {
  it("null / empty → empty array", () => {
    expect(parseConversationHistory(null)).toEqual([]);
    expect(parseConversationHistory("")).toEqual([]);
  });

  it("invalid JSON → empty array", () => {
    expect(parseConversationHistory("not-json")).toEqual([]);
  });

  it("non-array JSON → empty array", () => {
    expect(parseConversationHistory('{"a":1}')).toEqual([]);
    expect(parseConversationHistory("42")).toEqual([]);
  });

  it("valid array → items preserved", () => {
    const items = [{ conversationId: "c1", lastMessage: "hi", timestamp: 1 }];
    expect(parseConversationHistory(JSON.stringify(items))).toEqual(items);
  });

  it("empty array → empty array", () => {
    expect(parseConversationHistory("[]")).toEqual([]);
  });
});