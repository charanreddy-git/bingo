#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void generate(char *current, int n, char **answer, int *size, int open, int close) {
    if (open + close == 2 * n) {
        answer[*size] = (char *)malloc((2 * n + 1) * sizeof(char));
        strcpy(answer[*size], current);
        (*size)++;
        return;
    }

    if (open < n) {
        int len = strlen(current);
        current[len] = '(';
        current[len + 1] = '\0';

        generate(current, n, answer, size, open + 1, close);

        current[len] = '\0';
    }

    if (close < open) {
        int len = strlen(current);
        current[len] = ')';
        current[len + 1] = '\0';

        generate(current, n, answer, size, open, close + 1);

        current[len] = '\0';
    }
}

void solve() {
    int n;
    scanf("%d", &n);

    char **answer = (char **)malloc(10000 * sizeof(char *));
    int size = 0;

    char current[1000];
    current[0] = '\0';

    generate(current, n, answer, &size, 0, 0);

    for (int i = 0; i < size; i++) {
        printf("%s\n", answer[i]);
        free(answer[i]);
    }

    free(answer);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}