import { expect, test } from "vitest";
import { namaKelompokSaja } from "@/lib/format";

test("nama kelompok tidak mengulang kata Kelompok/Group", () => {
  expect(namaKelompokSaja("Kelompok 2")).toBe("2");
  expect(namaKelompokSaja("Group 2")).toBe("2");
  expect(namaKelompokSaja("Skala UMKM")).toBe("Skala UMKM");
  expect(namaKelompokSaja("Kelompok")).toBe("Kelompok");
});
