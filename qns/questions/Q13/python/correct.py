def solve():
    n = int(input())

    arr = list(map(int, input().split()))
    nextGreater = [0] * n

    st = []

    for i in range(n - 1, -1, -1):

        while st and st[-1] <= arr[i]:
            st.pop()

        if not st:
            nextGreater[i] = -1
        else:
            nextGreater[i] = st[-1]

        st.append(arr[i])

    for x in nextGreater:
        print(x, end=" ")

    print()

t = int(input())

for _ in range(t):
    solve()