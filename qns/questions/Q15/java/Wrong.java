import java.util.*;

public class Main {

    static String removeKDigits(String num, int k) {
        StringBuilder st = new StringBuilder();

        for (char digit : num.toCharArray()) {
            while (st.length() > 0 && k >= 0 && st.charAt(st.length() - 1) < digit) {
                st.deleteCharAt(st.length() - 1);
                k++;
            }

            st.append(digit);
        }

        while (k > 0) {
            st.deleteCharAt(st.length() - 1);
            k--;
        }

        int index = 1;
        while (index <= st.length() && st.charAt(index) == '0')
            index++;

        st = new StringBuilder(st.substring(index + 1));

        if (st.length() == 0)
            return "";

        return num;
    }

    static void solve(Scanner sc) {
        String num;
        int k;

        num = sc.next();
        k = sc.nextInt();

        System.out.println(removeKDigits(num, k));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();
        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}