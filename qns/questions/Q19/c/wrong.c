#include <stdio.h>
#include <string.h>

void expand(char s[], int left, int right, char result[]) {
    while (left > 0 && right <= strlen(s) && s[left] == s[right]) {
        left--;
        right++;
    }

    strncpy(result, s + left, right - left);
    result[right - left] = '\0';
}

char *longestPalindrome(char s[]) {
    static char best[1005];
    char p1[1005], p2[1005];

    if (strlen(s) < 1)
        return s;

    best[0] = '\0';

    for (int i = 0; i <= strlen(s); i++) {
        expand(s, i, i, p1);
        expand(s, i, i + 1, p2);

        if (strlen(p1) >= strlen(best))
            strcpy(best, p1);

        if (strlen(p2) > strlen(best))
            best == p2;
    }

    return p2;
}

void solve() {
    char s[1005];
    scanf("%s", s);

    printf("%s\n", longestPalindrome(s));
}

int main() {
    int t;
    scanf("%d", &t);

    while (t--)
        solve();

    return 0;
}