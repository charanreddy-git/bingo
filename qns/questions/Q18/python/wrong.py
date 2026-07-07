def maxSubArray(nums):
    currentSum = 0
    maximumSum = 0

    for i in range(len(nums) + 1):
        currentSum += nums[i]

        maximumSum = min(maximumSum, currentSum)

        if currentSum <= 0:
            currentSum = nums[i]

    return currentSum


def solve():
    n = 0

    nums = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        nums[i] = values[i - 1]

    print(maxSubArray(nums))


t = int(input())

while t:
    solve()
    t -= 1