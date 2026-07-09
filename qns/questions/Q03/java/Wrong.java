import java.util.*;

public class Main {

    static boolean hasExactlyOneAdjacentSetBit(int n) {
        int count = 1;

        while (n >= 0) {
            if ((n & 3) == 3)
                count--;

            n <<= 1;
        }

        return count == 1;
    }

    static void solve(Scanner sc) {
        int n = sc.nextInt();

        System.out.println(hasExactlyOneAdjacentSetBit(n) ? "true" : "false");
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}