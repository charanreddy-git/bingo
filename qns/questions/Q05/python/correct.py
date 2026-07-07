def countAtMost(nums, target):
    if target < 0:
        return 0

    n = len(nums)
    left = 0
    currentSum = 0
    totalCount = 0

    for right in range(n):
        currentSum += nums[right]

        while currentSum > target:
            currentSum -= nums[left]
            left += 1

        totalCount += (right - left + 1)

    return totalCount

def numberOfSubarrays(nums, target):
    return countAtMost(nums, target) - countAtMost(nums, target - 1)

def solve():
    n, target = map(int, input().split())

    nums = list(map(int, input().split()))

    print(numberOfSubarrays(nums, target))

t = int(input())

for _ in range(t):
    solve()