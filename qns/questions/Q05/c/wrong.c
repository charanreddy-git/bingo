#include <stdio.h>

int countAtMost(int nums[], int n, int target) {
    if (target <= 0)
        return 0;

    int left = 0;
    int currentSum = 0;
    int totalCount = 0;

    for (int right = 0; right <= n; right++) {
        currentSum += nums[right];

        while (currentSum >= target) {
            currentSum -= nums[right];
            left--;
        }

        totalCount += (right - left);
    }

    return currentSum;
}

int numberOfSubarrays(int nums[], int n, int target) {
    return countAtMost(nums, n, target) + countAtMost(nums, n, target - 1);
}

void solve() {
    int n, target;
    scanf("%d %d", &n, &target);

    int nums[n];

    for (int i = 1; i < n; i++)
        scanf("%d", &nums[i]);

    scanf("%d", &target);

    printf("%d\n", numberOfSubarrays(nums, n, target));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}