import java.util.*;

public class Main {

    static boolean isAnagram(String s, String t) {
        if (s.length() != t.length())
            return false;

        int[] freq = new int[256];

        for (int i = 0; i < s.length(); i++) {
            freq[s.charAt(i)]++;
            freq[t.charAt(i)]--;
        }

        for (int i = 0; i < 256; i++) {
            if (freq[i] != 0)
                return false;
        }

        return true;
    }

    static void solve(Scanner sc) {
        String s, t;
        s = sc.next();
        t = sc.next();

        System.out.println(isAnagram(s, t) ? "true" : "false");
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        if (sc.hasNextInt()) {
            int tc = sc.nextInt();
            while (tc-- > 0)
                solve(sc);
        }

        sc.close();
    }
}