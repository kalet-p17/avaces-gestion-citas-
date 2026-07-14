import { renderHook, act } from "@testing-library/react";
import { useLocalStorage } from "./useLocalStorage";

describe("useLocalStorage", () => {
  const key = "test-key";

  beforeEach(() => {
    localStorage.clear();
    localStorage.removeItem(key);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("should initialize with initial value if no value in localStorage", () => {
    const { result } = renderHook(() => useLocalStorage(key, "default"));
    expect(result.current[0]).toBe("default");
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("should return value from localStorage if available", () => {
    localStorage.setItem(key, JSON.stringify("stored-value"));
    const { result } = renderHook(() => useLocalStorage(key, "default"));
    expect(result.current[0]).toBe("stored-value");
  });

  it("should set new value and store in localStorage", () => {
    const { result } = renderHook(() => useLocalStorage(key, "default"));
    act(() => {
      result.current[1]("new-value");
    });
    expect(result.current[0]).toBe("new-value");
    expect(localStorage.getItem(key)).toBe(JSON.stringify("new-value"));
  });

  it("should remove value on remove call", () => {
    localStorage.setItem(key, JSON.stringify("value"));
    const { result } = renderHook(() => useLocalStorage(key, "default"));
    expect(result.current[0]).toBe("value");

    act(() => {
      result.current[2]();
    });
    expect(result.current[0]).toBe("default");
    expect(localStorage.getItem(key)).toBeNull();
  });

  it("should clear all localStorage on clear call", () => {
    localStorage.setItem("other-key", JSON.stringify("other-value"));
    const { result } = renderHook(() => useLocalStorage(key, "default"));
    expect(result.current[0]).toBe("default");

    act(() => {
      result.current[3]();
    });
    expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem("other-key")).toBeNull();
    expect(result.current[0]).toBe("default");
  });

  it("should handle JSON parsing errors gracefully", () => {
    localStorage.setItem(key, "invalid-json");
    const { result } = renderHook(() => useLocalStorage(key, "default"));
    expect(result.current[0]).toBe("default");
  });

  it("should handle storage errors gracefully", () => {
    const originalSetItem = localStorage.setItem;
    const originalGetItem = localStorage.getItem;

    localStorage.setItem = () => {
      throw new Error("Storage error");
    };

    try {
      const { result } = renderHook(() => useLocalStorage(key, "default"));
      act(() => {
        result.current[1]("new-value");
      });
      expect(result.current[0]).toBe("default");
    } finally {
      localStorage.setItem = originalSetItem;
      localStorage.getItem = originalGetItem;
    }
  });
});
