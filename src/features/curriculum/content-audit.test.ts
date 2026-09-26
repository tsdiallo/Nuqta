import { describe, expect, it } from "vitest";
import raw from "../../../public/data/curriculum_arabe.json";
import { buildCurriculumIndex } from "./indexer";
import { parseCurriculum } from "./schema";

const curriculum = parseCurriculum(raw);
const index = buildCurriculumIndex(curriculum);
const serialized = JSON.stringify(raw);

const protectedLetters = [{"lettre":"ا","nom_arabe":"أَلِف","formes":{"isolee":"ا","initiale":"ا","mediane":"ـا","finale":"ـا"}},{"lettre":"ب","nom_arabe":"بَاء","formes":{"isolee":"ب","initiale":"بـ","mediane":"ـبـ","finale":"ـب"}},{"lettre":"ت","nom_arabe":"تَاء","formes":{"isolee":"ت","initiale":"تـ","mediane":"ـتـ","finale":"ـت"}},{"lettre":"ث","nom_arabe":"ثَاء","formes":{"isolee":"ث","initiale":"ثـ","mediane":"ـثـ","finale":"ـث"}},{"lettre":"ج","nom_arabe":"جِيم","formes":{"isolee":"ج","initiale":"جـ","mediane":"ـجـ","finale":"ـج"}},{"lettre":"ح","nom_arabe":"حَاء","formes":{"isolee":"ح","initiale":"حـ","mediane":"ـحـ","finale":"ـح"}},{"lettre":"خ","nom_arabe":"خَاء","formes":{"isolee":"خ","initiale":"خـ","mediane":"ـخـ","finale":"ـخ"}},{"lettre":"د","nom_arabe":"دَال","formes":{"isolee":"د","initiale":"د","mediane":"ـد","finale":"ـد"}},{"lettre":"ذ","nom_arabe":"ذَال","formes":{"isolee":"ذ","initiale":"ذ","mediane":"ـذ","finale":"ـذ"}},{"lettre":"ر","nom_arabe":"رَاء","formes":{"isolee":"ر","initiale":"ر","mediane":"ـر","finale":"ـر"}},{"lettre":"ز","nom_arabe":"زَاي","formes":{"isolee":"ز","initiale":"ز","mediane":"ـز","finale":"ـز"}},{"lettre":"س","nom_arabe":"سِين","formes":{"isolee":"س","initiale":"سـ","mediane":"ـسـ","finale":"ـس"}},{"lettre":"ش","nom_arabe":"شِين","formes":{"isolee":"ش","initiale":"شـ","mediane":"ـشـ","finale":"ـش"}},{"lettre":"ص","nom_arabe":"صَاد","formes":{"isolee":"ص","initiale":"صـ","mediane":"ـصـ","finale":"ـص"}},{"lettre":"ض","nom_arabe":"ضَاد","formes":{"isolee":"ض","initiale":"ضـ","mediane":"ـضـ","finale":"ـض"}},{"lettre":"ط","nom_arabe":"طَاء","formes":{"isolee":"ط","initiale":"طـ","mediane":"ـطـ","finale":"ـط"}},{"lettre":"ظ","nom_arabe":"ظَاء","formes":{"isolee":"ظ","initiale":"ظـ","mediane":"ـظـ","finale":"ـظ"}},{"lettre":"ع","nom_arabe":"عَيْن","formes":{"isolee":"ع","initiale":"عـ","mediane":"ـعـ","finale":"ـع"}},{"lettre":"غ","nom_arabe":"غَيْن","formes":{"isolee":"غ","initiale":"غـ","mediane":"ـغـ","finale":"ـغ"}},{"lettre":"ف","nom_arabe":"فَاء","formes":{"isolee":"ف","initiale":"فـ","mediane":"ـفـ","finale":"ـف"}},{"lettre":"ق","nom_arabe":"قَاف","formes":{"isolee":"ق","initiale":"قـ","mediane":"ـقـ","finale":"ـق"}},{"lettre":"ك","nom_arabe":"كَاف","formes":{"isolee":"ك","initiale":"كـ","mediane":"ـكـ","finale":"ـك"}},{"lettre":"ل","nom_arabe":"لَام","formes":{"isolee":"ل","initiale":"لـ","mediane":"ـلـ","finale":"ـل"}},{"lettre":"م","nom_arabe":"مِيم","formes":{"isolee":"م","initiale":"مـ","mediane":"ـمـ","finale":"ـم"}},{"lettre":"ن","nom_arabe":"نُون","formes":{"isolee":"ن","initiale":"نـ","mediane":"ـنـ","finale":"ـن"}},{"lettre":"ه","nom_arabe":"هَاء","formes":{"isolee":"ه","initiale":"هـ","mediane":"ـهـ","finale":"ـه"}},{"lettre":"و","nom_arabe":"وَاو","formes":{"isolee":"و","initiale":"و","mediane":"ـو","finale":"ـو"}},{"lettre":"ي","nom_arabe":"يَاء","formes":{"isolee":"ي","initiale":"يـ","mediane":"ـيـ","finale":"ـي"}}];

