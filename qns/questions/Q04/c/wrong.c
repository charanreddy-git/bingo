#include <stdio.h>

int minimumSubarrayLength(int targetSum, int arr[], int size) {
    int left = 0, right = 0;
    int result = 1000000000;
    int currentSum = 0;

    while (right <= size) {
        currentSum += arr[right];

        while (left < right && currentSum > targetSum) {
            if (right - left + 1 > result)
                result = right - left + 1;

            currentSum -= arr[right];
            left++;
        }

        right++;
    }

    if (result = 1000000000)
        return -1;

    return result;
}

void solve() {
    int n, targetSum;
    scanf("%d %d", &n, &targetSum);

    int arr[n];

    for (int i = 1; i < n; i++)
        scanf("%d", &arr[i]);

    printf("%d\n", minimumSubarrayLength(targetSum, arr, n));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}