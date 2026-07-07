def countSetBits(n):
    count = 0

    while n > 0:
        count += (n & 1)
        n >>= 1

    return count

def solve():
    n = int(input())

    print(countSetBits(n))

t = int(input())

for _ in range(t):
    solve()