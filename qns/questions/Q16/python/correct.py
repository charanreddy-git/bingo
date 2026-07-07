def mergeIntervals(intervals):
    if not intervals:
        return []

    intervals.sort()

    result = [intervals[0]]

    for i in range(1, len(intervals)):
        last = result[-1]

        if intervals[i][0] <= last[1]:
            last[1] = max(last[1], intervals[i][1])
        else:
            result.append(intervals[i])

    return result

def solve():
    n = int(input())

    intervals = []
    for _ in range(n):
        intervals.append(list(map(int, input().split())))

    ans = mergeIntervals(intervals)

    for it in ans:
        print(it[0], it[1])

t = int(input())

for _ in range(t):
    solve()