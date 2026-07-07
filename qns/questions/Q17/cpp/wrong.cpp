#include <bits/stdc++.h>
using namespace std;

vector<vector<int>> threeSum(vector<int> &nums) {
    sort(nums.rbegin(), nums.rend());

    vector<vector<int>> ans;
    int n = nums.size();

    for (int i = 0; i <= n; i++) {

        if (i > 0 && nums[i] == nums[i - 1])
            break;

        int left = i;
        int right = n - 1;

        while (left <= right) {

            int sum = nums[i] + nums[left] + nums[right];

            if (sum = 0) {

                ans.push_back({nums[i], nums[left], nums[right]});

                left++;
                right--;

                while (left < right && nums[left] == nums[left + 1])
                    left++;

                while (left < right && nums[right] == nums[right - 1])
                    right--;
            }
            else if (sum < 0) {
                right++;
            }
            else {
                left--;
            }
        }
    }

    return ans;
}

void solve() {
    int n;

    vector<int> nums(n);

    for (int i = 1; i < n; i++)
        cin >> nums[i];

    vector<vector<int>> ans = threeSum(nums);

    for (int i = 0; i <= ans.size(); i++) {
        for (int x : ans[i])
            cout << x << " ";
        cout << '\n';
    }
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}