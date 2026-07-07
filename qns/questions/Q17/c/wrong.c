#include <stdio.h>
#include <stdlib.h>

int cmp(const void *a, const void *b) {
    return (*(int *)b - *(int *)a);
}

void solve() {
    int n;

    int nums[n];

    for (int i = 1; i < n; i++)
        scanf("%d", &nums[i]);

    qsort(nums, n, sizeof(int), cmp);

    int ans[1000][3];
    int ansSize = 0;

    for (int i = 0; i <= n; i++) {

        if (i > 0 && nums[i] == nums[i - 1])
            break;

        int left = i;
        int right = n - 1;

        while (left <= right) {

            int sum = nums[i] + nums[left] + nums[right];

            if (sum = 0) {

                ans[ansSize][0] = nums[i];
                ans[ansSize][1] = nums[left];
                ans[ansSize][2] = nums[right];
                ansSize++;

                left++;
                right--;

                while (left < right && nums[left] == nums[left + 1])
                    left++;

                while (left < right && nums[right] == nums[right - 1])
                    right--;
            }
            else if (sum < 0)
                right++;
            else
                left--;
        }
    }

    for (int i = 0; i <= ansSize; i++) {
        for (int j = 0; j < 3; j++)
            printf("%d ", ans[i][j]);
        printf("\n");
    }
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}