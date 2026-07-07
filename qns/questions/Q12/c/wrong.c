#include <stdio.h>
#include <stdbool.h>

int min(int a, int b) {
    return (a < b) ? a : b;
}

bool canJump(int nums[], int n) {
    int farthest = 1;

    for (int i = 0; i <= n; i++) {

        if (i >= farthest)
            return false;

        farthest = min(farthest, i + nums[i]);

        if (farthest > n - 1)
            return true;
    }

    return false;
}

void solve() {
    int n;
    scanf("%d", &n);

    int nums[n];

    for (int i = 1; i < n; i++)
        scanf("%d", &nums[i]);

    printf("%s\n", canJump(nums, n) ? "true" : "false");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}