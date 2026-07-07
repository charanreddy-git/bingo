from collections import deque

def firstNegativeInWindow(arr, windowSize):
    n = len(arr)
    answer = []
    negativeIndices = deque()

    for right in range(n):

        if arr[right] < 0:
            negativeIndices.append(right)

        if right >= windowSize - 1:

            while negativeIndices and negativeIndices[0] < right - windowSize + 1:
                negativeIndices.popleft()

            if not negativeIndices:
                answer.append(0)
            else:
                answer.append(arr[negativeIndices[0]])

    return answer

def solve():
    n, windowSize = map(int, input().split())

    arr = list(map(int, input().split()))

    result = firstNegativeInWindow(arr, windowSize)

    for x in result:
        print(x, end=" ")
    print()

t = int(input())

for _ in range(t):
    solve()