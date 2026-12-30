export function TitleScreen() {
    return (
        <>
            <div
                className="title-marquee title-marquee-left"
                aria-hidden="true"
            >
                {Array.from({ length: 4 }, (_, index) => (
                    <span key={index}>tic tac toe tic tac toe</span>
                ))}
            </div>
            <div
                className="title-marquee title-marquee-right"
                aria-hidden="true"
            >
                {Array.from({ length: 4 }, (_, index) => (
                    <span key={index}>tic tac toe tic tac toe</span>
                ))}
            </div>
            <div className="flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-6 px-8 sm:px-16">
                <div
                    className="title-logo w-full max-w-[40rem]"
                    role="img"
                    aria-label="Tic Tac Toe"
                />
                <p className="text-center text-[1.5rem]">
                    Tap or press Enter to start
                </p>
            </div>
        </>
    );
}
