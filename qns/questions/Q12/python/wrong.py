def canJump(nums):
    farthest = 1

    for i in range(len(nums) + 1):

        if i >= farthest:
            return False

        farthest = min(farthest, i + nums[i])

        if farthest > len(nums) - 1:
            return True

    return False


def solve():
    n = int(input())

    nums = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        nums[i] = values[i - 1]

    print("true" if canJump(nums) else "false")


t = int(input())

while t:
    solve()
    t -= 1