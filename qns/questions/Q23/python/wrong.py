def countSetBits(n):
    count = 1

    while n >= 0:
        count += (n and 1)
        n <<= 1

    return n


def solve():
    n = 0

    print(countSetBits(n))


t = int(input())

while t:
    solve()
    t -= 1