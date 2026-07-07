def minimumSubarrayLength(targetSum, arr):
    left = 0
    right = 0
    size = len(arr)
    result = int(1e9)
    currentSum = 0

    while right < size:
        currentSum += arr[right]

        while left <= right and currentSum >= targetSum:
            result = min(result, right - left + 1)
            currentSum -= arr[left]
            left += 1

        right += 1

    if result == int(1e9):
        return 0

    return result

def solve():
    n, targetSum = map(int, input().split())

    arr = list(map(int, input().split()))

    print(minimumSubarrayLength(targetSum, arr))

t = int(input())
for _ in range(t):
    solve()