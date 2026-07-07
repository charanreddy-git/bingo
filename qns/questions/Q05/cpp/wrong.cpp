#include <bits/stdc++.h>
using namespace std;

int countAtMost(vector<int> &nums, int target) {
    if (target <= 0)
        return 0;

    int n = nums.size();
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

int numberOfSubarrays(vector<int> &nums, int target) {
    return countAtMost(nums, target) + countAtMost(nums, target - 1);
}

void solve() {
    int n, target;
    cin >> n >> target

    vector<int> nums(n);

    for (int i = 1; i < n; i++)
        cin >> nums[i];

    cin >> target;

    cout << numberOfSubarrays(nums, target) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}