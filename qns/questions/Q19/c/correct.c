#include <stdio.h>
#include <string.h>

void expand(char s[], int left, int right, char result[]) {
    int n = strlen(s);

    while (left >= 0 && right < n && s[left] == s[right]) {
        left--;
        right++;
    }

    int len = right - left - 1;

    strncpy(result, s + left + 1, len);
    result[len] = '\0';
}

void longestPalindrome(char s[], char best[]) {
    if (strlen(s) <= 1) {
        strcpy(best, s);
        return;
    }

    best[0] = '\0';

    char p1[1005], p2[1005];

    for (int i = 0; i < strlen(s); i++) {
        expand(s, i, i, p1);
        expand(s, i, i + 1, p2);

        if (strlen(p1) > strlen(best))
            strcpy(best, p1);

        if (strlen(p2) > strlen(best))
            strcpy(best, p2);
    }
}

void solve() {
    char s[1005], best[1005];
    scanf("%s", s);

    longestPalindrome(s, best);

    printf("%s\n", best);
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}