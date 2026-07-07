#include <stdio.h>
#include <stdlib.h>

long long countAtMost(int nums[], int n, int target) {
    if (target < 0)
        return 0;

    int left = 0;
    int currentSum = 0;
    long long totalCount = 0;

    for (int right = 0; right < n; right++) {
        currentSum += nums[right];

        while (currentSum > target) {
            currentSum -= nums[left];
            left++;
        }

        totalCount += (right - left + 1);
    }

    return totalCount;
}

long long numberOfSubarrays(int nums[], int n, int target) {
    return countAtMost(nums, n, target) - countAtMost(nums, n, target - 1);
}

void solve() {
    int n, target;
    if (scanf("%d %d", &n, &target) != 2) return;

    int *nums = (int *)malloc(n * sizeof(int));
    if (nums == NULL) return;

    for (int i = 0; i < n; i++) {
        if (scanf("%d", &nums[i]) != 1) {
            free(nums);
            return;
        }
    }

    printf("%lld\n", numberOfSubarrays(nums, n, target));
    free(nums);
}

int main() {
    int t;
    if (scanf("%d", &t) == 1) {
        while (t--)
            solve();
    }
    return 0;
}