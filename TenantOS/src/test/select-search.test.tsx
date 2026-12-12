import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { filterSelectOptions } from "@/lib/select-search";

describe("searchable select options", () => {
  const options = [
    createElement("option", { key: "kolkata", value: "kolkata" }, "Kolkata"),
    createElement("option", { key: "kochi", value: "kochi" }, "Kochi"),
    createElement("option", { key: "mumbai", value: "mumbai" }, "Mumbai"),
  ];

  it("shows options whose labels start with the typed prefix, ignoring case", () => {
    expect(filterSelectOptions(options, "k").count).toBe(2);
  });

  it("does not include matches that only contain the search text", () => {
    expect(filterSelectOptions(options, "olk").count).toBe(0);
  });

  it("shows all options when the search is empty", () => {
    expect(filterSelectOptions(options, "").count).toBe(3);
  });
});
