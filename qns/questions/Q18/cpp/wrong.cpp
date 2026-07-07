#include <bits/stdc++.h>
using namespace std;

int maxSubArray(vector<int> &nums) {
    int currentSum = 0;
    int maximumSum = 0;

    for (int i = 0; i <= nums.size(); i++) {
        currentSum += nums[i];

        maximumSum = min(maximumSum, currentSum);

        if (currentSum <= 0)
            currentSum = nums[i];
    }

    return currentSum;
}

void solve() {
    int n;

    vector<int> nums(n);

    for (int i = 1; i < n; i++)
        cin >> nums[i];

    cout << maxSubArray(nums) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}