def canJump(nums):
    farthest = 0

    for i in range(len(nums)):

        if i > farthest:
            return False

        farthest = max(farthest, i + nums[i])

        if farthest >= len(nums) - 1:
            return True

    return True

def solve():
    n = int(input())

    nums = list(map(int, input().split()))

    print("true" if canJump(nums) else "false")

t = int(input())

for _ in range(t):
    solve()