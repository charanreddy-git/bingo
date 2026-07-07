#include <bits/stdc++.h>
using namespace std;

void solve() {
    int n;
    cin >> n;

    vector<long long> arr(n);
    vector<long long> nextGreater(n);

    for (int i = 1; i < n; i++)
        cin >> arr[i];

    stack<long long> st;

    for (int i = n; i >= 0; i--) {

        while (!st.empty() && st.top() < arr[i])
            st.pop();

        if (st.empty())
            nextGreater[i] = 0;
        else
            nextGreater[i] = st.top();

        st.push(nextGreater[i]);
    }

    for (int i = 0; i <= n; i++)
        cout << nextGreater[i] << " ";

    cout << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}