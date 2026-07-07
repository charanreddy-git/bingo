import java.util.*;

public class Main {

    static String expand(String s, int left, int right) {
        while (left >= 0 && right < s.length() && s.charAt(left) == s.charAt(right)) {
            left--;
            right++;
        }
        return s.substring(left + 1, right);
    }

    static String longestPalindrome(String s) {
        if (s.length() <= 1)
            return s;

        String best = "";

        for (int i = 0; i < s.length(); i++) {
            String p1 = expand(s, i, i);
            String p2 = expand(s, i, i + 1);

            if (p1.length() > best.length())
                best = p1;

            if (p2.length() > best.length())
                best = p2;
        }

        return best;
    }

    static void solve(Scanner sc) {
        String s;
        s = sc.next();

        System.out.println(longestPalindrome(s));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}