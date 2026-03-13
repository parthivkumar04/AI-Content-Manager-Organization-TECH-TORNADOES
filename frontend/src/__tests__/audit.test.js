/**
 * @jest-environment jsdom
 */
import { logAudit, getAudit } from "../utils/audit";

describe("audit.js utility", () => {
  beforeEach(() => localStorage.clear());

  it("logs and retrieves audit entries", () => {
    logAudit("create_doc", { file: "test.pdf" });
    const logs = getAudit();
    expect(logs[0].type).toBe("create_doc");
    expect(logs[0].data.file).toBe("test.pdf");
  });

  it("clears all audit logs", () => {
    logAudit("test_action", {});
    localStorage.removeItem("auditLog");
    expect(getAudit()).toEqual([]);
  });
});
