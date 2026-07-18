declare module "cubejs" {
  class Cube {
    constructor();
    static initSolver(): void;
    static fromString(facelets: string): Cube;
    static random(): Cube;
    move(moves: string): void;
    asString(): string;
    isSolved(): boolean;
    solve(maxDepth?: number): string;
    randomize(): void;
  }
  export default Cube;
}
