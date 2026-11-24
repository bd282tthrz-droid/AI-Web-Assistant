// 页面总结判定领域函数测试
import { describe, it, expect } from "vitest";
import { isSummaryRequest, MESSAGE_TYPE_PAGE_SUMMARY, SUMMARY_PROMPT } from "./summary";

describe("isSummaryRequest", () => {
  it("returns true for English keywords (case-insensitive)", () => {
    expect(isSummaryRequest("please summarize this page", undefined)).toBe(true);
    expect(isSummaryRequest("Can you summarise?", undefined)).toBe(true);
    expect(isSummaryRequest("SUMMARIZE the article", undefined)).toBe(true);
    expect(isSummaryRequest("give me a summary of this page", undefined)).toBe(true);
  });

  it("returns true for Chinese keywords", () => {
    expect(isSummaryRequest("帮我总结这个页面", undefined)).toBe(true);
    expect(isSummaryRequest("页面摘要", undefined)).toBe(true);
    expect(isSummaryRequest("概括一下", undefined)).toBe(true);
    expect(isSummaryRequest("页面总结", undefined)).toBe(true);
    expect(isSummaryRequest("分析页面内容", undefined)).toBe(true);
  });

  it("returns true when explicit marker type is present even without keywords", () => {
    expect(isSummaryRequest("hello", MESSAGE_TYPE_PAGE_SUMMARY)).toBe(true);
    expect(isSummaryRequest("", MESSAGE_TYPE_PAGE_SUMMARY)).toBe(true);
  });

  it("returns false for ordinary text without marker", () => {
    expect(isSummaryRequest("what is the price?", undefined)).toBe(false);
    expect(isSummaryRequest("contact us", undefined)).toBe(false);
    expect(isSummaryRequest("", undefined)).toBe(false);
  });

  it("returns false when explicit type is not the summary marker", () => {
    expect(isSummaryRequest("hello", "other-type")).toBe(false);
  });
});

describe("SUMMARY_PROMPT", () => {
  it("is a non-empty prompt", () => {
    expect(SUMMARY_PROMPT.length).toBeGreaterThan(20);
  });
});