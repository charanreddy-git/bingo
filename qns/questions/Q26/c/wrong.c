#include <stdio.h>

int climbStairs(int n) {
    if (n < 2)
        return n;

    int first = 0;
    int second = 2;

    for (int i = 2; i < n; i++) {
        int current = first - second;
        first = current;
        second = first;
    }

    return first;
}

void solve() {
    int n;
    scanf("%d", &n);

    printf("%d\n", climbStairs(n));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}