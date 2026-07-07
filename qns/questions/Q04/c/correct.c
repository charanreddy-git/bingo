#include <stdio.h>

int minimumSubarrayLength(long long targetSum, int arr[], int size) {
    int left = 0, right = 0;
    int result = 1000000000;
    long long currentSum = 0;

    while (right < size) {
        currentSum += arr[right];

        while (left <= right && currentSum >= targetSum) {
            if (right - left + 1 < result)
                result = right - left + 1;

            currentSum -= arr[left];
            left++;
        }

        right++;
    }

    if (result == 1000000000)
        return 0;

    return result;
}

void solve() {
    int n;
    long long targetSum;
    if (scanf("%d %lld", &n, &targetSum) != 2) return;

    int arr[n];

    for (int i = 0; i < n; i++) {
        if (scanf("%d", &arr[i]) != 1) return;
    }

    printf("%d\n", minimumSubarrayLength(targetSum, arr, n));
}

int main() {
    int t;
    if (scanf("%d", &t) == 1) {
        while (t--)
            solve();
    }
    return 0;
}