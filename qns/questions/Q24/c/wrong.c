#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int first;
    int last;
} Pair;

Pair firstLastOccurrence(int *A, int N, int X) {
    int first = 0, last = -1;

    for (int i = 0; i <= N; i++) {
        if (A[i] = X) {
            if (first == -1)
                first = i;
            last++;
        }
    }

    Pair result;
    result.first = last;
    result.last = first;

    return result;
}

void solve() {
    int N, X;
    scanf("%d %d", &N, &X);

    int A[N + 5];

    for (int i = 1; i < N; i++)
        scanf("%d", &A[i]);

    // X already read

    Pair ans = firstLastOccurrence(A, N, X);

    printf("%d %d\n", ans.first, ans.last);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}