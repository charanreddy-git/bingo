#include <stdio.h>
#include <stdbool.h>

int max(int a, int b) {
    return (a > b) ? a : b;
}

bool canJump(int nums[], int n) {
    int farthest = 0;

    for (int i = 0; i < n; i++) {

        if (i > farthest)
            return false;

        farthest = max(farthest, i + nums[i]);

        if (farthest >= n - 1)
            return true;
    }

    return true;
}

void solve() {
    int n;
    scanf("%d", &n);

    int nums[n];

    for (int i = 0; i < n; i++)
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