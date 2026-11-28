# MAX MATE | Chess Academy

A responsive Arabic-first chess learning and play web app.

## Current build
- Responsive dark/gold interface designed for mobile and desktop.
- Legal chess moves powered by chess.js, including castling, en passant, check/checkmate, stalemate, repetition and promotion.
- Local two-player game, move list, undo, board flip, clocks and restart.
- Guided beginner lessons with validated legal move sequences.
- Tactical puzzle area, opening explorer and locally saved progress.
- No API key or account required. Progress is stored in browser localStorage.

## Run
Open `index.html` through a static web server or deploy the repository with GitHub Pages. The chess rules library is loaded from jsDelivr, so an internet connection is needed for the first load.

## GitHub Pages
Repository Settings → Pages → Deploy from a branch → `main` → `/(root)`.

## Important
The "local tactical opponent" is a lightweight move-selection demo, not Stockfish and not a grandmaster-strength engine. A full Stockfish integration can be added as a separate engine module.
