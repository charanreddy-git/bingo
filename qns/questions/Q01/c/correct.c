#include <stdio.h>

void solve() {
    int rows, cols;
    scanf("%d %d", &rows, &cols);

    int matrix[rows][cols];

    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            scanf("%d", &matrix[i][j]);
        }
    }

    if (rows == 1) {
        for (int j = 0; j < cols; j++)
            printf("%d ", matrix[0][j]);
    }
    else if (cols == 1) {
        for (int i = 0; i < rows; i++)
            printf("%d ", matrix[i][0]);
    }
    else {
        for (int j = 0; j < cols; j++)
            printf("%d ", matrix[0][j]);

        for (int i = 1; i < rows; i++)
            printf("%d ", matrix[i][cols - 1]);

        for (int j = cols - 2; j >= 0; j--)
            printf("%d ", matrix[rows - 1][j]);

        for (int i = rows - 2; i >= 1; i--)
            printf("%d ", matrix[i][0]);
    }

    printf("\n");
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}