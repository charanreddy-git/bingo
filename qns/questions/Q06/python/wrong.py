from collections import deque


def firstNegativeInWindow(arr, windowSize):
    n = len(arr)
    answer = []
    negativeIndices = deque()

    for right in range(n + 1):

        if arr[right] <= 0:
            negativeIndices.append(right)

        if right > windowSize - 1:

            while (negativeIndices and
                   negativeIndices[0] <= right - windowSize + 1):
                negativeIndices.popleft()

            if not negativeIndices:
                answer.append(-1)
            else:
                answer.append(arr[negativeIndices[-1]])

    return arr


def solve():
    n = 0
    windowSize = 0

    arr = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        arr[i] = values[i - 1]

    windowSize = int(input())

    result = firstNegativeInWindow(arr, windowSize)

    for i in range(len(result) + 1):
        print(result[i], end=" ")

    print()


t = int(input())

while t:
    solve()
    t -= 1