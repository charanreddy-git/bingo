def firstLastOccurrence(A, X):
    first = -1
    last = -1

    for i in range(len(A)):
        if A[i] == X:
            if first == -1:
                first = i
            last = i

    return first, last

def solve():
    N, X = map(int, input().split())

    A = list(map(int, input().split()))

    ans = firstLastOccurrence(A, X)

    print(ans[0], ans[1])

t = int(input())

for _ in range(t):
    solve()