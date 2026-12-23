import { describe, expect, it } from "vitest";
import { secureCsv } from "../lib/secureCsv";

describe("Exports du centre", () => {
  it.each(["=1", "+33", "-2", "@Jean", " \t=2", "\u200B@exemple", "＝1"])("protège %j", (input) => {
    expect(secureCsv([{ input }]).split("\r\n")[1].startsWith('"\u0027')).toBe(true);
  });

  it("préserve les colonnes, les accents et les valeurs nulles", () => {
    expect(secureCsv([{ nom: 'Éric, "Marie"\r\nParis', rang: 0 }, { rang: false, nom: null }]))
      .toBe('"nom","rang"\r\n"Éric, ""Marie"" Paris","0"\r\n"","false"');
  });
});
