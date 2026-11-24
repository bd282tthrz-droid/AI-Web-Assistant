// 续传事件状态机领域函数测试
import { describe, it, expect } from "vitest";
import { reduceWorkflowEvent } from "./workflow-events";

describe("reduceWorkflowEvent", () => {
  it("message_replace resets with full answer", () => {
    expect(reduceWorkflowEvent("message_replace", "full text")).toEqual({ finished: false, reset: "full text" });
  });

  it("message appends a delta", () => {
    expect(reduceWorkflowEvent("message", "delta")).toEqual({ finished: false, delta: "delta" });
  });

  it("message_end finishes the turn", () => {
    expect(reduceWorkflowEvent("message_end", "")).toEqual({ finished: true });
  });

  it("workflow_finished also finishes the turn", () => {
    expect(reduceWorkflowEvent("workflow_finished", "")).toEqual({ finished: true });
  });

  it("unknown / other events have no side effects", () => {
    expect(reduceWorkflowEvent("workflow_started", "")).toEqual({ finished: false });
    expect(reduceWorkflowEvent("node_started", "x")).toEqual({ finished: false });
    expect(reduceWorkflowEvent("", "")).toEqual({ finished: false });
  });

  it("does not mutate inputs (pure)", () => {
    const first = reduceWorkflowEvent("message", "delta");
    const second = reduceWorkflowEvent("message", "delta");
    expect(first).toEqual(second);
  });
});