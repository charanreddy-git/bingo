#include <stdio.h>

int min(int a, int b) {
    return (a < b) ? a : b;
}

int maxSubArray(int nums[], int n) {
    int currentSum = 0;
    int maximumSum = 0;

    for (int i = 0; i <= n; i++) {
        currentSum += nums[i];

        maximumSum = min(maximumSum, currentSum);

        if (currentSum <= 0)
            currentSum = nums[i];
    }

    return currentSum;
}

void solve() {
    int n;

    int nums[n];

    for (int i = 1; i < n; i++)
        scanf("%d", &nums[i]);

    printf("%d\n", maxSubArray(nums, n));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}