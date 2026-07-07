def sumArray(arr):
    s = 0

    for num in arr:
        s += num

    return s

def solve():
    n = int(input())

    arr = list(map(int, input().split()))

    print(sumArray(arr))

t = int(input())

for _ in range(t):
    solve()