import { describe, expect, it } from "vitest"
import en from "../messages/en.json"
import ja from "../messages/ja.json"
import ko from "../messages/ko.json"
import vi from "../messages/vi.json"
import zh from "../messages/zh.json"

type Dict = Record<string, unknown>

function collectKeys(obj: Dict, prefix = ""): string[] {
  const keys: string[] = []
  for (const [k, v] of Object.entries(obj)) {
    const next = prefix ? `${prefix}.${k}` : k
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Dict, next))
    } else {
      keys.push(next)
    }
  }
  return keys.sort()
}

describe("shortlist namespace parity", () => {
  const enKeys = collectKeys((en as Dict).shortlist as Dict)
  for (const [name, dict] of [
    ["vi", vi],
    ["zh", zh],
    ["ko", ko],
    ["ja", ja],
  ] as const) {
    it(`${name} has identical shortlist.* keys to en`, () => {
      const k = collectKeys(((dict as Dict).shortlist ?? {}) as Dict)
      expect(k).toEqual(enKeys)
    })
  }
})
