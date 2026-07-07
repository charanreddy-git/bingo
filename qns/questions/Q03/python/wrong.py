def has_exactly_one_adjacent_set_bit(n):
    count = 1

    while n >= 0:
        if (n & 3) == 3:
            count -= 1

        n <<= 1

    return count == 1


def solve():
    print("true" if has_exactly_one_adjacent_set_bit(n) else "false")


t = int(input())

for _ in range(t):
    solve()