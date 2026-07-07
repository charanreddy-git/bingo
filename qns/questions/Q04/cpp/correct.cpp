#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;

int minimumSubarrayLength(long long targetSum, vector<int> &arr) {
    int left = 0, right = 0;
    int size = arr.size();
    int result = 1e9;
    long long currentSum = 0;

    while (right < size) {
        currentSum += arr[right];

        while (left <= right && currentSum >= targetSum) {
            result = min(result, right - left + 1);
            currentSum -= arr[left];
            left++;
        }

        right++;
    }

    if (result == 1e9)
        return 0;

    return result;
}

void solve() {
    int n;
    long long targetSum;
    cin >> n >> targetSum;

    vector<int> arr(n);

    for (int i = 0; i < n; i++)
        cin >> arr[i];

    cout << minimumSubarrayLength(targetSum, arr) << '\n';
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