// 动作工具定义领域数据测试
import { describe, it, expect } from "vitest";
import { TOOL_DEFINITIONS, TOOL_DEFINITIONS_JSON, TOOL_USAGE_PROMPT } from "./action-tool-defs";

describe("TOOL_DEFINITIONS", () => {
  it("defines the expected tool set in order", () => {
    const names = TOOL_DEFINITIONS.map((tool) => tool.name);
    expect(names).toEqual([
      "click_element",
      "fill_input",
      "scroll_to",
      "navigate_to",
      "highlight_element",
      "batch_fill",
      "submit_form"
    ]);
  });

  it("tool names are unique", () => {
    const names = TOOL_DEFINITIONS.map((tool) => tool.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("every tool has description and arguments", () => {
    for (const tool of TOOL_DEFINITIONS) {
      expect(tool.description.length).toBeGreaterThan(0);
      expect(Object.keys(tool.arguments).length).toBeGreaterThan(0);
    }
  });
});

describe("TOOL_DEFINITIONS_JSON", () => {
  it("serializes to the same tool list", () => {
    const parsed = JSON.parse(TOOL_DEFINITIONS_JSON) as Array<{ name: string }>;
    expect(parsed.map((tool) => tool.name)).toEqual(TOOL_DEFINITIONS.map((tool) => tool.name));
  });
});

describe("TOOL_USAGE_PROMPT", () => {
  it("mentions every tool so the LLM can call them", () => {
    for (const tool of TOOL_DEFINITIONS) {
      expect(TOOL_USAGE_PROMPT).toContain(`#### ${tool.name}`);
    }
  });
});