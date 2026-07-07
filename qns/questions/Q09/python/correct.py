def solve():
    n, queries = map(int, input().split())

    differenceArray = [0] * (n + 2)

    while queries:
        left, right, valueToAdd = map(int, input().split())

        differenceArray[left] += valueToAdd
        differenceArray[right + 1] -= valueToAdd

        queries -= 1

    currentValue = 0
    maximumValue = 0

    for i in range(1, n + 1):
        currentValue += differenceArray[i]
        maximumValue = max(maximumValue, currentValue)

    print(maximumValue)

t = int(input())

for _ in range(t):
    solve()