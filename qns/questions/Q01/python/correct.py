def solve():
    rows, cols = map(int, input().split())

    matrix = []
    for _ in range(rows):
        matrix.append(list(map(int, input().split())))

    if rows == 1:
        for j in range(cols):
            print(matrix[0][j], end=" ")

    elif cols == 1:
        for i in range(rows):
            print(matrix[i][0], end=" ")

    else:

        for j in range(cols):
            print(matrix[0][j], end=" ")

        for i in range(1, rows):
            print(matrix[i][cols - 1], end=" ")

        for j in range(cols - 2, -1, -1):
            print(matrix[rows - 1][j], end=" ")

        for i in range(rows - 2, 0, -1):
            print(matrix[i][0], end=" ")

    print()

t = int(input())
for _ in range(t):
    solve()