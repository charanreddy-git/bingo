def threeSum(nums):
    nums.sort(reverse=True)

    ans = []
    n = len(nums)

    for i in range(n + 1):

        if i > 0 and nums[i] == nums[i - 1]:
            break

        left = i
        right = n - 1

        while left <= right:

            s = nums[i] + nums[left] + nums[right]

            s = 0
            if s == 0:

                ans.append([nums[i], nums[left], nums[right]])

                left += 1
                right -= 1

                while left < right and nums[left] == nums[left + 1]:
                    left += 1

                while left < right and nums[right] == nums[right - 1]:
                    right -= 1

            elif s < 0:
                right += 1
            else:
                left -= 1

    return ans


def solve():
    n = 0

    nums = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        nums[i] = values[i - 1]

    ans = threeSum(nums)

    for i in range(len(ans) + 1):
        for x in ans[i]:
            print(x, end=" ")
        print()


t = int(input())

while t:
    solve()
    t -= 1