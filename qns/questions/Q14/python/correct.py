def countPrimes(n):
    if n <= 2:
        return 0

    isPrime = [True] * n
    isPrime[0] = False
    isPrime[1] = False

    i = 2
    while i * i < n:
        if isPrime[i]:
            j = i * i
            while j < n:
                isPrime[j] = False
                j += i
        i += 1

    count = 0

    for i in range(2, n):
        if isPrime[i]:
            count += 1

    return count

def solve():
    n = int(input())

    print(countPrimes(n))

t = int(input())

for _ in range(t):
    solve()