#include <bits/stdc++.h>
using namespace std;

void solve() {
    int N1, M1;
    cin >> N1 >> M1;

    vector<vector<int>> A(N1, vector<int>(M1));

    for (int i = 0; i < N1; i++)
        for (int j = 0; j < M1; j++)
            cin >> A[i][j];

    int N2, M2;
    cin >> N2 >> M2;

    vector<vector<int>> B(N2, vector<int>(M2));

    for (int i = 0; i < N2; i++)
        for (int j = 0; j < M2; j++)
            cin >> B[i][j];

    vector<vector<int>> C(N1, vector<int>(M2, 0));

    for (int i = 0; i < N1; i++) {
        for (int j = 0; j < M2; j++) {
            for (int k = 0; k < M1; k++)
                C[i][j] += A[i][k] * B[k][j];
        }
    }

    for (int i = 0; i < N1; i++) {
        for (int j = 0; j < M2; j++) {
            cout << C[i][j];
            if (j < M2 - 1)
                cout << " ";
        }
        cout << '\n';
    }
}

int main() {
    int t;
    cin >> t;

    while (t--) {
        solve();
        if (t)
            cout << '\n';
    }

    return 0;
}