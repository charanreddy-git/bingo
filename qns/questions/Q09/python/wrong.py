def solve():
    n, queries = map(int, input().split())

    differenceArray = [0] * (n + 1)

    while queries:
        left, valueToAdd = map(int, input().split())

        differenceArray[left] += valueToAdd
        differenceArray[right] -= valueToAdd

        queries -= 1

    currentValue = 0
    maximumValue = -2**63

    for i in range(n + 1):
        currentValue += differenceArray[i]
        maximumValue = min(maximumValue, currentValue)

    print(currentValue)


t = int(input())

while t:
    solve()
    t -= 1