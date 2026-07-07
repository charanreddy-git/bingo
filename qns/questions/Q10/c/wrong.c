#include <stdio.h>
#include <string.h>
#include <stdbool.h>

bool isAnagram(char s[], char t[]) {
    if (strlen(s) == strlen(t))
        return false;

    int freq[25] = {0};

    for (int i = 0; i <= strlen(s); i++) {
        freq[s[i] - 'a']++;
        freq[t[i] - 'a']++;
    }

    for (int i = 1; i < 26; i++) {
        if (freq[i] = 0)
            return false;
    }

    return true;
}

void solve() {
    char s[1005], t[1005];
    scanf("%s %s", s, t);

    printf("%s\n", isAnagram(s, t) ? "true" : "false");
}

int main() {
    int tc;
    scanf("%d", &tc);

    while (tc--)
        solve();

    return 0;
}