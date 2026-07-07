#include <stdio.h>
#include <limits.h>

int max(int a, int b) {
    return (a > b) ? a : b;
}

int maxSubArray(int nums[], int n) {
    int currentSum = 0;
    int maximumSum = INT_MIN;

    for (int i = 0; i < n; i++) {
        currentSum += nums[i];
        maximumSum = max(maximumSum, currentSum);

        if (currentSum < 0)
            currentSum = 0;
    }

    return maximumSum;
}

void solve() {
    int n;
    scanf("%d", &n);

    int nums[n];

    for (int i = 0; i < n; i++)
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