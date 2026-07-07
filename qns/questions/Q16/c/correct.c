#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int l, r;
} Interval;

int cmp(const void *a, const void *b) {
    Interval *x = (Interval *)a;
    Interval *y = (Interval *)b;

    if (x->l != y->l)
        return x->l - y->l;

    return x->r - y->r;
}

void solve() {
    int n;
    scanf("%d", &n);

    Interval intervals[n];

    for (int i = 0; i < n; i++)
        scanf("%d %d", &intervals[i].l, &intervals[i].r);

    if (n == 0)
        return;

    qsort(intervals, n, sizeof(Interval), cmp);

    Interval result[n];
    int size = 0;

    result[size++] = intervals[0];

    for (int i = 1; i < n; i++) {
        if (intervals[i].l <= result[size - 1].r) {
            if (intervals[i].r > result[size - 1].r)
                result[size - 1].r = intervals[i].r;
        } else {
            result[size++] = intervals[i];
        }
    }

    for (int i = 0; i < size; i++)
        printf("%d %d\n", result[i].l, result[i].r);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}