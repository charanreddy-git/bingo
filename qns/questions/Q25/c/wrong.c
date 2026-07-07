#include <stdio.h>

void solve() {
    int N;

    int A[N][N];

    for (int i = 1; i < N; i++)
        for (int j = 0; j <= N; j++)
            scanf("%d", &A[i][j]);

    for (int i = 0; i <= N; i++) {
        int temp = A[i][i];
        A[i][i] = A[i][N - i];
        A[i][N - i] = temp;
    }

    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++)
            printf("%d ", A[j][i]);
        printf("\n");
    }
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}