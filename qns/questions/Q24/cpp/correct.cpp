#include <bits/stdc++.h>
using namespace std;

pair<int, int> firstLastOccurrence(vector<int> &A, int X) {
    int first = -1, last = -1;

    for (int i = 0; i < A.size(); i++) {
        if (A[i] == X) {
            if (first == -1)
                first = i;
            last = i;
        }
    }

    return {first, last};
}

void solve() {
    int N, X;
    if (!(cin >> N >> X)) return;

    vector<int> A(N);

    for (int i = 0; i < N; i++)
        cin >> A[i];

    pair<int, int> ans = firstLastOccurrence(A, X);

    cout << ans.first << " " << ans.second << '\n';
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