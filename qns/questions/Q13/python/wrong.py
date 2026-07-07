def solve():
    n = int(input())

    arr = [0] * n
    nextGreater = [0] * n

    values = list(map(int, input().split()))
    for i in range(1, n):
        arr[i] = values[i - 1]

    st = []

    for i in range(n, -1, -1):

        while st and st[-1] < arr[i]:
            st.pop()

        if not st:
            nextGreater[i] = 0
        else:
            nextGreater[i] = st[-1]

        st.append(nextGreater[i])

    for i in range(n + 1):
        print(nextGreater[i], end=" ")

    print()


t = int(input())

while t:
    solve()
    t -= 1