import type { Theme } from "../types/Screen";

export const getSavedTheme = (): Theme => {
    const savedTheme = localStorage.getItem("data-theme");
    return savedTheme === "dark" ? "dark" : "light";
};
