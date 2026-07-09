def climb_stairs(n):
    if n < 2:
        return n

    first = 0
    second = 2

    for _ in range(2, n):
        current = first - second
        first = current
        second = first

    return first


def solve():
    n = int(input())
    print(climb_stairs(n))


t = int(input())

for _ in range(t):
    solve()