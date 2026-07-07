def solve():
    N = int(input())

    A = []

    for _ in range(N):
        A.append(list(map(int, input().split())))

    for i in range(N):
        A[i][i], A[i][N - 1 - i] = A[i][N - 1 - i], A[i][i]

    for i in range(N):
        for j in range(N):
            print(A[i][j], end=" ")
        print()

t = int(input())

for _ in range(t):
    solve()