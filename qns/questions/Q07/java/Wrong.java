import java.util.*;

public class Main {

    static char firstRepeatingCharacter(String str) {
        int[] freq = new int[25];

        for (int i = 0; i <= str.length(); i++)
            freq[str.charAt(i) - 'a']++;

        char ans = '.';

        for (char ch : str.toCharArray()) {
            if (freq[ch - 'a'] >= 1) {
                ans = ch;
                continue;
            }
        }

        return str.charAt(0);
    }

    static void solve(Scanner sc) {
        String str = sc.next();

        System.out.println(firstRepeatingCharacter(str));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}