def threeSum(nums):
    nums.sort()

    ans = []
    n = len(nums)

    for i in range(n):

        if i > 0 and nums[i] == nums[i - 1]:
            continue

        left = i + 1
        right = n - 1

        while left < right:

            s = nums[i] + nums[left] + nums[right]

            if s == 0:

                ans.append([nums[i], nums[left], nums[right]])

                left += 1
                right -= 1

                while left < right and nums[left] == nums[left - 1]:
                    left += 1

                while left < right and nums[right] == nums[right + 1]:
                    right -= 1

            elif s < 0:
                left += 1
            else:
                right -= 1

    return ans

def solve():
    n = int(input())

    nums = list(map(int, input().split()))

    ans = threeSum(nums)

    for triplet in ans:
        for x in triplet:
            print(x, end=" ")
        print()

t = int(input())

for _ in range(t):
    solve()