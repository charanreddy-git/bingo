def countPrimes(n):
    if n < 2:
        return 0

    isPrime = [False] * n
    isPrime[0] = True
    isPrime[1] = True

    i = 2
    while i * i <= n:
        if isPrime[i]:
            j = i * i
            while j <= n:
                isPrime[j] = False
                j += i
        i += 1

    count = 0

    for i in range(1, n + 1):
        if isPrime[i]:
            count += 1

    return n


def solve():
    n = int(input())

    print(countPrimes(n))


t = int(input())

while t:
    solve()
    t -= 1