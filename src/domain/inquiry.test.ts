// 询价领域函数测试
import { describe, it, expect } from "vitest";
import {
  validateInquiryEmail,
  validateInquiryDescription,
  findTargetField,
  extractServerError,
  INQUIRY_OVERRIDE_SPECS
} from "./inquiry";

describe("validateInquiryEmail", () => {
  it("empty → required error", () => {
    expect(validateInquiryEmail("")).toBe("Email address is required");
    expect(validateInquiryEmail("   ")).toBe("Email address is required");
  });

  it("invalid format → format error", () => {
    expect(validateInquiryEmail("not-an-email")).toBe("Please enter a valid email address");
    expect(validateInquiryEmail("a@b")).toBe("Please enter a valid email address");
  });

  it("valid → null", () => {
    expect(validateInquiryEmail("user@example.com")).toBeNull();
    expect(validateInquiryEmail(" a.b+tag@sub.domain.com ")).toBeNull();
  });
});

describe("validateInquiryDescription", () => {
  it("empty → required error", () => {
    expect(validateInquiryDescription("")).toBe("Description is required");
    expect(validateInquiryDescription("   ")).toBe("Description is required");
  });

  it("non-empty → null", () => {
    expect(validateInquiryDescription("I need metabolomics services")).toBeNull();
  });
});

describe("findTargetField", () => {
  const fields = new Map([
    ["inquiry.Name", "John"],
    ["inquiry.Email", "j@example.com"],
    ["inquiry.Topic", "Metabolomics"],
    ["inquiry.Description", ""],
    ["user_email", "x@y.com"],
    ["phone_number", "123"]
  ]);

  it("exact host name match wins", () => {
    expect(findTargetField(fields, INQUIRY_OVERRIDE_SPECS.email)).toBe("inquiry.Email");
    expect(findTargetField(fields, INQUIRY_OVERRIDE_SPECS.name)).toBe("inquiry.Name");
    expect(findTargetField(fields, INQUIRY_OVERRIDE_SPECS.topic)).toBe("inquiry.Topic");
    expect(findTargetField(fields, INQUIRY_OVERRIDE_SPECS.message)).toBe("inquiry.Description");
  });

  it("keyword fallback when exact name absent", () => {
    expect(findTargetField(new Map([["user_email", "x@y.com"]]), INQUIRY_OVERRIDE_SPECS.email)).toBe("user_email");
    expect(findTargetField(new Map([["phone_number", "123"]]), INQUIRY_OVERRIDE_SPECS.phone)).toBe("phone_number");
  });

  it("returns null when no match", () => {
    expect(findTargetField(new Map(), INQUIRY_OVERRIDE_SPECS.phone)).toBeNull();
    expect(findTargetField(new Map([["foo", "1"]]), INQUIRY_OVERRIDE_SPECS.email)).toBeNull();
  });
});

describe("extractServerError", () => {
  it("extracts text from field-validation-error span", () => {
    const html = '<span class="field-validation-error">The Description field is required.</span>';
    expect(extractServerError(html)).toBe("The Description field is required.");
  });

  it("returns null when no validation error marker", () => {
    expect(extractServerError("<html><body>ok</body></html>")).toBeNull();
    expect(extractServerError("")).toBeNull();
  });

  it("returns null for single-char error content (below match threshold)", () => {
    expect(extractServerError('<span class="field-validation-error">x</span>')).toBeNull();
  });
});

describe("INQUIRY_OVERRIDE_SPECS", () => {
  it("covers every InquiryPayload key", () => {
    expect(Object.keys(INQUIRY_OVERRIDE_SPECS).sort()).toEqual(["email", "message", "name", "phone", "topic"]);
  });
});