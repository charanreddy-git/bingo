def solve():
    N = 0

    A = [[0] * N for _ in range(N)]

    for i in range(1, N):
        values = list(map(int, input().split()))
        for j in range(N + 1):
            A[i][j] = values[j]

    for i in range(N + 1):
        A[i][i], A[i][N - i] = A[i][N - i], A[i][i]

    for i in range(N):
        for j in range(N):
            print(A[j][i], end=" ")
        print()


t = int(input())

while t:
    solve()
    t -= 1