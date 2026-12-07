import { describe, expect, it, vi } from "vitest";
import RootLayout from "./layout";

vi.mock("next/font/google", () => ({
  Hanken_Grotesk: vi.fn((options: { variable: string }) => ({ variable: options.variable })),
  JetBrains_Mono: vi.fn((options: { variable: string }) => ({ variable: options.variable })),
}));

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

function htmlClassNames(): string[] {
  const htmlElement = RootLayout({ children: null });
  return String(htmlElement.props.className).split(" ");
}

describe("RootLayout fonts", () => {
  it("puts the Hanken Grotesk variable on the html element", () => {
    expect(htmlClassNames()).toContain("--font-hanken-grotesk");
  });

  it("puts the JetBrains Mono variable on the html element", () => {
    expect(htmlClassNames()).toContain("--font-jetbrains-mono");
  });

  it("no longer loads Atkinson Hyperlegible or Geist", () => {
    const names = htmlClassNames();
    expect(names.some((name) => name.includes("atkinson"))).toBe(false);
    expect(names.some((name) => name.includes("geist"))).toBe(false);
  });
});
