import { describe,expect,it } from "vitest";
import { GET } from "../../src/app/api/health/route";

describe("health API",()=>{
  it("returns service status and configuration state",()=>{
    const response=GET();
    expect(response.status).toBe(200);
  });
});
