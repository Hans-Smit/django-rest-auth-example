import { beforeEach, describe, expect, it } from "vite-plus/test";
import { clearTokens, getTokens, setTokens } from "./api";

describe("token storage", () => {
  beforeEach(() => {
    clearTokens();
  });

  it("returns null when nothing is stored", () => {
    expect(getTokens()).toBeNull();
  });

  it("stores and retrieves tokens", () => {
    setTokens({ access: "a", refresh: "r" });
    expect(getTokens()).toEqual({ access: "a", refresh: "r" });
  });

  it("clears stored tokens", () => {
    setTokens({ access: "a", refresh: "r" });
    clearTokens();
    expect(getTokens()).toBeNull();
  });
});
