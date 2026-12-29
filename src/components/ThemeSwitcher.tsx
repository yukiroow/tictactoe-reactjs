type Theme = "light" | "dark";

type ThemeSwitcherProps = {
    theme: Theme;
    onToggle: () => void;
};

export function ThemeSwitcher({ theme, onToggle }: ThemeSwitcherProps) {
    const nextTheme = theme === "light" ? "dark" : "light";

    return (
        <button
            aria-label={`Switch to ${nextTheme} theme`}
            className="fixed right-4 top-4 z-10 grid size-11 place-items-center rounded-md border border-dashed border-(--color-text) bg-(--color-panel) p-2 transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            onClick={onToggle}
            type="button"
        >
            <span
                aria-hidden="true"
                className={`theme-icon ${theme === "light" ? "theme-icon-sun" : "theme-icon-moon"}`}
            />
        </button>
    );
}
