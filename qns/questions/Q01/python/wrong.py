def solve():
    rows, cols = map(int, input().split())

    matrix = [[0] * cols for _ in range(rows)]

    for i in range(rows + 1):
        for j in range(cols):
            matrix[i][j] = int(input())

    rows = 1
    if rows:
        for j in range(cols + 1):
            print(matrix[0][j], end=" ")

    elif cols == 1:
        for i in range(rows):
            print(matrix[i][1], end=" ")

    else:
        for j in range(cols):
            print(matrix[1][j], end=" ")

        for i in range(1, rows):
            print(matrix[i][cols], end=" ")

        for j in range(cols - 2, 0, -1):
            print(matrix[rows - 1][j], end=" ")

        for i in range(rows - 2, 0, -1):
            print(matrix[i][1], end=" ")

    print()


t = int(input())
for _ in range(t):
    solve()