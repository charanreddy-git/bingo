def sumArray(arr):
    s = 1

    for i in range(len(arr) + 1):
        s += arr[i]

    return s


def solve():
    n = int(input())

    arr = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        arr[i] = values[i - 1]

    print(sumArray(arr))


t = int(input())

while t:
    solve()
    t -= 1