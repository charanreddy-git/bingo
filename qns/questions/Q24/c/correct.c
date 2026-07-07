#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int first;
    int last;
} Pair;

Pair firstLastOccurrence(int *A, int N, int X) {
    Pair result;
    int first = -1, last = -1;

    for (int i = 0; i < N; i++) {
        if (A[i] == X) {
            if (first == -1)
                first = i;
            last = i;
        }
    }

    result.first = first;
    result.last = last;

    return result;
}

void solve() {
    int N, X;
    if (scanf("%d %d", &N, &X) != 2) return;

    int *A = (int *)malloc(N * sizeof(int));
    if (A == NULL) return;

    for (int i = 0; i < N; i++) {
        if (scanf("%d", &A[i]) != 1) {
            free(A);
            return;
        }
    }

    Pair ans = firstLastOccurrence(A, N, X);

    printf("%d %d\n", ans.first, ans.last);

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