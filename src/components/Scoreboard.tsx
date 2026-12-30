type Scores = {
    X: number;
    O: number;
};

type ScoreboardProps = {
    scores: Scores;
    yourSymbol: "X" | "O" | null;
};

export function Scoreboard({ scores, yourSymbol }: ScoreboardProps) {
    return (
        <div
            aria-label="Round scores"
            className="flex w-full items-center justify-center gap-8 border-y border-dashed border-(--color-grid) py-3"
        >
            <p className={yourSymbol === "X" ? "font-bold" : ""}>
                X <span className="font-sans">{scores.X}</span>
            </p>
            <span aria-hidden="true" className="text-(--color-grid)">
                :
            </span>
            <p className={yourSymbol === "O" ? "font-bold" : ""}>
                O <span className="font-sans">{scores.O}</span>
            </p>
        </div>
    );
}
