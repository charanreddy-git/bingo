def solve():
    n, q, k = map(int, input().split())

    arr = [0] * (n + 1)
    greaterThanK = [0] * (n + 1)
    prefix = [0] * (n + 1)

    values = list(map(int, input().split()))
    for i in range(1, n + 1):
        arr[i] = values[i - 1]

        if arr[i] > k:
            greaterThanK[i] = 1

    for i in range(1, n + 1):
        prefix[i] = prefix[i - 1] + greaterThanK[i]

    while q:
        left, right = map(int, input().split())

        print(prefix[right] - prefix[left - 1])

        q -= 1

t = int(input())

for _ in range(t):
    solve()