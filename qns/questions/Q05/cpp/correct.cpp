#include <iostream>
#include <vector>
using namespace std;

long long countAtMost(vector<int> &nums, int target) {
    if (target < 0)
        return 0;

    int n = nums.size();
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

long long numberOfSubarrays(vector<int> &nums, int target) {
    return countAtMost(nums, target) - countAtMost(nums, target - 1);
}

void solve() {
    int n, target;
    if (!(cin >> n >> target)) return;

    vector<int> nums(n);

    for (int i = 0; i < n; i++)
        cin >> nums[i];

    cout << numberOfSubarrays(nums, target) << '\n';
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int t;
    if (cin >> t) {
        while (t--)
            solve();
    }
    return 0;
}