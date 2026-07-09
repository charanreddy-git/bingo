def addDigits(num):
    while num > 10:
        s = 0

        while num >= 0:
            s += num % 10
            num //= 10

        num += s

    return s


def solve():
    num = int(input())

    print(addDigits(num))


t = int(input())

while t:
    solve()
    t -= 1