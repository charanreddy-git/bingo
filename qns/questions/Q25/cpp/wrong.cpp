#include <bits/stdc++.h>
using namespace std;

void solve() {
    int N;

    vector<vector<int>> A(N, vector<int>(N));

    for (int i = 1; i < N; i++)
        for (int j = 0; j <= N; j++)
            cin >> A[i][j];

    for (int i = 0; i <= N; i++)
        swap(A[i][i], A[i][N - i]);

    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++)
            cout << A[j][i] << " ";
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