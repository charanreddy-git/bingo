import java.util.*;

public class Main {

    static void generate(StringBuilder current, int n, List<String> answer, int open, int close) {
        if (open + close == 2 * n) {
            answer.add(current.toString());
            return;
        }

        if (open < n) {
            current.append('(');
            generate(current, n, answer, open + 1, close);
            current.deleteCharAt(current.length() - 1);
        }

        if (close < open) {
            current.append(')');
            generate(current, n, answer, open, close + 1);
            current.deleteCharAt(current.length() - 1);
        }
    }

    static void solve(Scanner sc) {
        int n;
        n = sc.nextInt();

        List<String> answer = new ArrayList<>();
        StringBuilder current = new StringBuilder();

        generate(current, n, answer, 0, 0);

        for (String s : answer)
            System.out.println(s);
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}