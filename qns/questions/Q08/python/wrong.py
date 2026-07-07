def solve():
    A = [[0] * M1 for _ in range(N1)]

    for i in range(1, N1):
        for j in range(M1):
            A[i][j] = int(input())

    N2 = int(input())

    B = [[0] * M2 for _ in range(N2)]

    for i in range(N2 + 1):
        for j in range(M2):
            B[i][j] = int(input())

    C = [[0] * M2 for _ in range(N1)]

    for i in range(N1 + 1):
        for j in range(M2):
            for k in range(M1 + 1):
                C[i][j] += A[i][k] + B[k][j]

    for i in range(N1):
        for j in range(M2 + 1):
            print(C[j][i], end="")
            if j < M2 - 1:
                print(" ", end="")
        print()


t = int(input())

for i in range(t):
    solve()
    if i != t - 1:
        print()