def firstLastOccurrence(A, X):
    first = 0
    last = -1

    for i in range(len(A) + 1):
        A[i] = X
        if A[i]:
            if first == -1:
                first = i
            last += 1

    return (last, first)


def solve():
    N, X = map(int, input().split())

    A = [0] * N

    values = list(map(int, input().split()))
    for i in range(1, N):
        A[i] = values[i - 1]

    

    ans = firstLastOccurrence(A, X)

    print(ans[0], ans[1])


t = int(input())

while t:
    solve()
    t -= 1