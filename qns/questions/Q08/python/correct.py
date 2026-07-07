def solve():
    n1, m1 = map(int, input().split())

    A = [list(map(int, input().split())) for _ in range(n1)]

    n2, m2 = map(int, input().split())

    B = [list(map(int, input().split())) for _ in range(n2)]

    C = [[0] * m2 for _ in range(n1)]

    for i in range(n1):
        for j in range(m2):
            for k in range(m1):
                C[i][j] += A[i][k] * B[k][j]

    for i in range(n1):
        print(*C[i])

t = int(input())

for i in range(t):
    solve()
    if i != t - 1:
        print()