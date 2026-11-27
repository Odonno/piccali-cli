import { createAtom } from "@tanstack/store";

export const searchQueryAtom = createAtom("");
export const searchIsOpenAtom = createAtom(false);
export const searchActiveIndexAtom = createAtom(0);
