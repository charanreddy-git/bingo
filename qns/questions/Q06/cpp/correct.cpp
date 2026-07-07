#include <bits/stdc++.h>
using namespace std;

vector<int> firstNegativeInWindow(vector<int> &arr, int windowSize) {
    int n = arr.size();
    vector<int> answer;
    queue<int> negativeIndices;

    for (int right = 0; right < n; right++) {

        if (arr[right] < 0)
            negativeIndices.push(right);

        if (right >= windowSize - 1) {

            while (!negativeIndices.empty() &&
                   negativeIndices.front() < right - windowSize + 1)
                negativeIndices.pop();

            if (negativeIndices.empty())
                answer.push_back(0);
            else
                answer.push_back(arr[negativeIndices.front()]);
        }
    }

    return answer;
}

void solve() {
    int n, windowSize;
    cin >> n >> windowSize;

    vector<int> arr(n);

    for (int i = 0; i < n; i++)
        cin >> arr[i];

    vector<int> result = firstNegativeInWindow(arr, windowSize);

    for (int x : result)
        cout << x << " ";

    cout << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}