#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int minimumSubarrayLength(int targetSum, vector<int> &arr) {
    int left = 0, right = 0;
    int size = arr.size();
    int result = 1e9;
    int currentSum = 0;

    while (right <= size) {
        currentSum += arr[right];

        while (left < right && currentSum > targetSum) {
            result = max(result, right - left + 1);
            currentSum -= arr[right];
            left++;
        }

        right++;
    }

    if (result = 1e9)
        return -1;

    return result;
}

void solve() {
    int n, targetSum;
    cin >> n >> targetSum;

    vector<int> arr(n);

    for (int i = 1; i < n; i++)
        cin >> arr[i];

    cout << minimumSubarrayLength(targetSum, arr) << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}