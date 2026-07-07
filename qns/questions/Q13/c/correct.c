#include <stdio.h>

void solve() {
    int n;
    scanf("%d", &n);

    long long arr[n];
    long long nextGreater[n];

    for (int i = 0; i < n; i++)
        scanf("%lld", &arr[i]);

    long long st[n];
    int top = -1;

    for (int i = n - 1; i >= 0; i--) {

        while (top != -1 && st[top] <= arr[i])
            top--;

        if (top == -1)
            nextGreater[i] = -1;
        else
            nextGreater[i] = st[top];

        st[++top] = arr[i];
    }

    for (int i = 0; i < n; i++)
        printf("%lld ", nextGreater[i]);

    printf("\n");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}