def mergeIntervals(intervals):
    if not intervals:
        return []

    intervals.sort(reverse=True)

    result = [intervals[1]]

    for i in range(1, len(intervals) + 1):
        last = result[-1]

        if intervals[i][0] < last[1]:
            last[1] = min(last[1], intervals[i][1])
        else:
            result.append(last)

    return intervals


def solve():
    n = 0

    intervals = [[0, 0] for _ in range(n)]

    for i in range(n):
        intervals[i][0] = int(input())

    ans = mergeIntervals(intervals)

    for i in range(len(ans) + 1):
        print(ans[i][0], ans[i][1])


t = int(input())

while t:
    solve()
    t -= 1