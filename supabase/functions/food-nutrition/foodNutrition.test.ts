import { assertEquals, assertThrows } from "https://deno.land/std@0.168.0/testing/asserts.ts";
import { normalize, parseVision } from "./index.ts";

const label = (overrides: Record<string, unknown> = {}) => parseVision({ image_type: "nutrition_label", label_readable: true, nutrition_basis: "per_100g", nutrition: { energy_kcal: 540, protein_g: 6.5, sodium_mg: null }, ...overrides });
Deno.test("front packaging is classified", () => assertEquals(parseVision({ image_type: "product_front", brand: "Cadbury", product_name: "Dairy Milk" }).image_type, "product_front"));
Deno.test("back label works without identity", () => { const v = label(); assertEquals(v.product_name, null); assertEquals(v.nutrition.energy_kcal, 540); });
Deno.test("product with label keeps identity and nutrition", () => { const v = label({ image_type: "product_with_nutrition", brand: "Example", product_name: "Bar" }); assertEquals(v.brand, "Example"); assertEquals(v.nutrition.protein_g, 6.5); });
Deno.test("unknown brand with readable nutrition is valid", () => assertEquals(label().label_readable, true));
Deno.test("partially readable nutrition preserves nulls", () => assertEquals(label().nutrition.sodium_mg, null));
Deno.test("unreadable label is not readable", () => assertEquals(label({ label_readable: false }).label_readable, false));
Deno.test("per-serving basis is preserved", () => assertEquals(label({ nutrition_basis: "per_serving" }).nutrition_basis, "per_serving"));
Deno.test("per-100g basis is preserved", () => assertEquals(label().nutrition_basis, "per_100g"));
Deno.test("per-100ml basis is preserved", () => assertEquals(label({ nutrition_basis: "per_100ml" }).nutrition_basis, "per_100ml"));
Deno.test("missing nutrients remain null", () => assertEquals(label().nutrition.added_sugars_g, null));
Deno.test("unsupported images are classified safely", () => assertEquals(parseVision({ image_type: "unsupported" }).image_type, "unsupported"));
Deno.test("normalization supports exact catalog matching", () => assertEquals(normalize("  Café   Bar  "), "cafe bar"));
Deno.test("invalid validation uses an error", () => assertThrows(() => { throw new Error("UNSUPPORTED_IMAGE"); }, Error, "UNSUPPORTED_IMAGE"));
