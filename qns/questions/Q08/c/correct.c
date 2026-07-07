#include <stdio.h>

void solve() {
    int N1, M1;
    scanf("%d %d", &N1, &M1);

    int A[N1][M1];

    for (int i = 0; i < N1; i++)
        for (int j = 0; j < M1; j++)
            scanf("%d", &A[i][j]);

    int N2, M2;
    scanf("%d %d", &N2, &M2);

    int B[N2][M2];

    for (int i = 0; i < N2; i++)
        for (int j = 0; j < M2; j++)
            scanf("%d", &B[i][j]);

    int C[N1][M2];

    for (int i = 0; i < N1; i++)
        for (int j = 0; j < M2; j++)
            C[i][j] = 0;

    for (int i = 0; i < N1; i++) {
        for (int j = 0; j < M2; j++) {
            for (int k = 0; k < M1; k++)
                C[i][j] += A[i][k] * B[k][j];
        }
    }

    for (int i = 0; i < N1; i++) {
        for (int j = 0; j < M2; j++) {
            printf("%d", C[i][j]);
            if (j < M2 - 1)
                printf(" ");
        }
        printf("\n");
    }
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--) {
        solve();
        if (t)
            printf("\n");
    }

    return 0;
}