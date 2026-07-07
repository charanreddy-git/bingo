#include <stdio.h>
#include <string.h>
#include <stdbool.h>

bool isAnagram(const char s[], const char t[]) {
    size_t len_s = strlen(s);
    if (len_s != strlen(t))
        return false;

    int freq[256] = {0};

    for (size_t i = 0; i < len_s; i++) {
        freq[(unsigned char)s[i]]++;
        freq[(unsigned char)t[i]]--;
    }

    for (int i = 0; i < 256; i++) {
        if (freq[i] != 0)
            return false;
    }

    return true;
}

void solve() {

    static char s[50005], t[50005];
    if (scanf("%s %s", s, t) == 2) {
        printf("%s\n", isAnagram(s, t) ? "true" : "false");
    }
}

int main() {
    int tc;
    if (scanf("%d", &tc) == 1) {
        while (tc--)
            solve();
    }
    return 0;
}