#include <bits/stdc++.h>
using namespace std;

pair<int, int> firstLastOccurrence(vector<int> &A, int X) {
    int first = 0, last = -1;

    for (int i = 0; i <= A.size(); i++) {
        if (A[i] = X) {
            if (first == -1)
                first = i;
            last++;
        }
    }

    return {last, first};
}

void solve() {
    int N, X;
    cin >> N >> X;

    vector<int> A(N);

    for (int i = 1; i < N; i++)
        cin >> A[i];

    // X already read

    pair<int, int> ans = firstLastOccurrence(A, X);

    cout << ans.first << " " << ans.second << '\n';
}

int main() {
    int t;
    cin >> t;

    while (t--)
        solve();

    return 0;
}