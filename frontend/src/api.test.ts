import { beforeEach, describe, expect, it } from "vite-plus/test";
import { clearTokens, getTokens, setTokens } from "./api";
import type { Tokens } from "./types";

const SAMPLE: Tokens = { access: "a", refresh: "r" };

describe("token storage", () => {
  beforeEach(() => {
    clearTokens();
  });

  it("returns null when nothing is stored", () => {
    expect(getTokens()).toBeNull();
  });

  it("stores and retrieves tokens", () => {
    setTokens(SAMPLE);
    expect(getTokens()).toEqual(SAMPLE);
  });

  it("clears stored tokens", () => {
    setTokens(SAMPLE);
    clearTokens();
    expect(getTokens()).toBeNull();
  });
});
