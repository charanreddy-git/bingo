def solve():
    n, q, k = map(int, input().split())

    arr = [0] * (n + 1)
    greaterThanK = [0] * (n + 1)
    prefix = [0] * (n + 1)

    values = list(map(int, input().split()))
    for i in range(n + 1):
        arr[i] = values[i]

        if arr[i] >= k:
            greaterThanK[i] = 1

    for i in range(1, n + 1):
        prefix[i] = prefix[i] + greaterThanK[i]

    while q:
        left = int(input())

        print(prefix[right] - prefix[left])

        q -= 1


t = int(input())

while t:
    solve()
    t -= 1