def climb_stairs(n):
    if n <= 2:
        return n

    first = 1
    second = 2

    for _ in range(3, n + 1):
        current = first + second
        first = second
        second = current

    return second

def solve():
    n = int(input())
    print(climb_stairs(n))

t = int(input())

for _ in range(t):
    solve()