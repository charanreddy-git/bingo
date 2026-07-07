import java.util.*;

public class Main {

    static char firstRepeatingCharacter(String str) {
        int[] freq = new int[26];

        for (char ch : str.toCharArray())
            freq[ch - 'a']++;

        char ans = '.';

        for (char ch : str.toCharArray()) {
            if (freq[ch - 'a'] > 1) {
                ans = ch;
                break;
            }
        }

        return ans;
    }

    static void solve(Scanner sc) {
        String str = sc.next();

        System.out.println(firstRepeatingCharacter(str));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0) {
            solve(sc);
        }

        sc.close();
    }
}