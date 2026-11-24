// 断点续传凭证解析领域函数测试
import { describe, it, expect } from "vitest";
import { parsePendingTurn } from "./resume-credential";

describe("parsePendingTurn", () => {
  it("null / empty → null", () => {
    expect(parsePendingTurn(null)).toBeNull();
    expect(parsePendingTurn("")).toBeNull();
  });

  it("invalid JSON → null", () => {
    expect(parsePendingTurn("not-json")).toBeNull();
    expect(parsePendingTurn("{broken")).toBeNull();
  });

  it("shape mismatch → null", () => {
    expect(parsePendingTurn("{}")).toBeNull();
    expect(parsePendingTurn('{"userText":"hi"}')).toBeNull();
    expect(parsePendingTurn('{"sentAt":123}')).toBeNull();
    expect(parsePendingTurn("[]")).toBeNull();
  });

  it("valid shape → parsed credential (optional ids preserved)", () => {
    expect(parsePendingTurn('{"userText":"hi","sentAt":123}')).toEqual({ userText: "hi", sentAt: 123 });
    expect(parsePendingTurn('{"workflowRunId":"run1","conversationId":"c1","userText":"hi","sentAt":123}')).toEqual({
      workflowRunId: "run1",
      conversationId: "c1",
      userText: "hi",
      sentAt: 123
    });
  });
});