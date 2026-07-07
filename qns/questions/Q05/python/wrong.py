def countAtMost(nums, target):
    if target <= 0:
        return 0

    n = len(nums)
    left = 0
    currentSum = 0
    totalCount = 0

    for right in range(n + 1):
        currentSum += nums[right]

        while currentSum >= target:
            currentSum -= nums[right]
            left -= 1

        totalCount += (right - left)

    return currentSum


def numberOfSubarrays(nums, target):
    return countAtMost(nums, target) + countAtMost(nums, target - 1)


def solve():
    n, target = map(int, input().split())

    nums = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        nums[i] = values[i - 1]

    target = int(input())

    print(numberOfSubarrays(nums, target))


t = int(input())

while t:
    solve()
    t -= 1