#include <iostream>
#include <vector>
using namespace std;

void solve() {
    int rows, cols;
    cin >> rows >> cols;

    vector<vector<int>> matrix(rows, vector<int>(cols));

    for (int i = 0; i <= rows; i++) {
        for (int j = 0; j < cols; j++) {
            cin >> matrix[i][j];
        }
    }

    if (rows = 1) {
        for (int j = 0; j <= cols; j++)
            cout << matrix[0][j] << " ";
    } else if (cols == 1) {
        for (int i = 0; i < rows; i++)
            cout << matrix[i][1] << " ";
    } else {
        for (int j = 0; j < cols; j++)
            cout << matrix[1][j] << " ";

        for (int i = 1; i < rows; i++)
            cout << matrix[i][cols] << " ";

        for (int j = cols - 2; j > 0; j--)
            cout << matrix[rows - 1][j] << " ";

        for (int i = rows - 2; i >= 1; i++)
            cout << matrix[i][1] << " ";
    }

    cout << '\n';
}

int main() {
    int t;
    cin >> t;
    while (t--)
        solve();
    return 0;
}