import { describe, expect, it } from "vitest";
import { type Find, FINDS, Notebook, PLACES } from "../src/finds.ts";

const all: readonly Find[] = FINDS;
const memory = (start: Record<string, string> = {}) => {
  const kept = { ...start };
  return { kept, getItem: (k: string) => kept[k] ?? null, setItem: (k: string, v: string) => void (kept[k] = v) };
};

describe("things to find", () => {
  it("has a set for every city, each with somewhere to eat", () => {
    for (const place of Object.keys(PLACES)) {
      const here = all.filter((f) => f.place === place);
      expect(here.length).toBeGreaterThanOrEqual(8);
      expect(here.some((f) => f.menu)).toBe(true);
    }
    expect(new Set(all.map((f) => f.id)).size).toBe(all.length);
  });

  it("says where every fact comes from, and names each thing in Urdu", () => {
    for (const f of all) {
      expect(f.source.url).toMatch(/^https:\/\//);
      expect(f.urdu).toMatch(/^[\u0600-\u06ff\s]+$/);
    }
  });

  it("never shows a price without the date it was listed", () => {
    for (const { menu } of all) {
      if (!menu) continue;
      expect(menu.priced).toMatch(/20\d\d$/);
      expect(menu.dishes.length).toBeGreaterThanOrEqual(2);
      for (const d of menu.dishes) expect(d.price).toBeGreaterThan(0);
    }
  });
});

describe("the notebook", () => {
  it("remembers what was found, once each", () => {
    const shelf = memory();
    const book = new Notebook(shelf);
    book.add("owlet");
    book.add("owlet");
    expect(book.size).toBe(1);
    const later = new Notebook(shelf);
    expect(later.has("owlet")).toBe(true);
    expect(later.has("kite")).toBe(false);
  });

  it.each(["{", "null", "7", '{"a":1}', '["unicorn", 4]'])("starts empty from a damaged save: %s", (saved) => {
    expect(new Notebook(memory({ "haveli-found": saved })).size).toBe(0);
  });

  it("still works when the browser won't store anything", () => {
    const no = () => {
      throw new Error("blocked");
    };
    for (const shelf of [null, { getItem: no, setItem: no }]) {
      const book = new Notebook(shelf);
      book.add("kite");
      expect(book.has("kite")).toBe(true);
    }
  });
});
