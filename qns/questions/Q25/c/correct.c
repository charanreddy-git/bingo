#include <stdio.h>
#include <stdlib.h>

void solve() {
    int N;
    if (scanf("%d", &N) != 1) return;

    int **A = (int **)malloc(N * sizeof(int *));
    for (int i = 0; i < N; i++) {
        A[i] = (int *)malloc(N * sizeof(int));
    }

    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++) {
            if (scanf("%d", &A[i][j]) != 1) {

                for (int k = 0; k <= i; k++) free(A[k]);
                free(A);
                return;
            }
        }
    }

    for (int i = 0; i < N; i++) {
        int temp = A[i][i];
        A[i][i] = A[i][N - 1 - i];
        A[i][N - 1 - i] = temp;
    }

    for (int i = 0; i < N; i++) {
        for (int j = 0; j < N; j++) {
            printf("%d ", A[i][j]);
        }
        printf("\n");
    }

    for (int i = 0; i < N; i++) {
        free(A[i]);
    }
    free(A);
}

int main() {
    int t;
    if (scanf("%d", &t) == 1) {
        while (t--)
            solve();
    }

    return 0;
}