describe("audited curriculum content", () => {
  it("contains all eight requested correction families", () => {
    expect(serialized).not.toMatch(/shams|shabâb|shahîd|shay(?:'oun|oun|'an)/);
    for (const value of ["chams", "chabâb", "chahîd", "chay'oun"]) expect(serialized).toContain(value);
    expect(serialized).toContain("Lettres 11 à 20 (ز → ف)");
    expect(serialized).toContain("Lettres 21 à 28 (ق → ي)");
    expect(serialized).toContain("w / oû");
    expect(serialized).not.toContain("w / ou");

    const alifs = index.letterEntries.filter((letter) => letter.lettre === "ا");
    expect(alifs).not.toHaveLength(0);
    expect(alifs.every((letter) => letter.prononciation === "voyelle longue « â » (et support de la hamza en début de mot) ; le coup de glotte est la hamza ء, enseignée plus tard")).toBe(true);

    const ana = index.letterEntries.flatMap((letter) => letter.exemples).filter((example) => example.ar === "أَنَا");
    expect(ana).not.toHaveLength(0);
    expect(ana.every((example) => example.sens === "je")).toBe(true);
    expect(serialized).toContain("Une lettre non-attachable n'a que la forme isolée/initiale et médiane/finale (ex : د / ـد).");

    const wasl = index.lessons.get("n13u3l1");
    expect(JSON.stringify(wasl)).toContain("الْحَمْدُ");
    expect(JSON.stringify(wasl)).toContain("اللَّهُمَّ");
    expect(JSON.stringify(wasl)).not.toContain("اَلْحَمْدُ");
    expect(JSON.stringify(wasl)).not.toContain("اَللَّهُمَّ");

    // Verse 1:6 is the imported text (ٱلْمُسْتَقِيمَ); its transliteration keeps the final a.
    const mustaqim = [...index.exercises.values()].filter((exercise) => exercise.coran === "1:6");
    expect(mustaqim).not.toHaveLength(0);
    expect(JSON.stringify(mustaqim)).not.toMatch(/l-moustaqîm(?!a)/);
  });

  it("preserves the expert-validated alphabet and pronunciation invariants", () => {
    const actual = new Map(index.letterEntries.map((letter) => [letter.lettre, { lettre: letter.lettre, nom_arabe: letter.nom_arabe, formes: letter.formes }]));
    expect([...actual.values()]).toEqual(protectedLetters);

    const solar = [..."تثدذرزسشصضطظلن"];
    const lunar = [..."بجحخعغقفكمهويء"];
    expect(new Set(solar).size).toBe(14);
    expect(new Set(lunar).size).toBe(14);
    expect(solar.filter((letter) => lunar.includes(letter))).toEqual([]);
    expect(serialized).toContain("ت ث د ذ ر ز س ش ص ض ط ظ ل ن");
    expect(serialized).toContain("ب ج ح خ ع غ ق ف ك م ه و ي ء");
    expect(serialized).toContain("ra's");
    expect(serialized).toContain("`ayn");
  });

  it("gives each of the 28 letters its own id, so progress and sessions never mix two letters", () => {
    const lettersById = new Map<string, Set<string>>();
    for (const letter of index.letterEntries) lettersById.set(letter.id, (lettersById.get(letter.id) ?? new Set()).add(letter.lettre));
    expect(lettersById.size).toBe(28);
    expect([...lettersById.values()].every((letters) => letters.size === 1)).toBe(true);
  });

  it("describes the ten Arabic-Indic digits in order, apart from the audited letters", () => {
    const digits = [...index.lessons.values()].flatMap((lesson) => lesson.chiffres);
    expect(digits.map((digit) => digit.chiffre).join("")).toBe("٠١٢٣٤٥٦٧٨٩");
    expect(digits.map((digit) => digit.valeur)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(digits.every((digit) => /\p{Script=Arabic}/u.test(digit.nom_arabe) && digit.translitteration.length > 0)).toBe(true);
  });
});
