import os

grid = [
    [9, 1, 8, 2, 10],
    [11, 13, 12, 3, 4],
    [14, 15, 5, 17, 18],
    [6, 19, 20, 22, 23],
    [21, 7, 24, 25, 16]
]

def extract_statement(q_num):
    q_str = f"Q{q_num:02d}"
    path = f"questions/{q_str}/question.md"
    try:
        with open(path, "r") as f:
            lines = f.readlines()
            
        capture = False
        for line in lines:
            if line.strip() == "## Problem Statement":
                capture = True
                continue
            if capture and line.strip() != "":
                return line.strip()
    except Exception as e:
        return str(e)
    return "N/A"

with open("bingo.md", "w") as out:
    out.write("# Bug Bingo\n\n")
    out.write("| Col 1 | Col 2 | Col 3 | Col 4 | Col 5 |\n")
    out.write("|---|---|---|---|---|\n")
    for row in grid:
        out_row = []
        for cell in row:
            stmt = extract_statement(cell)
            out_row.append(f"**Q{cell:02d}**: {stmt}")
        out.write("| " + " | ".join(out_row) + " |\n")

print("Generated bingo.md")
