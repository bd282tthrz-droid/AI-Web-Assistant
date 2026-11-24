// 用户资料解析领域函数测试
import { describe, it, expect } from "vitest";
import { parseUserProfile } from "./user-profile";

describe("parseUserProfile", () => {
  it("null / empty → empty object", () => {
    expect(parseUserProfile(null)).toEqual({});
    expect(parseUserProfile("")).toEqual({});
  });

  it("invalid JSON → empty object", () => {
    expect(parseUserProfile("not-json")).toEqual({});
  });

  it("non-object values → empty object", () => {
    expect(parseUserProfile('"str"')).toEqual({});
    expect(parseUserProfile("42")).toEqual({});
    expect(parseUserProfile("[]")).toEqual({});
  });

  it("valid object with partial fields → preserved", () => {
    expect(parseUserProfile('{"email":"a@b.com","name":"John"}')).toEqual({ email: "a@b.com", name: "John" });
    expect(parseUserProfile('{"phone":"138"}')).toEqual({ phone: "138" });
  });

  it("empty object → empty object", () => {
    expect(parseUserProfile("{}")).toEqual({});
  });
});