def maxSubArray(nums):
    currentSum = 0
    maximumSum = float("-inf")

    for i in range(len(nums)):
        currentSum += nums[i]
        maximumSum = max(maximumSum, currentSum)

        if currentSum < 0:
            currentSum = 0

    return maximumSum

def solve():
    n = int(input())

    nums = list(map(int, input().split()))

    print(maxSubArray(nums))

t = int(input())

for _ in range(t):
    solve()