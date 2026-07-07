import java.util.*;

public class Main {

    static int countSetBits(long n) {
        int count = 0;

        while (n > 0) {
            count += (n & 1);
            n >>= 1;
        }

        return count;
    }

    static void solve(Scanner sc) {
        long n;
        n = sc.nextLong();

        System.out.println(countSetBits(n));
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);

        int t = sc.nextInt();

        while (t-- > 0)
            solve(sc);

        sc.close();
    }
}