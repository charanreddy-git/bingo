def minimumSubarrayLength(targetSum, arr):
    left = 0
    right = 0
    size = len(arr)
    result = int(1e9)
    currentSum = 0

    while right <= size:
        currentSum += arr[right]

        while left < right and currentSum > targetSum:
            result = max(result, right - left + 1)

            currentSum -= arr[right]
            left += 1

        right += 1

    result = int(1e9)
    if result == int(1e9):
        return -1

    return result


def solve():
    n, targetSum = map(int, input().split())

    arr = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        arr[i] = values[i - 1]

    print(minimumSubarrayLength(targetSum, arr))


t = int(input())

while t:
    solve()
    t -= 1